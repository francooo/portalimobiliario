import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { addDays, spDayKey, spDayStart, weekStart } from "@/lib/dates";
import { attachCovers } from "@/server/properties";

const rowsOf = <T>(r: unknown) => (r as { rows: T[] }).rows;
const pctDelta = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

/* ============ Contadores da sidebar ============ */
export async function getBrokerBadges(brokerId: string) {
  const [[l], [v], [a]] = await Promise.all([
    db.select({ n: count() }).from(s.leads).where(and(eq(s.leads.brokerId, brokerId), eq(s.leads.status, "novo"))),
    db
      .select({ n: count() })
      .from(s.visits)
      .where(and(eq(s.visits.brokerId, brokerId), eq(s.visits.status, "solicitacao"), gte(s.visits.startsAt, new Date()))),
    db
      .select({ n: count() })
      .from(s.rentalApplications)
      .innerJoin(s.properties, eq(s.properties.id, s.rentalApplications.propertyId))
      .where(and(eq(s.properties.brokerId, brokerId), eq(s.rentalApplications.status, "em_analise"))),
  ]);
  return { leads: l?.n ?? 0, visits: v?.n ?? 0, applications: a?.n ?? 0 };
}

/* ============ Tela 08 — Visão geral ============ */
export async function getDashboard(brokerId: string) {
  const today = spDayKey(new Date());
  const start30 = addDays(today, -29);
  const prevStart = addDays(today, -59);
  const d30 = spDayStart(start30);
  const dPrev = spDayStart(prevStart);
  const mine = eq(s.properties.brokerId, brokerId);

  const [[active], [activeNew], series, [viewsPrev], [leads30], [leadsPrev], [answered], recent, listings] = await Promise.all([
    db.select({ n: count() }).from(s.properties).where(and(mine, eq(s.properties.status, "publicado"))),
    db.select({ n: count() }).from(s.properties).where(and(mine, eq(s.properties.status, "publicado"), gte(s.properties.publishedAt, d30))),
    db
      .select({ day: s.propertyViewsDaily.day, views: sql<number>`sum(${s.propertyViewsDaily.views})::int` })
      .from(s.propertyViewsDaily)
      .innerJoin(s.properties, eq(s.properties.id, s.propertyViewsDaily.propertyId))
      .where(and(mine, gte(s.propertyViewsDaily.day, start30)))
      .groupBy(s.propertyViewsDaily.day),
    db
      .select({ n: sql<number>`coalesce(sum(${s.propertyViewsDaily.views}), 0)::int` })
      .from(s.propertyViewsDaily)
      .innerJoin(s.properties, eq(s.properties.id, s.propertyViewsDaily.propertyId))
      .where(and(mine, gte(s.propertyViewsDaily.day, prevStart), lt(s.propertyViewsDaily.day, start30))),
    db.select({ n: count() }).from(s.leads).where(and(eq(s.leads.brokerId, brokerId), gte(s.leads.createdAt, d30))),
    db.select({ n: count() }).from(s.leads).where(and(eq(s.leads.brokerId, brokerId), gte(s.leads.createdAt, dPrev), lt(s.leads.createdAt, d30))),
    db
      .select({ n: count() })
      .from(s.leads)
      .where(and(eq(s.leads.brokerId, brokerId), gte(s.leads.createdAt, d30), isNotNull(s.leads.firstResponseAt))),
    getRecentLeads(brokerId, 5),
    getMyListings(brokerId, { perPage: 5 }),
  ]);

  const byDay = new Map(series.map((r) => [r.day, r.views]));
  const chart = Array.from({ length: 30 }, (_, i) => {
    const key = addDays(start30, i);
    return { day: key, views: byDay.get(key) ?? 0 };
  });
  const views30 = chart.reduce((a, c) => a + c.views, 0);
  const leadsN = leads30?.n ?? 0;

  return {
    now: Date.now(),
    active: active?.n ?? 0,
    activeNew: activeNew?.n ?? 0,
    views30,
    viewsDelta: pctDelta(views30, viewsPrev?.n ?? 0),
    leads30: leadsN,
    leadsDelta: pctDelta(leadsN, leadsPrev?.n ?? 0),
    responseRate: leadsN > 0 ? Math.round(((answered?.n ?? 0) / leadsN) * 100) : null,
    chart,
    recent,
    listings: listings.items,
  };
}

export async function getRecentLeads(brokerId: string, limit: number) {
  return db
    .select({
      id: s.leads.id,
      name: s.leads.name,
      status: s.leads.status,
      createdAt: s.leads.createdAt,
      type: s.properties.type,
      neighborhood: s.properties.neighborhood,
    })
    .from(s.leads)
    .leftJoin(s.properties, eq(s.properties.id, s.leads.propertyId))
    .where(eq(s.leads.brokerId, brokerId))
    .orderBy(desc(s.leads.createdAt))
    .limit(limit);
}

/* ============ Meus anúncios ============ */
export const LISTING_TABS = [
  { key: "todos", label: "Todos", statuses: null },
  { key: "publicados", label: "Publicados", statuses: ["publicado"] },
  { key: "em-analise", label: "Em análise", statuses: ["em_analise"] },
  { key: "ajustes", label: "Precisam de ajuste", statuses: ["correcao", "recusado"] },
  { key: "rascunhos", label: "Rascunhos", statuses: ["rascunho"] },
  { key: "encerrados", label: "Encerrados", statuses: ["vendido", "suspenso"] },
] as const;
export type ListingTab = (typeof LISTING_TABS)[number]["key"];

export async function getMyListings(brokerId: string, opts: { tab?: ListingTab; q?: string; page?: number; perPage?: number }) {
  const perPage = opts.perPage ?? 20;
  const page = Math.max(1, opts.page ?? 1);
  const tab = LISTING_TABS.find((t) => t.key === opts.tab) ?? LISTING_TABS[0];
  const conds: SQL[] = [eq(s.properties.brokerId, brokerId)];
  if (tab.statuses) conds.push(inArray(s.properties.status, [...tab.statuses]));
  const q = opts.q?.trim();
  if (q) {
    const code = Number(q.replace("#", ""));
    conds.push(
      Number.isInteger(code) && code > 0
        ? eq(s.properties.code, code)
        : or(ilike(s.properties.title, `%${q}%`), ilike(s.properties.neighborhood, `%${q}%`))!,
    );
  }
  const where = and(...conds);
  const contacts = sql<number>`(select count(*)::int from ${s.leads} where ${s.leads.propertyId} = ${s.properties.id})`;

  const [rows, [total], byStatus] = await Promise.all([
    db
      .select({
        id: s.properties.id,
        code: s.properties.code,
        slug: s.properties.slug,
        title: s.properties.title,
        purpose: s.properties.purpose,
        neighborhood: s.properties.neighborhood,
        city: s.properties.city,
        uf: s.properties.uf,
        price: s.properties.price,
        status: s.properties.status,
        qualityPct: s.properties.qualityPct,
        rejectionReason: s.properties.rejectionReason,
        views: s.properties.viewsTotal,
        updatedAt: s.properties.updatedAt,
        contacts,
      })
      .from(s.properties)
      .where(where)
      .orderBy(desc(s.properties.updatedAt))
      .limit(perPage)
      .offset((page - 1) * perPage),
    db.select({ n: count() }).from(s.properties).where(where),
    db
      .select({ status: s.properties.status, n: count() })
      .from(s.properties)
      .where(eq(s.properties.brokerId, brokerId))
      .groupBy(s.properties.status),
  ]);
  const covers = await attachCovers(rows);
  const statusCount = new Map(byStatus.map((r) => [r.status as string, r.n]));
  const tabCounts = Object.fromEntries(
    LISTING_TABS.map((t) => [
      t.key,
      t.statuses ? t.statuses.reduce((a, st) => a + (statusCount.get(st) ?? 0), 0) : byStatus.reduce((a, r) => a + r.n, 0),
    ]),
  ) as Record<ListingTab, number>;

  return {
    items: rows.map((r) => ({ ...r, cover: covers.get(r.id)?.url ?? null })),
    total: total?.n ?? 0,
    page,
    totalPages: Math.max(1, Math.ceil((total?.n ?? 0) / perPage)),
    tabCounts,
  };
}
export type MyListing = Awaited<ReturnType<typeof getMyListings>>["items"][number];

/* ============ Tela 09 — edição ============ */
export async function getListingForEdit(brokerId: string, id: string) {
  const [p] = await db
    .select()
    .from(s.properties)
    .where(and(eq(s.properties.id, id), eq(s.properties.brokerId, brokerId)))
    .limit(1);
  if (!p) return null;
  const [photos, amen] = await Promise.all([
    db
      .select({ url: s.propertyPhotos.url, mediaId: s.propertyPhotos.mediaId, width: s.propertyPhotos.width, height: s.propertyPhotos.height, alt: s.propertyPhotos.alt })
      .from(s.propertyPhotos)
      .where(eq(s.propertyPhotos.propertyId, id))
      .orderBy(asc(s.propertyPhotos.position)),
    db
      .select({ slug: s.amenities.slug })
      .from(s.propertyAmenities)
      .innerJoin(s.amenities, eq(s.amenities.id, s.propertyAmenities.amenityId))
      .where(eq(s.propertyAmenities.propertyId, id)),
  ]);
  return { property: p, photos, amenities: amen.map((a) => a.slug) };
}

export async function getBrokerRegionIds(brokerId: string) {
  const rows = await db.select({ id: s.brokerRegions.regionId }).from(s.brokerRegions).where(eq(s.brokerRegions.brokerId, brokerId));
  return rows.map((r) => r.id);
}

/* ============ Tela 13 — Leads e mensagens ============ */
export const LEAD_FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "novos", label: "Novos" },
  { key: "abertos", label: "Abertos" },
  { key: "encerrados", label: "Encerrados" },
] as const;
export type LeadFilter = (typeof LEAD_FILTERS)[number]["key"];

export type InboxItem = {
  id: string;
  name: string;
  status: string;
  lastMessageAt: Date;
  snippet: string | null;
  unread: number;
  propertyTitle: string | null;
  propertyType: string | null;
  neighborhood: string | null;
};

export async function getInbox(brokerId: string, filter: LeadFilter, q?: string): Promise<InboxItem[]> {
  const conds: SQL[] = [sql`l.broker_id = ${brokerId}`];
  if (filter === "novos") conds.push(sql`l.status = 'novo'`);
  if (filter === "abertos") conds.push(sql`l.status in ('aberto','em_atendimento')`);
  if (filter === "encerrados") conds.push(sql`l.status in ('ganho','perdido')`);
  const term = q?.trim();
  if (term) {
    const like = `%${term}%`;
    conds.push(sql`(l.name ilike ${like} or p.title ilike ${like} or p.neighborhood ilike ${like})`);
  }
  const res = await db.execute(sql`
    select l.id, l.name, l.status, l.last_message_at as "lastMessageAt",
      p.title as "propertyTitle", p.type as "propertyType", p.neighborhood,
      (select m.body from messages m where m.lead_id = l.id order by m.created_at desc limit 1) as snippet,
      (select count(*)::int from messages m where m.lead_id = l.id and m.from_broker = false and m.read_at is null) as unread
    from leads l
    left join properties p on p.id = l.property_id
    where ${sql.join(conds, sql` and `)}
    order by l.last_message_at desc
    limit 100`);
  return rowsOf<InboxItem & { lastMessageAt: string | Date }>(res).map((r) => ({ ...r, lastMessageAt: new Date(r.lastMessageAt) }));
}

export async function getLeadKpis(brokerId: string) {
  const now = new Date();
  const today = spDayKey(now);
  const wk = weekStart(today);
  const res = await db.execute(sql`
    select
      (select count(*)::int from leads where broker_id = ${brokerId} and status = 'novo') as novos,
      (select count(*)::int from leads where broker_id = ${brokerId} and created_at >= ${spDayStart(today).toISOString()}) as hoje,
      (select count(*)::int from leads l where l.broker_id = ${brokerId} and l.status not in ('ganho','perdido') and
         (select m.from_broker from messages m where m.lead_id = l.id order by m.created_at desc limit 1) = false) as aguardando,
      (select count(*)::int from visits where broker_id = ${brokerId} and status <> 'cancelada'
         and starts_at >= ${spDayStart(wk).toISOString()} and starts_at < ${spDayStart(addDays(wk, 7)).toISOString()}) as visitas,
      (select round(avg(extract(epoch from (first_response_at - created_at)) / 60))::int from leads
         where broker_id = ${brokerId} and first_response_at >= created_at
         and created_at >= ${new Date(now.getTime() - 30 * 86400000).toISOString()}) as resposta`);
  const r = rowsOf<{ novos: number; hoje: number; aguardando: number; visitas: number; resposta: number | null }>(res)[0]!;
  return r;
}

export async function getLeadThread(brokerId: string, leadId: string) {
  const [row] = await db
    .select({ lead: s.leads, property: { id: s.properties.id, title: s.properties.title, code: s.properties.code, slug: s.properties.slug, neighborhood: s.properties.neighborhood, city: s.properties.city, price: s.properties.price, purpose: s.properties.purpose } })
    .from(s.leads)
    .leftJoin(s.properties, eq(s.properties.id, s.leads.propertyId))
    .where(and(eq(s.leads.id, leadId), eq(s.leads.brokerId, brokerId)))
    .limit(1);
  if (!row) return null;
  const [msgs, nextVisit] = await Promise.all([
    db.select().from(s.messages).where(eq(s.messages.leadId, leadId)).orderBy(asc(s.messages.createdAt)),
    db
      .select({ id: s.visits.id, startsAt: s.visits.startsAt, status: s.visits.status })
      .from(s.visits)
      .where(and(eq(s.visits.leadId, leadId), ne(s.visits.status, "cancelada"), gte(s.visits.startsAt, new Date())))
      .orderBy(asc(s.visits.startsAt))
      .limit(1),
  ]);
  const cover = row.property ? (await attachCovers([{ id: row.property.id }])).get(row.property.id)?.url ?? null : null;
  return { lead: row.lead, property: row.property ? { ...row.property, cover } : null, messages: msgs, nextVisit: nextVisit[0] ?? null };
}

/* ============ Tela 12 — Agenda de visitas ============ */
export async function getAgenda(brokerId: string, opts: { week: string; day: string; status?: string }) {
  const now = new Date();
  const today = spDayKey(now);
  const wkStart = spDayStart(opts.week);
  const wkEnd = spDayStart(addDays(opts.week, 7));
  const statusCond = opts.status ? eq(s.visits.status, opts.status as "confirmada") : undefined;

  const [weekRows, todayRows, [pending], [next]] = await Promise.all([
    db
      .select({
        id: s.visits.id,
        name: s.visits.name,
        phone: s.visits.phone,
        email: s.visits.email,
        startsAt: s.visits.startsAt,
        durationMin: s.visits.durationMin,
        status: s.visits.status,
        source: s.visits.source,
        notes: s.visits.notes,
        leadId: s.visits.leadId,
        propertyId: s.properties.id,
        title: s.properties.title,
        code: s.properties.code,
        slug: s.properties.slug,
        street: s.properties.street,
        number: s.properties.number,
        neighborhood: s.properties.neighborhood,
        city: s.properties.city,
        price: s.properties.price,
        purpose: s.properties.purpose,
      })
      .from(s.visits)
      .innerJoin(s.properties, eq(s.properties.id, s.visits.propertyId))
      .where(and(eq(s.visits.brokerId, brokerId), gte(s.visits.startsAt, wkStart), lt(s.visits.startsAt, wkEnd), statusCond))
      .orderBy(asc(s.visits.startsAt)),
    db
      .select({ n: count() })
      .from(s.visits)
      .where(
        and(
          eq(s.visits.brokerId, brokerId),
          ne(s.visits.status, "cancelada"),
          gte(s.visits.startsAt, spDayStart(today)),
          lt(s.visits.startsAt, spDayStart(addDays(today, 1))),
        ),
      ),
    db
      .select({ n: count() })
      .from(s.visits)
      .where(and(eq(s.visits.brokerId, brokerId), inArray(s.visits.status, ["solicitacao", "a_confirmar"]), gte(s.visits.startsAt, now))),
    db
      .select({ startsAt: s.visits.startsAt })
      .from(s.visits)
      .where(and(eq(s.visits.brokerId, brokerId), eq(s.visits.status, "confirmada"), gte(s.visits.startsAt, now)))
      .orderBy(asc(s.visits.startsAt))
      .limit(1),
  ]);

  const covers = await attachCovers(weekRows.map((r) => ({ id: r.propertyId })));
  const items = weekRows.map((r) => ({ ...r, cover: covers.get(r.propertyId)?.url ?? null, dayKey: spDayKey(r.startsAt) }));
  const days = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(opts.week, i);
    return { key, count: items.filter((v) => v.dayKey === key && v.status !== "cancelada").length };
  });

  return {
    days,
    items,
    dayItems: items.filter((v) => v.dayKey === opts.day),
    kpis: {
      today: todayRows[0]?.n ?? 0,
      pending: pending?.n ?? 0,
      next: next?.startsAt ?? null,
      week: items.filter((v) => v.status !== "cancelada").length,
    },
  };
}
export type AgendaItem = Awaited<ReturnType<typeof getAgenda>>["items"][number];

export async function getAvailability(brokerId: string) {
  const [availability, blocks] = await Promise.all([
    db.select().from(s.brokerAvailability).where(eq(s.brokerAvailability.brokerId, brokerId)).orderBy(asc(s.brokerAvailability.weekday)),
    db
      .select()
      .from(s.brokerBlocks)
      .where(and(eq(s.brokerBlocks.brokerId, brokerId), gte(s.brokerBlocks.endsAt, new Date())))
      .orderBy(asc(s.brokerBlocks.startsAt)),
  ]);
  return { availability, blocks };
}
