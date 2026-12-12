import "server-only";
import { and, asc, count, desc, eq, gte, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { spDayKey, spDayStart } from "@/lib/dates";
import { attachCovers, countMatching, findMatching, savedToQuery } from "@/server/properties";

type U = { id: string; email?: string | null };

/** Conversas do cliente: as ligadas à conta ou, sem conta ligada, ao mesmo e-mail. */
const myLeads = (u: U) => or(eq(s.leads.userId, u.id), and(isNull(s.leads.userId), eq(s.leads.email, u.email ?? "")))!;
const myVisits = (u: U) => or(eq(s.visits.userId, u.id), and(isNull(s.visits.userId), eq(s.visits.email, u.email ?? "")))!;

export async function getAccountBadges(u: U) {
  const [r] = await db
    .select({ n: count() })
    .from(s.messages)
    .innerJoin(s.leads, eq(s.leads.id, s.messages.leadId))
    .where(and(myLeads(u), eq(s.messages.fromBroker, true), isNull(s.messages.readAt)));
  return { messages: r?.n ?? 0 };
}

export async function getNotificationPrefs(userId: string) {
  const [p] = await db.select().from(s.notificationPrefs).where(eq(s.notificationPrefs.userId, userId)).limit(1);
  return p ?? { userId, email: true, portal: true, defaultFrequency: "imediata" as const };
}

/* ============ Visão geral ============ */
export async function getOverview(u: U) {
  const now = new Date();
  const [[searches], [favs], [visits], badges, apps, notifications] = await Promise.all([
    db.select({ n: count() }).from(s.savedSearches).where(eq(s.savedSearches.userId, u.id)),
    db.select({ n: count() }).from(s.favorites).where(eq(s.favorites.userId, u.id)),
    db
      .select({ n: count() })
      .from(s.visits)
      .where(and(myVisits(u), gte(s.visits.startsAt, now), inArray(s.visits.status, ["solicitacao", "a_confirmar", "confirmada"]))),
    getAccountBadges(u),
    db
      .select({ id: s.rentalApplications.id, status: s.rentalApplications.status, step: s.rentalApplications.step, title: s.properties.title })
      .from(s.rentalApplications)
      .innerJoin(s.properties, eq(s.properties.id, s.rentalApplications.propertyId))
      .where(and(eq(s.rentalApplications.userId, u.id), ne(s.rentalApplications.status, "cancelada")))
      .orderBy(desc(s.rentalApplications.updatedAt))
      .limit(3),
    db.select().from(s.notifications).where(eq(s.notifications.userId, u.id)).orderBy(desc(s.notifications.createdAt)).limit(8),
  ]);
  return {
    now: now.getTime(),
    counts: { searches: searches?.n ?? 0, favorites: favs?.n ?? 0, visits: visits?.n ?? 0, messages: badges.messages },
    applications: apps,
    notifications,
  };
}

export async function markNotificationsRead(userId: string) {
  await db.update(s.notifications).set({ readAt: new Date() }).where(and(eq(s.notifications.userId, userId), isNull(s.notifications.readAt)));
}

/* ============ Tela 11 — Buscas salvas ============ */
export const SAVED_SORTS = [
  { value: "recentes", label: "Mais recentes" },
  { value: "novidades", label: "Mais novidades" },
  { value: "nome", label: "Nome" },
] as const;
export type SavedSort = (typeof SAVED_SORTS)[number]["value"];

export async function getSavedSearches(userId: string, sort: SavedSort) {
  const now = new Date();
  const todayStart = spDayStart(spDayKey(now));
  const [rows, prefs] = await Promise.all([
    db.select().from(s.savedSearches).where(eq(s.savedSearches.userId, userId)).orderBy(desc(s.savedSearches.updatedAt)),
    getNotificationPrefs(userId),
  ]);

  const enriched = await Promise.all(
    rows.map(async (q) => {
      const base = savedToQuery(q.filters);
      const [total, fresh, today, top] = await Promise.all([
        countMatching(base),
        countMatching({ ...base, publishedAfter: q.lastSeenAt }),
        findMatching({ ...base, publishedAfter: todayStart }, 50),
        findMatching(base, 2),
      ]);
      return { ...q, total, fresh, todayIds: today.map((p) => p.id), top };
    }),
  );

  if (sort === "nome") enriched.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  if (sort === "novidades") enriched.sort((a, b) => b.fresh - a.fresh);

  // "Combina com você": imóveis novos primeiro, sem repetir
  const seen = new Set<string>();
  const matches = enriched
    .filter((q) => q.frequency !== "pausada")
    .flatMap((q) => q.top)
    .sort((a, b) => Number(b.isNew) - Number(a.isNew))
    .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
    .slice(0, 2);

  const lastAlert = rows.reduce<Date | null>((acc, q) => (q.lastAlertAt && (!acc || q.lastAlertAt > acc) ? q.lastAlertAt : acc), null);
  return {
    now: now.getTime(),
    searches: enriched.map((q) => ({ ...q, todayIds: undefined, top: undefined })),
    kpis: {
      active: rows.filter((q) => q.frequency !== "pausada").length,
      newToday: new Set(enriched.flatMap((q) => q.todayIds)).size,
      lastAlert,
    },
    prefs,
    matches,
  };
}

export async function getSavedSearch(userId: string, id: string) {
  const [q] = await db.select().from(s.savedSearches).where(and(eq(s.savedSearches.id, id), eq(s.savedSearches.userId, userId))).limit(1);
  return q ?? null;
}

export async function getRegionOptions() {
  return db
    .select({ slug: s.regions.slug, neighborhood: s.regions.neighborhood, city: s.regions.city })
    .from(s.regions)
    .orderBy(asc(s.regions.city), asc(s.regions.neighborhood));
}

/* ============ Favoritos ============ */
export { getFavoriteCards } from "@/server/properties";

/* ============ Minhas visitas ============ */
export async function getMyVisits(u: U) {
  const rows = await db
    .select({
      id: s.visits.id,
      startsAt: s.visits.startsAt,
      durationMin: s.visits.durationMin,
      status: s.visits.status,
      notes: s.visits.notes,
      propertyId: s.properties.id,
      title: s.properties.title,
      code: s.properties.code,
      slug: s.properties.slug,
      address: s.properties.street,
      neighborhood: s.properties.neighborhood,
      city: s.properties.city,
      showAddress: s.properties.showExactAddress,
      broker: s.brokers.displayName,
      brokerSlug: s.brokers.slug,
      brokerPhone: s.brokers.whatsapp,
    })
    .from(s.visits)
    .innerJoin(s.properties, eq(s.properties.id, s.visits.propertyId))
    .innerJoin(s.brokers, eq(s.brokers.id, s.visits.brokerId))
    .where(myVisits(u))
    .orderBy(desc(s.visits.startsAt));
  const covers = await attachCovers(rows.map((r) => ({ id: r.propertyId })));
  const now = Date.now();
  const list = rows.map((r) => ({ ...r, cover: covers.get(r.propertyId)?.url ?? null }));
  const isUpcoming = (v: (typeof list)[number]) => v.startsAt.getTime() >= now && ["solicitacao", "a_confirmar", "confirmada"].includes(v.status);
  return { now, upcoming: list.filter(isUpcoming).reverse(), past: list.filter((v) => !isUpcoming(v)) };
}

export async function getMyVisit(u: U, id: string) {
  const [v] = await db
    .select({ v: s.visits, brokerUserId: s.brokers.userId, title: s.properties.title, code: s.properties.code })
    .from(s.visits)
    .innerJoin(s.brokers, eq(s.brokers.id, s.visits.brokerId))
    .innerJoin(s.properties, eq(s.properties.id, s.visits.propertyId))
    .where(and(eq(s.visits.id, id), myVisits(u)))
    .limit(1);
  return v ?? null;
}

/* ============ Mensagens ============ */
export async function getConversations(u: U) {
  const res = await db.execute<{
    id: string;
    status: string;
    last_message_at: Date | string | null;
    created_at: Date | string;
    property_id: string | null;
    title: string | null;
    code: number | null;
    slug: string | null;
    broker: string;
    broker_avatar: string | null;
    last_body: string | null;
    last_from_broker: boolean | null;
    unread: number;
  }>(sql`
    select l.id, l.status, l.last_message_at, l.created_at, p.id as property_id, p.title, p.code, p.slug,
      b.display_name as broker, b.avatar_url as broker_avatar,
      lm.body as last_body, lm.from_broker as last_from_broker,
      (select count(*)::int from ${s.messages} m where m.lead_id = l.id and m.from_broker = true and m.read_at is null) as unread
    from ${s.leads} l
    join ${s.brokers} b on b.id = l.broker_id
    left join ${s.properties} p on p.id = l.property_id
    left join lateral (select body, from_broker from ${s.messages} m where m.lead_id = l.id order by m.created_at desc limit 1) lm on true
    where (l.user_id = ${u.id} or (l.user_id is null and l.email = ${u.email ?? ""}))
    order by coalesce(l.last_message_at, l.created_at) desc
    limit 100`);
  return { now: Date.now(), items: res.rows.map((r) => ({ ...r, at: new Date(r.last_message_at ?? r.created_at) })) };
}

export async function getConversation(u: U, leadId: string) {
  const [row] = await db
    .select({
      lead: s.leads,
      broker: { id: s.brokers.id, name: s.brokers.displayName, slug: s.brokers.slug, avatar: s.brokers.avatarUrl, userId: s.brokers.userId },
      property: { id: s.properties.id, title: s.properties.title, code: s.properties.code, slug: s.properties.slug, price: s.properties.price, purpose: s.properties.purpose },
    })
    .from(s.leads)
    .innerJoin(s.brokers, eq(s.brokers.id, s.leads.brokerId))
    .leftJoin(s.properties, eq(s.properties.id, s.leads.propertyId))
    .where(and(eq(s.leads.id, leadId), myLeads(u)))
    .limit(1);
  if (!row) return null;
  const messages = await db.select().from(s.messages).where(eq(s.messages.leadId, leadId)).orderBy(asc(s.messages.createdAt));
  return { ...row, messages };
}

export async function markConversationRead(leadId: string) {
  await db
    .update(s.messages)
    .set({ readAt: new Date() })
    .where(and(eq(s.messages.leadId, leadId), eq(s.messages.fromBroker, true), isNull(s.messages.readAt)));
}

export { myLeads, myVisits };

/* ============ Tela 14 — Locação ============ */
const appColumns = {
  app: s.rentalApplications,
  property: {
    id: s.properties.id,
    title: s.properties.title,
    code: s.properties.code,
    slug: s.properties.slug,
    price: s.properties.price,
    condoFee: s.properties.condoFee,
    iptu: s.properties.iptu,
    street: s.properties.street,
    neighborhood: s.properties.neighborhood,
    city: s.properties.city,
    usefulArea: s.properties.usefulArea,
    bedrooms: s.properties.bedrooms,
    bathrooms: s.properties.bathrooms,
    parking: s.properties.parking,
    status: s.properties.status,
    purpose: s.properties.purpose,
  },
  broker: { id: s.brokers.id, name: s.brokers.displayName, slug: s.brokers.slug, avatar: s.brokers.avatarUrl, userId: s.brokers.userId, agency: s.brokers.agency },
};

const docColumns = {
  id: s.rentalDocuments.id,
  kind: s.rentalDocuments.kind,
  fileName: s.rentalDocuments.fileName,
  status: s.rentalDocuments.status,
  note: s.rentalDocuments.note,
  uploadedAt: s.rentalDocuments.uploadedAt,
  hasFile: sql<boolean>`${s.rentalDocuments.mediaId} is not null`,
};

export async function getMyApplications(userId: string) {
  const rows = await db
    .select(appColumns)
    .from(s.rentalApplications)
    .innerJoin(s.properties, eq(s.properties.id, s.rentalApplications.propertyId))
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(eq(s.rentalApplications.userId, userId))
    .orderBy(desc(s.rentalApplications.updatedAt));
  const covers = await attachCovers(rows.map((r) => r.property));
  return rows.map((r) => ({ ...r, cover: covers.get(r.property.id)?.url ?? null }));
}

async function loadApplication(where: ReturnType<typeof and>) {
  const [row] = await db
    .select(appColumns)
    .from(s.rentalApplications)
    .innerJoin(s.properties, eq(s.properties.id, s.rentalApplications.propertyId))
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(where)
    .limit(1);
  if (!row) return null;
  const [docs, covers] = await Promise.all([
    db.select(docColumns).from(s.rentalDocuments).where(eq(s.rentalDocuments.applicationId, row.app.id)),
    attachCovers([row.property]),
  ]);
  return { ...row, docs, cover: covers.get(row.property.id)?.url ?? null, today: spDayKey(new Date()) };
}

export const getMyApplication = (userId: string, id: string) =>
  loadApplication(and(eq(s.rentalApplications.id, id), eq(s.rentalApplications.userId, userId)));

/* ---------- lado do corretor ---------- */
export const APPLICATION_TABS = [
  { value: "em_analise", label: "Em análise" },
  { value: "aprovada", label: "Aprovadas" },
  { value: "recusada", label: "Recusadas" },
  { value: "cancelada", label: "Canceladas" },
] as const;
export type ApplicationTab = (typeof APPLICATION_TABS)[number]["value"];

export async function getBrokerApplications(brokerId: string, tab: ApplicationTab) {
  const [rows, counts] = await Promise.all([
    db
      .select({
        id: s.rentalApplications.id,
        status: s.rentalApplications.status,
        fullName: s.rentalApplications.fullName,
        income: s.rentalApplications.income,
        proposedRent: s.rentalApplications.proposedRent,
        moveInDate: s.rentalApplications.moveInDate,
        submittedAt: s.rentalApplications.submittedAt,
        title: s.properties.title,
        code: s.properties.code,
        price: s.properties.price,
        docs: sql<number>`(select count(*)::int from ${s.rentalDocuments} d where d.application_id = ${s.rentalApplications.id} and d.media_id is not null)`,
      })
      .from(s.rentalApplications)
      .innerJoin(s.properties, eq(s.properties.id, s.rentalApplications.propertyId))
      .where(and(eq(s.properties.brokerId, brokerId), eq(s.rentalApplications.status, tab)))
      .orderBy(desc(s.rentalApplications.submittedAt)),
    db
      .select({ status: s.rentalApplications.status, n: count() })
      .from(s.rentalApplications)
      .innerJoin(s.properties, eq(s.properties.id, s.rentalApplications.propertyId))
      .where(and(eq(s.properties.brokerId, brokerId), ne(s.rentalApplications.status, "rascunho")))
      .groupBy(s.rentalApplications.status),
  ]);
  return { rows, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Record<string, number> };
}

/** Rascunhos nunca aparecem para o corretor. */
export const getBrokerApplication = (brokerId: string, id: string) =>
  loadApplication(and(eq(s.rentalApplications.id, id), eq(s.properties.brokerId, brokerId), ne(s.rentalApplications.status, "rascunho")));


/** Usado pela rota do documento: quem pode abrir o arquivo. */
export async function getDocumentForViewer(docId: number, userId: string) {
  const [row] = await db
    .select({
      mediaId: s.rentalDocuments.mediaId,
      fileName: s.rentalDocuments.fileName,
      applicantId: s.rentalApplications.userId,
      appStatus: s.rentalApplications.status,
      brokerUserId: s.brokers.userId,
    })
    .from(s.rentalDocuments)
    .innerJoin(s.rentalApplications, eq(s.rentalApplications.id, s.rentalDocuments.applicationId))
    .innerJoin(s.properties, eq(s.properties.id, s.rentalApplications.propertyId))
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(eq(s.rentalDocuments.id, docId))
    .limit(1);
  if (!row?.mediaId) return null;
  const isApplicant = row.applicantId === userId;
  const isBroker = row.brokerUserId === userId && row.appStatus !== "rascunho";
  if (!isApplicant && !isBroker) return null;
  const [m] = await db.select({ mime: s.media.mime, data: s.media.data }).from(s.media).where(eq(s.media.id, row.mediaId)).limit(1);
  return m ? { ...m, fileName: row.fileName } : null;
}


