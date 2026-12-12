import "server-only";
import { and, asc, eq, gt, isNotNull, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";
import type { CostRule } from "@/lib/costs";
import type { OwnerInput } from "@/lib/owner-estimate";
import { attachCovers } from "@/server/properties";

/* ============ Tela 15 — regras de custo por município ============ */
export async function getCostRules(): Promise<CostRule[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("cost-rules");
  return db
    .select({
      id: s.costRules.id,
      city: s.costRules.city,
      uf: s.costRules.uf,
      itbiPct: s.costRules.itbiPct,
      registryPct: s.costRules.registryPct,
      deedPct: s.costRules.deedPct,
      certificatesFee: s.costRules.certificatesFee,
      bankFee: s.costRules.bankFee,
      source: s.costRules.source,
      validatedAt: s.costRules.validatedAt,
    })
    .from(s.costRules)
    // município com mais anúncios primeiro: é o padrão do simulador
    .orderBy(
      sql`(select count(*) from ${s.properties} p where p.city = ${s.costRules.city} and p.uf = ${s.costRules.uf} and p.status = 'publicado') desc`,
      asc(s.costRules.city),
    );
}

/* ============ Tela 16 — estimativa para proprietário ============ */
export const MIN_SAMPLE = 3;

function quantile(sorted: number[], q: number) {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

export async function getRegionBySlug(slug: string) {
  const [r] = await db.select().from(s.regions).where(eq(s.regions.slug, slug)).limit(1);
  return r ?? null;
}

/**
 * Faixa a partir de anúncios publicados (preço ANUNCIADO por m²):
 * quartil inferior a superior × área; referência = mediana × área.
 * Sem coeficientes inventados: abaixo de MIN_SAMPLE referências não há faixa.
 */
export async function getOwnerEstimate(input: OwnerInput) {
  const region = await getRegionBySlug(input.region);
  if (!region) return null;

  const base = [
    eq(s.properties.status, "publicado"),
    eq(s.properties.purpose, input.purpose),
    eq(s.properties.type, input.type as "apartamento"),
    isNotNull(s.properties.usefulArea),
    gt(s.properties.usefulArea, 0),
  ];
  const cols = {
    id: s.properties.id,
    code: s.properties.code,
    slug: s.properties.slug,
    title: s.properties.title,
    type: s.properties.type,
    price: s.properties.price,
    usefulArea: s.properties.usefulArea,
    bedrooms: s.properties.bedrooms,
    parking: s.properties.parking,
    neighborhood: s.properties.neighborhood,
  };
  const near = (rows: { bedrooms: number }[]) => rows.filter((r) => Math.abs(r.bedrooms - input.bedrooms) <= 1);

  // 1) mesmo bairro  2) mesma cidade (indicado na tela)
  let scope: "bairro" | "cidade" = "bairro";
  let rows = await db.select(cols).from(s.properties).where(and(...base, eq(s.properties.regionId, region.id)));
  if (rows.length < MIN_SAMPLE) {
    scope = "cidade";
    rows = await db.select(cols).from(s.properties).where(and(...base, eq(s.properties.city, region.city), eq(s.properties.uf, region.uf)));
  }
  // prioriza quartos parecidos (±1) se ainda houver amostra suficiente
  const similar = near(rows) as typeof rows;
  const sample = similar.length >= MIN_SAMPLE ? similar : rows;

  const ppm2 = sample.map((r) => r.price / r.usefulArea!).sort((a, b) => a - b);
  const enough = ppm2.length >= MIN_SAMPLE;
  const step = input.purpose === "venda" ? 10_000 : 50;
  const round = (v: number) => Math.round(v / step) * step;

  const comps = [...sample].sort((a, b) => Math.abs(a.usefulArea! - input.area) - Math.abs(b.usefulArea! - input.area)).slice(0, 3);
  const covers = await attachCovers(comps);

  const [brokers] = await db
    .select({ n: sql<number>`count(distinct ${s.brokerRegions.brokerId})::int` })
    .from(s.brokerRegions)
    .innerJoin(s.brokers, eq(s.brokers.id, s.brokerRegions.brokerId))
    .where(and(eq(s.brokerRegions.regionId, region.id), eq(s.brokers.creciStatus, "validado")));

  return {
    region: { id: region.id, slug: region.slug, name: `${region.neighborhood}, ${region.city}`, neighborhood: region.neighborhood, uf: region.uf, lat: region.lat, lng: region.lng },
    scope,
    sampleSize: ppm2.length,
    enough,
    range: enough ? { min: round(quantile(ppm2, 0.25) * input.area), max: round(quantile(ppm2, 0.75) * input.area), ref: round(quantile(ppm2, 0.5) * input.area) } : null,
    medianPpm2: enough ? quantile(ppm2, 0.5) : null,
    comparables: comps.map((c) => ({ ...c, cover: covers.get(c.id)?.url ?? null })),
    brokersInRegion: brokers?.n ?? 0,
  };
}

export async function getRegionsForSelect() {
  "use cache";
  cacheLife("hours");
  cacheTag("regions");
  return db
    .select({ slug: s.regions.slug, neighborhood: s.regions.neighborhood, city: s.regions.city, uf: s.regions.uf })
    .from(s.regions)
    .orderBy(asc(s.regions.city), asc(s.regions.neighborhood));
}
