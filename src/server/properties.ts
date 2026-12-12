import "server-only";
import { and, asc, count, desc, eq, gt, gte, ilike, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";
import type { SavedFilters } from "@/db/schema";
import { NEW_DAYS, type Purpose, type Sort } from "@/lib/catalog";

/* ============ Tipos ============ */
export type PropertyCardData = {
  id: string;
  code: number;
  slug: string;
  title: string;
  purpose: Purpose;
  type: string;
  price: number;
  condoFee: number | null;
  usefulArea: number | null;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  neighborhood: string;
  city: string;
  uf: string;
  lat: number | null;
  lng: number | null;
  featured: boolean;
  isLaunch: boolean;
  isNew: boolean;
  cover: string | null;
  coverAlt: string | null;
  broker: { slug: string; name: string; avatarUrl: string | null; logoUrl: string | null };
};

export type SearchFilters = {
  purpose?: Purpose;
  types?: string[];
  regionSlug?: string; // "pinheiros" (segmento de URL)
  q?: string;
  priceMin?: number;
  priceMax?: number;
  bedrooms?: number;
  parking?: number;
  areaMin?: number;
  amenities?: string[];
  launch?: boolean;
  brokerId?: string;
  publishedAfter?: Date; // alertas: só o que entrou no ar depois da última visita/alerta
  ids?: string[];
  sort?: Sort;
  page?: number;
  perPage?: number;
};

const published = eq(s.properties.status, "publicado");

/* ============ Helpers ============ */
export async function attachCovers<T extends { id: string }>(rows: T[]) {
  if (!rows.length) return new Map<string, { url: string; alt: string | null }>();
  const photos = await db
    .select({ propertyId: s.propertyPhotos.propertyId, url: s.propertyPhotos.url, alt: s.propertyPhotos.alt, position: s.propertyPhotos.position })
    .from(s.propertyPhotos)
    .where(inArray(s.propertyPhotos.propertyId, rows.map((r) => r.id)))
    .orderBy(asc(s.propertyPhotos.position));
  const map = new Map<string, { url: string; alt: string | null }>();
  for (const p of photos) if (!map.has(p.propertyId)) map.set(p.propertyId, { url: p.url, alt: p.alt });
  return map;
}

const cardColumns = {
  id: s.properties.id,
  code: s.properties.code,
  slug: s.properties.slug,
  title: s.properties.title,
  purpose: s.properties.purpose,
  type: s.properties.type,
  price: s.properties.price,
  condoFee: s.properties.condoFee,
  usefulArea: s.properties.usefulArea,
  bedrooms: s.properties.bedrooms,
  bathrooms: s.properties.bathrooms,
  parking: s.properties.parking,
  neighborhood: s.properties.neighborhood,
  city: s.properties.city,
  uf: s.properties.uf,
  lat: s.properties.lat,
  lng: s.properties.lng,
  featured: s.properties.featured,
  isLaunch: s.properties.isLaunch,
  publishedAt: s.properties.publishedAt,
  brokerSlug: s.brokers.slug,
  brokerName: s.brokers.displayName,
  brokerAvatar: s.brokers.avatarUrl,
  brokerLogo: s.brokers.logoUrl,
};

// Tipo da linha inferido da própria consulta (respeita colunas anuláveis)
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- usado apenas para inferir o tipo
const cardQueryShape = () =>
  db.select(cardColumns).from(s.properties).innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId));
type CardRow = Awaited<ReturnType<typeof cardQueryShape>>[number];

async function toCards(rows: CardRow[]): Promise<PropertyCardData[]> {
  const covers = await attachCovers(rows);
  const newSince = Date.now() - NEW_DAYS * 86400000;
  return rows.map((r) => ({
    id: r.id,
    code: r.code,
    slug: r.slug,
    title: r.title,
    purpose: r.purpose,
    type: r.type,
    price: r.price,
    condoFee: r.condoFee,
    usefulArea: r.usefulArea,
    bedrooms: r.bedrooms,
    bathrooms: r.bathrooms,
    parking: r.parking,
    neighborhood: r.neighborhood,
    city: r.city,
    uf: r.uf,
    lat: r.lat,
    lng: r.lng,
    featured: r.featured,
    isLaunch: r.isLaunch,
    isNew: !!r.publishedAt && r.publishedAt.getTime() > newSince,
    cover: covers.get(r.id)?.url ?? null,
    coverAlt: covers.get(r.id)?.alt ?? null,
    broker: { slug: r.brokerSlug, name: r.brokerName, avatarUrl: r.brokerAvatar, logoUrl: r.brokerLogo },
  }));
}

/* ============ Home (tela 01) ============ */
export async function getWeeklyHighlights(): Promise<PropertyCardData[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("properties");
  const rows = await db
    .select(cardColumns)
    .from(s.featuredWeekly)
    .innerJoin(s.properties, eq(s.properties.id, s.featuredWeekly.propertyId))
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(published)
    .orderBy(asc(s.featuredWeekly.position))
    .limit(8);
  return toCards(rows);
}

export async function getPortalStats() {
  "use cache";
  cacheLife("minutes");
  cacheTag("properties");
  const since = new Date(Date.now() - 86400000);
  const [{ total }] = await db.select({ total: count() }).from(s.properties).where(published);
  const [{ today }] = await db
    .select({ today: count() })
    .from(s.properties)
    .where(and(published, gte(s.properties.publishedAt, since)));
  return { total, today };
}

/* ============ Busca (tela 02) ============ */
async function regionIdsForSlug(slug: string) {
  const rows = await db
    .select({ id: s.regions.id, neighborhood: s.regions.neighborhood, city: s.regions.city })
    .from(s.regions)
    .where(or(eq(s.regions.slug, slug), ilike(s.regions.slug, `${slug}-%`)));
  return rows;
}

function buildWhere(f: SearchFilters, regionIds: number[] | null, opts: { skipTypes?: boolean } = {}) {
  const w: SQL[] = [published];
  if (f.purpose) w.push(eq(s.properties.purpose, f.purpose));
  if (!opts.skipTypes && f.types?.length) w.push(inArray(s.properties.type, f.types as never[]));
  if (regionIds) w.push(regionIds.length ? inArray(s.properties.regionId, regionIds) : sql`false`);
  if (f.priceMin) w.push(gte(s.properties.price, f.priceMin));
  if (f.priceMax) w.push(lte(s.properties.price, f.priceMax));
  if (f.bedrooms) w.push(gte(s.properties.bedrooms, f.bedrooms));
  if (f.parking) w.push(gte(s.properties.parking, f.parking));
  if (f.areaMin) w.push(gte(s.properties.usefulArea, f.areaMin));
  if (f.launch) w.push(eq(s.properties.isLaunch, true));
  if (f.brokerId) w.push(eq(s.properties.brokerId, f.brokerId));
  if (f.publishedAfter) w.push(gt(s.properties.publishedAt, f.publishedAfter));
  if (f.ids) w.push(f.ids.length ? inArray(s.properties.id, f.ids) : sql`false`);
  if (f.q) {
    const q = f.q.trim();
    const code = q.replace(/^(#|af-)/i, "");
    const like = `%${q}%`;
    w.push(
      /^\d+$/.test(code)
        ? eq(s.properties.code, Number(code))
        : or(ilike(s.properties.neighborhood, like), ilike(s.properties.city, like), ilike(s.properties.title, like))!,
    );
  }
  for (const a of f.amenities ?? []) {
    w.push(sql`exists (select 1 from ${s.propertyAmenities} pa join ${s.amenities} am on am.id = pa.amenity_id
      where pa.property_id = ${s.properties.id} and am.slug = ${a})`);
  }
  return and(...w)!;
}

const ORDER: Record<Sort, SQL[]> = {
  relevantes: [desc(s.properties.featured), desc(s.properties.qualityPct), desc(s.properties.publishedAt)],
  recentes: [desc(s.properties.publishedAt)],
  "menor-preco": [asc(s.properties.price)],
  "maior-preco": [desc(s.properties.price)],
  "maior-area": [sql`${s.properties.usefulArea} desc nulls last`],
};

export async function searchProperties(f: SearchFilters) {
  const perPage = f.perPage ?? 12;
  const page = Math.max(1, f.page ?? 1);

  let regionIds: number[] | null = null;
  let regionName: string | null = null;
  if (f.regionSlug) {
    const regions = await regionIdsForSlug(f.regionSlug);
    regionIds = regions.map((r) => r.id);
    regionName = regions[0] ? `${regions[0].neighborhood}, ${regions[0].city}` : null;
  }

  const where = buildWhere(f, regionIds);
  const [rows, [{ total }], typeFacets] = await Promise.all([
    db
      .select(cardColumns)
      .from(s.properties)
      .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
      .where(where)
      .orderBy(...ORDER[f.sort ?? "relevantes"])
      .limit(perPage)
      .offset((page - 1) * perPage),
    db.select({ total: count() }).from(s.properties).where(where),
    // contagem por tipo ignorando o filtro de tipo: "Apartamento (892)"
    db
      .select({ type: s.properties.type, n: count() })
      .from(s.properties)
      .where(buildWhere(f, regionIds, { skipTypes: true }))
      .groupBy(s.properties.type),
  ]);

  return {
    items: await toCards(rows),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
    typeCounts: Object.fromEntries(typeFacets.map((t) => [t.type, t.n])) as Record<string, number>,
    regionName,
  };
}

/* ============ Buscas salvas e favoritos (fase 6) ============ */
/** Filtros guardados (nomes da URL) → filtros da consulta. */
export function savedToQuery(f: SavedFilters): SearchFilters {
  return {
    purpose: f.purpose,
    types: f.types,
    regionSlug: f.region,
    q: f.q,
    priceMin: f.min,
    priceMax: f.max,
    bedrooms: f.quartos,
    parking: f.vagas,
    areaMin: f.area,
    amenities: f.comod,
    launch: f.launch,
  };
}

async function whereFor(f: SearchFilters) {
  const regionIds = f.regionSlug ? (await regionIdsForSlug(f.regionSlug)).map((r) => r.id) : null;
  return buildWhere(f, regionIds);
}

export async function countMatching(f: SearchFilters) {
  const [{ total }] = await db.select({ total: count() }).from(s.properties).where(await whereFor(f));
  return total;
}

/** Imóveis publicados que atendem aos filtros, mais recentes primeiro. */
export async function findMatching(f: SearchFilters, limit = 6) {
  const rows = await db
    .select(cardColumns)
    .from(s.properties)
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(await whereFor(f))
    .orderBy(desc(s.properties.publishedAt))
    .limit(limit);
  return toCards(rows);
}

/** Favoritos do usuário (inclui anúncios que saíram do ar, marcados como indisponíveis). */
export async function getFavoriteCards(userId: string) {
  const rows = await db
    .select({ ...cardColumns, status: s.properties.status, favoritedAt: s.favorites.createdAt })
    .from(s.favorites)
    .innerJoin(s.properties, eq(s.properties.id, s.favorites.propertyId))
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(eq(s.favorites.userId, userId))
    .orderBy(desc(s.favorites.createdAt));
  const cards = await toCards(rows);
  return cards.map((c, i) => ({ ...c, available: rows[i]!.status === "publicado" }));
}

export async function getFavoriteIds(userId: string) {
  const rows = await db.select({ id: s.favorites.propertyId }).from(s.favorites).where(eq(s.favorites.userId, userId));
  return new Set(rows.map((r) => r.id));
}

export async function getAmenityOptions() {
  "use cache";
  cacheLife("hours");
  return db.select({ slug: s.amenities.slug, label: s.amenities.label }).from(s.amenities).orderBy(asc(s.amenities.id));
}

/* ============ Detalhe (tela 03) ============ */
export async function getPropertyByCode(code: number) {
  const [row] = await db
    .select({ p: s.properties, b: s.brokers, u: { name: s.users.name } })
    .from(s.properties)
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .innerJoin(s.users, eq(s.users.id, s.brokers.userId))
    .where(eq(s.properties.code, code))
    .limit(1);
  if (!row) return null;

  const [photos, amenities, regions] = await Promise.all([
    db.select().from(s.propertyPhotos).where(eq(s.propertyPhotos.propertyId, row.p.id)).orderBy(asc(s.propertyPhotos.position)),
    db
      .select({ slug: s.amenities.slug, label: s.amenities.label })
      .from(s.propertyAmenities)
      .innerJoin(s.amenities, eq(s.amenities.id, s.propertyAmenities.amenityId))
      .where(eq(s.propertyAmenities.propertyId, row.p.id)),
    getBrokerRegions(row.b.id),
  ]);
  return { property: row.p, broker: { ...row.b, personName: row.u.name }, photos, amenities, regions };
}

export async function getSimilarProperties(p: { id: string; purpose: Purpose; type: string; regionId: number | null; price: number }) {
  const rows = await db
    .select(cardColumns)
    .from(s.properties)
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(and(published, ne(s.properties.id, p.id), eq(s.properties.purpose, p.purpose)))
    .orderBy(
      sql`(${s.properties.type} = ${p.type})::int desc`,
      sql`(${s.properties.regionId} = ${p.regionId})::int desc`,
      sql`abs(${s.properties.price} - ${p.price}) asc`,
    )
    .limit(3);
  return toCards(rows);
}

/** Registra visualização (total e agregado diário para o painel do corretor). */
export async function recordView(propertyId: string) {
  const day = new Date().toISOString().slice(0, 10);
  await db.update(s.properties).set({ viewsTotal: sql`${s.properties.viewsTotal} + 1` }).where(eq(s.properties.id, propertyId));
  await db
    .insert(s.propertyViewsDaily)
    .values({ propertyId, day, views: 1 })
    .onConflictDoUpdate({
      target: [s.propertyViewsDaily.propertyId, s.propertyViewsDaily.day],
      set: { views: sql`${s.propertyViewsDaily.views} + 1` },
    });
}

/* ============ Vitrine do corretor (tela 04) ============ */
export async function getBrokerRegions(brokerId: string) {
  return db
    .select({ id: s.regions.id, neighborhood: s.regions.neighborhood, city: s.regions.city, lat: s.regions.lat, lng: s.regions.lng })
    .from(s.brokerRegions)
    .innerJoin(s.regions, eq(s.regions.id, s.brokerRegions.regionId))
    .where(eq(s.brokerRegions.brokerId, brokerId))
    .orderBy(asc(s.regions.neighborhood));
}

export async function getBrokerBySlug(slug: string) {
  const [b] = await db.select().from(s.brokers).where(eq(s.brokers.slug, slug)).limit(1);
  if (!b) return null;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const [regions, [{ active }], [{ visits }]] = await Promise.all([
    getBrokerRegions(b.id),
    db.select({ active: count() }).from(s.properties).where(and(published, eq(s.properties.brokerId, b.id))),
    db.select({ visits: count() }).from(s.visits).where(and(eq(s.visits.brokerId, b.id), gte(s.visits.startsAt, monthStart))),
  ]);
  return { broker: b, regions, stats: { active, visits } };
}
