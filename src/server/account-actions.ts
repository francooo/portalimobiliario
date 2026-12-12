"use server";

import { and, count, eq, gt, inArray, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db, schema as s } from "@/db";
import type { SavedFilters } from "@/db/schema";
import { PROPERTY_TYPES } from "@/lib/catalog";
import { MAX_SAVED_SEARCHES } from "@/lib/saved-search";
import { requireUser } from "@/lib/session";
import { optInt, optMoney } from "@/lib/validation";
import { getConversation, getMyVisit } from "@/server/account";
import type { BrokerActionState } from "@/server/broker-actions";
import { notify } from "@/server/notify";

export type AccountActionState = BrokerActionState & { needLogin?: boolean };

const refreshAccount = () => revalidatePath("/minha-conta", "layout");
const FREQ = z.enum(["imediata", "diaria", "semanal", "pausada"]);
const slug = z.string().trim().regex(/^[a-z0-9-]{1,80}$/);

const filtersSchema: z.ZodType<SavedFilters> = z
  .object({
    purpose: z.enum(["venda", "aluguel"]).optional(),
    types: z.array(z.enum(PROPERTY_TYPES.map((t) => t.value) as [string, ...string[]])).max(10).optional(),
    region: slug.optional(),
    regionName: z.string().trim().max(120).optional(),
    q: z.string().trim().max(80).optional(),
    min: z.number().int().positive().max(1e9).optional(),
    max: z.number().int().positive().max(1e9).optional(),
    quartos: z.number().int().min(1).max(10).optional(),
    vagas: z.number().int().min(1).max(10).optional(),
    area: z.number().int().min(1).max(100000).optional(),
    comod: z.array(slug).max(30).optional(),
    launch: z.boolean().optional(),
  })
  .strict();

/* ================= Tela 11 — Buscas salvas ================= */
const saveSchema = z.object({
  name: z.string().trim().min(3, "Dê um nome com pelo menos 3 letras").max(80),
  frequency: FREQ,
  filters: z.string().max(4000),
});

/** "Salvar busca" na página de resultados. */
export async function saveSearchAction(_: AccountActionState, form: FormData): Promise<AccountActionState> {
  const session = await auth();
  if (!session?.user) return { needLogin: true, error: "Entre na sua conta para salvar a busca." };
  const userId = session.user.id;
  const d = saveSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  let filters: SavedFilters;
  try {
    filters = filtersSchema.parse(JSON.parse(d.data.filters));
  } catch {
    return { error: "Não foi possível ler os filtros desta busca." };
  }
  const [{ n }] = await db.select({ n: count() }).from(s.savedSearches).where(eq(s.savedSearches.userId, userId));
  if (n >= MAX_SAVED_SEARCHES) return { error: `Você já tem ${MAX_SAVED_SEARCHES} buscas salvas. Exclua uma para salvar outra.` };

  await db.insert(s.savedSearches).values({ userId, name: d.data.name, filters, frequency: d.data.frequency });
  refreshAccount();
  return { ok: true, message: "Busca salva. Você recebe os imóveis novos conforme a frequência escolhida." };
}

const editSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(3, "Dê um nome com pelo menos 3 letras").max(80),
  frequency: FREQ,
  purpose: z.enum(["venda", "aluguel", ""]).default(""),
  type: z.string().default(""),
  region: z.union([slug, z.literal("")]).default(""),
  min: optMoney,
  max: optMoney,
  quartos: optInt(1, 10),
  vagas: optInt(1, 10),
});

/** Editar nome, frequência e filtros principais. */
export async function updateSavedSearchAction(_: AccountActionState, form: FormData): Promise<AccountActionState> {
  const user = await requireUser();
  const d = editSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  const v = d.data;
  if (v.min && v.max && v.min > v.max) return { fieldErrors: { max: ["O preço máximo deve ser maior que o mínimo."] } };
  const [current] = await db
    .select()
    .from(s.savedSearches)
    .where(and(eq(s.savedSearches.id, v.id), eq(s.savedSearches.userId, user.id)))
    .limit(1);
  if (!current) return { error: "Busca não encontrada." };

  let regionName: string | undefined;
  if (v.region) {
    const [r] = await db
      .select({ neighborhood: s.regions.neighborhood, city: s.regions.city })
      .from(s.regions)
      .where(or(eq(s.regions.slug, v.region), sql`${s.regions.slug} like ${v.region + "-%"}`))
      .limit(1);
    if (!r) return { fieldErrors: { region: ["Bairro não encontrado."] } };
    regionName = `${r.neighborhood}, ${r.city}`;
  }

  const keep = current.filters; // q, área, comodidades e lançamento continuam como estavam
  const filters: SavedFilters = {
    ...(v.purpose ? { purpose: v.purpose } : {}),
    ...(v.type && PROPERTY_TYPES.some((t) => t.value === v.type) ? { types: [v.type] } : {}),
    ...(v.region ? { region: v.region, regionName } : {}),
    ...(keep.q ? { q: keep.q } : {}),
    ...(v.min ? { min: Math.round(v.min) } : {}),
    ...(v.max ? { max: Math.round(v.max) } : {}),
    ...(v.quartos ? { quartos: v.quartos } : {}),
    ...(v.vagas ? { vagas: v.vagas } : {}),
    ...(keep.area ? { area: keep.area } : {}),
    ...(keep.comod?.length ? { comod: keep.comod } : {}),
    ...(keep.launch ? { launch: true } : {}),
  };
  await db.update(s.savedSearches).set({ name: v.name, frequency: v.frequency, filters }).where(eq(s.savedSearches.id, v.id));
  refreshAccount();
  return { ok: true, message: "Busca atualizada." };
}

/** Menu "⋯": pausar, retomar ou excluir. */
export async function savedSearchQuickAction(form: FormData) {
  const user = await requireUser();
  const id = z.string().uuid().safeParse(form.get("id"));
  const op = z.enum(["pausar", "retomar", "excluir"]).safeParse(form.get("op"));
  if (!id.success || !op.success) return;
  const own = and(eq(s.savedSearches.id, id.data), eq(s.savedSearches.userId, user.id));
  if (op.data === "excluir") await db.delete(s.savedSearches).where(own);
  else if (op.data === "pausar") await db.update(s.savedSearches).set({ frequency: "pausada" }).where(own);
  else {
    const [p] = await db.select({ f: s.notificationPrefs.defaultFrequency }).from(s.notificationPrefs).where(eq(s.notificationPrefs.userId, user.id)).limit(1);
    const f = p?.f && p.f !== "pausada" ? p.f : "imediata";
    // retoma sem disparar o acumulado do período pausado
    await db.update(s.savedSearches).set({ frequency: f, lastAlertAt: new Date() }).where(own);
  }
  refreshAccount();
}

const prefsSchema = z.object({
  email: z.preprocess((v) => v === "on", z.boolean()),
  portal: z.preprocess((v) => v === "on", z.boolean()),
  defaultFrequency: FREQ,
});

export async function savePrefsAction(_: AccountActionState, form: FormData): Promise<AccountActionState> {
  const user = await requireUser();
  const d = prefsSchema.safeParse({
    email: form.get("email"),
    portal: form.get("portal"),
    defaultFrequency: form.get("defaultFrequency"),
  });
  if (!d.success) return { error: "Revise os campos." };
  await db.insert(s.notificationPrefs).values({ userId: user.id, ...d.data }).onConflictDoUpdate({ target: s.notificationPrefs.userId, set: d.data });
  refreshAccount();
  revalidatePath("/painel", "layout");
  return { ok: true, message: "Preferências salvas." };
}

/* ================= Minhas visitas ================= */
export async function visitClientAction(_: AccountActionState, form: FormData): Promise<AccountActionState> {
  const user = await requireUser();
  const id = z.string().uuid().safeParse(form.get("id"));
  const op = z.enum(["confirmar", "cancelar"]).safeParse(form.get("op"));
  if (!id.success || !op.success) return { error: "Ação inválida." };
  const row = await getMyVisit(user, id.data);
  if (!row) return { error: "Visita não encontrada." };
  const v = row.v;
  if (v.startsAt.getTime() < Date.now()) return { error: "Esta visita já passou." };
  const allowed = op.data === "confirmar" ? ["a_confirmar"] : ["solicitacao", "a_confirmar", "confirmada"];
  if (!allowed.includes(v.status)) return { error: "A visita mudou de situação. Recarregue a página." };

  const status = op.data === "confirmar" ? "confirmada" : "cancelada";
  await db.update(s.visits).set({ status, userId: v.userId ?? user.id }).where(eq(s.visits.id, v.id));
  const when = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "full", timeStyle: "short" }).format(v.startsAt);
  await notify(
    row.brokerUserId,
    op.data === "confirmar" ? `Visita confirmada por ${v.name}` : `Visita cancelada por ${v.name}`,
    `#${row.code} ${row.title}\n${when}`,
    "/painel/agenda",
    { cta: "Abrir agenda" },
  );
  refreshAccount();
  revalidatePath("/painel", "layout");
  return { ok: true, message: op.data === "confirmar" ? "Visita confirmada. O corretor foi avisado." : "Visita cancelada. O corretor foi avisado." };
}

/* ================= Mensagens ================= */
export async function replyMessageAction(_: AccountActionState, form: FormData): Promise<AccountActionState> {
  const user = await requireUser();
  const leadId = z.string().uuid().safeParse(form.get("leadId"));
  const body = z.string().trim().min(1, "Escreva uma mensagem").max(2000).safeParse(form.get("body"));
  if (!leadId.success) return { error: "Conversa não encontrada." };
  if (!body.success) return { error: body.error.issues[0]?.message };
  const conv = await getConversation(user, leadId.data);
  if (!conv) return { error: "Conversa não encontrada." };

  // anti-abuso: até 20 mensagens a cada 10 minutos
  const [recent] = await db
    .select({ n: count() })
    .from(s.messages)
    .innerJoin(s.leads, eq(s.leads.id, s.messages.leadId))
    .where(and(eq(s.leads.userId, user.id), eq(s.messages.fromBroker, false), gt(s.messages.createdAt, new Date(Date.now() - 600_000))));
  if ((recent?.n ?? 0) >= 20) return { error: "Muitas mensagens em pouco tempo. Aguarde alguns minutos." };

  const now = new Date();
  await db.batch([
    db.insert(s.messages).values({ leadId: conv.lead.id, fromBroker: false, body: body.data }),
    db
      .update(s.leads)
      .set({
        lastMessageAt: now,
        userId: conv.lead.userId ?? user.id,
        status: conv.lead.status === "ganho" || conv.lead.status === "perdido" ? "aberto" : conv.lead.status,
      })
      .where(eq(s.leads.id, conv.lead.id)),
    db
      .update(s.messages)
      .set({ readAt: now })
      .where(and(eq(s.messages.leadId, conv.lead.id), eq(s.messages.fromBroker, true), sql`${s.messages.readAt} is null`)),
  ]);
  await notify(conv.broker.userId, `Nova mensagem de ${conv.lead.name}`, body.data.slice(0, 280), `/painel/leads?lead=${conv.lead.id}`, { cta: "Responder" });
  refreshAccount();
  revalidatePath("/painel", "layout");
  return { ok: true };
}

/* ================= Meu perfil ================= */
const profileSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome").max(80),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[\d\s()+-]*$/, "Telefone inválido")
    .default(""),
});

export async function saveProfileAction(_: AccountActionState, form: FormData): Promise<AccountActionState> {
  const user = await requireUser();
  const d = profileSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  await db.update(s.users).set({ name: d.data.name, phone: d.data.phone || null }).where(eq(s.users.id, user.id));
  refreshAccount();
  return { ok: true, message: "Dados salvos. O nome no topo é atualizado no próximo login." };
}

/** Marca notificações como lidas (botão na visão geral). */
export async function readNotificationsAction(form: FormData) {
  const user = await requireUser();
  const ids = form.getAll("id").map(Number).filter(Number.isInteger);
  const where = ids.length ? and(eq(s.notifications.userId, user.id), inArray(s.notifications.id, ids)) : eq(s.notifications.userId, user.id);
  await db.update(s.notifications).set({ readAt: new Date() }).where(where);
  refreshAccount();
}
