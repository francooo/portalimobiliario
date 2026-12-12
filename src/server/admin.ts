import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { attachCovers } from "@/server/properties";

const rowsOf = <T>(r: unknown) => (r as { rows: T[] }).rows;

/* ============ Contadores da sidebar ============ */
export async function getAdminBadges() {
  const [[p], [b], [r]] = await Promise.all([
    db.select({ n: count() }).from(s.properties).where(eq(s.properties.status, "em_analise")),
    db.select({ n: count() }).from(s.brokers).where(eq(s.brokers.creciStatus, "pendente")),
    db.select({ n: count() }).from(s.reports).where(isNull(s.reports.resolvedAt)),
  ]);
  return { pending: p?.n ?? 0, brokers: b?.n ?? 0, reports: r?.n ?? 0 };
}

/* ============ Painel do admin ============ */
export async function getAdminDashboard() {
  const since = new Date(Date.now() - 30 * 86400000);
  const [badges, [published], [brokersOk], [leads30], [users30], oldest, events] = await Promise.all([
    getAdminBadges(),
    db.select({ n: count() }).from(s.properties).where(eq(s.properties.status, "publicado")),
    db.select({ n: count() }).from(s.brokers).where(eq(s.brokers.creciStatus, "validado")),
    db.select({ n: count() }).from(s.leads).where(gte(s.leads.createdAt, since)),
    db.select({ n: count() }).from(s.users).where(gte(s.users.createdAt, since)),
    db
      .select({ id: s.properties.id, code: s.properties.code, title: s.properties.title, submittedAt: s.properties.submittedAt, broker: s.brokers.displayName })
      .from(s.properties)
      .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
      .where(eq(s.properties.status, "em_analise"))
      .orderBy(asc(s.properties.submittedAt))
      .limit(5),
    db
      .select({
        id: s.moderationEvents.id,
        action: s.moderationEvents.action,
        reason: s.moderationEvents.reason,
        createdAt: s.moderationEvents.createdAt,
        code: s.properties.code,
        title: s.properties.title,
        admin: s.users.name,
      })
      .from(s.moderationEvents)
      .innerJoin(s.properties, eq(s.properties.id, s.moderationEvents.propertyId))
      .leftJoin(s.users, eq(s.users.id, s.moderationEvents.adminId))
      .orderBy(desc(s.moderationEvents.createdAt))
      .limit(8),
  ]);
  return {
    now: Date.now(),
    badges,
    published: published?.n ?? 0,
    brokersOk: brokersOk?.n ?? 0,
    leads30: leads30?.n ?? 0,
    users30: users30?.n ?? 0,
    oldest,
    events,
  };
}

/* ============ Tela 10 — Moderação ============ */
export const MOD_TABS = [
  { key: "pendentes", label: "Pendentes", statuses: ["em_analise"] },
  { key: "aprovados", label: "Aprovados", statuses: ["publicado"] },
  { key: "recusados", label: "Recusados", statuses: ["recusado", "correcao"] },
  { key: "suspensos", label: "Suspensos", statuses: ["suspenso"] },
  { key: "denuncias", label: "Denúncias", statuses: null },
] as const;
export type ModTab = (typeof MOD_TABS)[number]["key"];

const openReports = sql<number>`(select count(*)::int from ${s.reports} where ${s.reports.propertyId} = ${s.properties.id} and ${s.reports.resolvedAt} is null)`;

export async function getModerationQueue(f: { tab: ModTab; q?: string; type?: string; regionId?: number; page: number; perPage?: number }) {
  const perPage = f.perPage ?? 10;
  const tab = MOD_TABS.find((t) => t.key === f.tab) ?? MOD_TABS[0];
  const conds: SQL[] = [];
  if (tab.statuses) conds.push(inArray(s.properties.status, [...tab.statuses]));
  else conds.push(sql`${openReports} > 0`);
  if (f.type) conds.push(eq(s.properties.type, f.type as "apartamento"));
  if (f.regionId) conds.push(eq(s.properties.regionId, f.regionId));
  const q = f.q?.trim();
  if (q) {
    const code = Number(q.replace("#", ""));
    conds.push(
      Number.isInteger(code) && code > 0
        ? eq(s.properties.code, code)
        : or(ilike(s.properties.title, `%${q}%`), ilike(s.properties.neighborhood, `%${q}%`), ilike(s.brokers.displayName, `%${q}%`), ilike(s.users.name, `%${q}%`))!,
    );
  }
  const where = and(...conds);
  const order = tab.key === "pendentes" ? asc(s.properties.submittedAt) : desc(s.properties.updatedAt);

  const base = () =>
    db
      .select({
        id: s.properties.id,
        code: s.properties.code,
        slug: s.properties.slug,
        title: s.properties.title,
        price: s.properties.price,
        purpose: s.properties.purpose,
        neighborhood: s.properties.neighborhood,
        city: s.properties.city,
        uf: s.properties.uf,
        status: s.properties.status,
        submittedAt: s.properties.submittedAt,
        updatedAt: s.properties.updatedAt,
        qualityPct: s.properties.qualityPct,
        brokerName: s.users.name,
        brokerDisplay: s.brokers.displayName,
        creci: s.brokers.creci,
        creciUf: s.brokers.creciUf,
        creciStatus: s.brokers.creciStatus,
        reports: openReports,
      })
      .from(s.properties)
      .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
      .innerJoin(s.users, eq(s.users.id, s.brokers.userId));

  const [rows, [total], tabCountsRaw] = await Promise.all([
    base().where(where).orderBy(order).limit(perPage).offset((f.page - 1) * perPage),
    db
      .select({ n: count() })
      .from(s.properties)
      .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
      .innerJoin(s.users, eq(s.users.id, s.brokers.userId))
      .where(where),
    db.execute(sql`
      select
        (select count(*)::int from properties where status = 'em_analise') as pendentes,
        (select count(*)::int from properties where status = 'publicado') as aprovados,
        (select count(*)::int from properties where status in ('recusado','correcao')) as recusados,
        (select count(*)::int from properties where status = 'suspenso') as suspensos,
        (select count(distinct property_id)::int from reports where resolved_at is null) as denuncias`),
  ]);
  const covers = await attachCovers(rows);
  return {
    items: rows.map((r) => ({ ...r, cover: covers.get(r.id)?.url ?? null })),
    total: total?.n ?? 0,
    totalPages: Math.max(1, Math.ceil((total?.n ?? 0) / perPage)),
    tabCounts: rowsOf<Record<ModTab, number>>(tabCountsRaw)[0]!,
  };
}
export type ModRow = Awaited<ReturnType<typeof getModerationQueue>>["items"][number];

/** Sinais simples de spam/contato direto na descrição (burlar o portal). */
export function spamSignals(text: string | null) {
  const t = text ?? "";
  const found: string[] = [];
  if (/https?:\/\/|www\./i.test(t)) found.push("link externo");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) found.push("e-mail");
  if (/(\(?\d{2}\)?\s?)?9?\d{4}[-\s]?\d{4}/.test(t)) found.push("telefone");
  const letters = t.replace(/[^A-Za-zÀ-ú]/g, "");
  if (letters.length > 40 && letters === letters.toUpperCase()) found.push("texto todo em maiúsculas");
  return found;
}

export async function getModerationPreview(id: string) {
  const [row] = await db
    .select({ p: s.properties, b: s.brokers, u: { name: s.users.name, email: s.users.email, status: s.users.status } })
    .from(s.properties)
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .innerJoin(s.users, eq(s.users.id, s.brokers.userId))
    .where(eq(s.properties.id, id))
    .limit(1);
  if (!row) return null;
  const p = row.p;

  const [photos, [regionsN], medianRes, reports, history] = await Promise.all([
    db
      .select({ url: s.propertyPhotos.url, width: s.propertyPhotos.width, alt: s.propertyPhotos.alt })
      .from(s.propertyPhotos)
      .where(eq(s.propertyPhotos.propertyId, id))
      .orderBy(asc(s.propertyPhotos.position)),
    db.select({ n: count() }).from(s.brokerRegions).where(eq(s.brokerRegions.brokerId, row.b.id)),
    p.regionId && p.usefulArea
      ? db.execute(sql`
          select percentile_cont(0.5) within group (order by price / useful_area) as med, count(*)::int as n
          from properties
          where status = 'publicado' and purpose = ${p.purpose} and region_id = ${p.regionId}
            and useful_area > 0 and id <> ${p.id}`)
      : Promise.resolve(null),
    db.select().from(s.reports).where(and(eq(s.reports.propertyId, id), isNull(s.reports.resolvedAt))).orderBy(desc(s.reports.createdAt)),
    db
      .select({ action: s.moderationEvents.action, reason: s.moderationEvents.reason, createdAt: s.moderationEvents.createdAt, admin: s.users.name })
      .from(s.moderationEvents)
      .leftJoin(s.users, eq(s.users.id, s.moderationEvents.adminId))
      .where(eq(s.moderationEvents.propertyId, id))
      .orderBy(desc(s.moderationEvents.createdAt))
      .limit(10),
  ]);

  // Preço por m² comparado à mediana do bairro (mesma finalidade). Só com 3+ anúncios de base.
  const m = medianRes ? rowsOf<{ med: string | number | null; n: number }>(medianRes)[0] : undefined;
  const median = m && m.n >= 3 && m.med != null ? Number(m.med) : null;
  const perM2 = p.usefulArea ? p.price / p.usefulArea : null;
  const priceCheck =
    median && perM2
      ? { median, perM2, diffPct: Math.round(((perM2 - median) / median) * 100), base: m!.n }
      : { median: null, perM2, diffPct: null, base: m?.n ?? 0 };

  const spam = spamSignals(`${p.title}\n${p.description ?? ""}`);
  const checklist = [
    { key: "fotos", label: `Fotos suficientes (${photos.length}, mínimo 3)`, ok: photos.length >= 3, warn: false },
    { key: "qualidade", label: `Qualidade do anúncio ${p.qualityPct}% (mínimo 60%)`, ok: p.qualityPct >= 60, warn: false },
    { key: "spam", label: spam.length ? `Possível contato/spam na descrição: ${spam.join(", ")}` : "Descrição sem spam", ok: spam.length === 0, warn: spam.length > 0 },
    { key: "creci", label: row.b.creciStatus === "validado" ? "CRECI válido" : "CRECI ainda não validado", ok: row.b.creciStatus === "validado", warn: false },
    { key: "regiao", label: (regionsN?.n ?? 0) > 0 ? "Corretor com região atendida" : "Corretor sem região atendida", ok: (regionsN?.n ?? 0) > 0, warn: false },
    {
      key: "preco",
      label:
        priceCheck.diffPct === null
          ? "Preço: sem base suficiente no bairro para comparar"
          : priceCheck.diffPct > 30
            ? `Preço ${priceCheck.diffPct}% acima da mediana do bairro`
            : priceCheck.diffPct < -30
              ? `Preço ${Math.abs(priceCheck.diffPct)}% abaixo da mediana do bairro`
              : "Preço dentro da faixa do bairro",
      ok: priceCheck.diffPct !== null && Math.abs(priceCheck.diffPct) <= 30,
      warn: priceCheck.diffPct === null || Math.abs(priceCheck.diffPct) > 30,
    },
  ];
  const blockers = checklist.filter((c) => (c.key === "creci" || c.key === "regiao") && !c.ok).map((c) => c.label);

  return { property: p, broker: row.b, owner: row.u, photos, priceCheck, checklist, blockers, reports, history };
}

/* ============ Corretores ============ */
export const BROKER_TABS = [
  { key: "pendentes", label: "CRECI pendente", status: "pendente" },
  { key: "validados", label: "Validados", status: "validado" },
  { key: "recusados", label: "Recusados", status: "recusado" },
  { key: "todos", label: "Todos", status: null },
] as const;
export type BrokerTab = (typeof BROKER_TABS)[number]["key"];

export async function getBrokersAdmin(f: { tab: BrokerTab; q?: string; page: number }) {
  const perPage = 15;
  const tab = BROKER_TABS.find((t) => t.key === f.tab) ?? BROKER_TABS[0];
  const conds: SQL[] = [];
  if (tab.status) conds.push(eq(s.brokers.creciStatus, tab.status));
  const q = f.q?.trim();
  if (q) conds.push(or(ilike(s.users.name, `%${q}%`), ilike(s.users.email, `%${q}%`), ilike(s.brokers.displayName, `%${q}%`), ilike(s.brokers.creci, `%${q}%`))!);
  const where = conds.length ? and(...conds) : undefined;

  const [rows, [total], counts] = await Promise.all([
    db
      .select({
        id: s.brokers.id,
        slug: s.brokers.slug,
        displayName: s.brokers.displayName,
        agency: s.brokers.agency,
        creci: s.brokers.creci,
        creciUf: s.brokers.creciUf,
        creciStatus: s.brokers.creciStatus,
        createdAt: s.brokers.createdAt,
        userId: s.users.id,
        name: s.users.name,
        email: s.users.email,
        phone: s.users.phone,
        userStatus: s.users.status,
        listings: sql<number>`(select count(*)::int from ${s.properties} where ${s.properties.brokerId} = ${s.brokers.id} and ${s.properties.status} = 'publicado')`,
        regions: sql<number>`(select count(*)::int from ${s.brokerRegions} where ${s.brokerRegions.brokerId} = ${s.brokers.id})`,
      })
      .from(s.brokers)
      .innerJoin(s.users, eq(s.users.id, s.brokers.userId))
      .where(where)
      .orderBy(asc(s.brokers.createdAt))
      .limit(perPage)
      .offset((f.page - 1) * perPage),
    db.select({ n: count() }).from(s.brokers).innerJoin(s.users, eq(s.users.id, s.brokers.userId)).where(where),
    db.select({ st: s.brokers.creciStatus, n: count() }).from(s.brokers).groupBy(s.brokers.creciStatus),
  ]);
  const by = new Map(counts.map((c) => [c.st as string, c.n]));
  const tabCounts = Object.fromEntries(
    BROKER_TABS.map((t) => [t.key, t.status ? by.get(t.status) ?? 0 : counts.reduce((a, c) => a + c.n, 0)]),
  ) as Record<BrokerTab, number>;
  return { items: rows, total: total?.n ?? 0, totalPages: Math.max(1, Math.ceil((total?.n ?? 0) / perPage)), tabCounts };
}

/* ============ Destaques da semana ============ */
export async function getFeaturedAdmin(q?: string) {
  const featured = await db
    .select({
      id: s.properties.id,
      code: s.properties.code,
      slug: s.properties.slug,
      title: s.properties.title,
      price: s.properties.price,
      neighborhood: s.properties.neighborhood,
      status: s.properties.status,
      position: s.featuredWeekly.position,
      requested: s.properties.featured,
      broker: s.brokers.displayName,
    })
    .from(s.featuredWeekly)
    .innerJoin(s.properties, eq(s.properties.id, s.featuredWeekly.propertyId))
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .orderBy(asc(s.featuredWeekly.position));

  const term = q?.trim();
  const conds: SQL[] = [eq(s.properties.status, "publicado"), sql`${s.properties.id} not in (select property_id from featured_weekly)`];
  if (term) {
    const code = Number(term.replace("#", ""));
    conds.push(Number.isInteger(code) && code > 0 ? eq(s.properties.code, code) : or(ilike(s.properties.title, `%${term}%`), ilike(s.properties.neighborhood, `%${term}%`))!);
  }
  const candidates = await db
    .select({
      id: s.properties.id,
      code: s.properties.code,
      title: s.properties.title,
      price: s.properties.price,
      neighborhood: s.properties.neighborhood,
      requested: s.properties.featured,
      quality: s.properties.qualityPct,
      broker: s.brokers.displayName,
    })
    .from(s.properties)
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(and(...conds))
    // pedidos de destaque primeiro, depois os de melhor qualidade
    .orderBy(desc(s.properties.featured), desc(s.properties.qualityPct), desc(s.properties.publishedAt))
    .limit(12);

  const covers = await attachCovers([...featured, ...candidates]);
  const withCover = <T extends { id: string }>(r: T) => ({ ...r, cover: covers.get(r.id)?.url ?? null });
  return { featured: featured.map(withCover), candidates: candidates.map(withCover) };
}

/* ============ Denúncias ============ */
export async function getReports(showResolved: boolean) {
  return db
    .select({
      id: s.reports.id,
      reason: s.reports.reason,
      reporterEmail: s.reports.reporterEmail,
      createdAt: s.reports.createdAt,
      resolvedAt: s.reports.resolvedAt,
      propertyId: s.properties.id,
      code: s.properties.code,
      title: s.properties.title,
      status: s.properties.status,
    })
    .from(s.reports)
    .innerJoin(s.properties, eq(s.properties.id, s.reports.propertyId))
    .where(showResolved ? undefined : isNull(s.reports.resolvedAt))
    .orderBy(desc(s.reports.createdAt))
    .limit(200);
}

/* ============ Regiões ============ */
export async function getRegionsAdmin() {
  const res = await db.execute(sql`
    select r.id, r.neighborhood, r.city, r.uf, r.lat, r.lng,
      (select count(*)::int from properties p where p.region_id = r.id and p.status = 'publicado') as published,
      (select count(*)::int from broker_regions br where br.region_id = r.id) as brokers
    from regions r order by r.city, r.neighborhood`);
  return rowsOf<{ id: number; neighborhood: string; city: string; uf: string; lat: number | null; lng: number | null; published: number; brokers: number }>(res);
}
