"use server";

import { and, eq, gt, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db, schema as s } from "@/db";

export type ActionState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string[] | undefined> };

const contactSchema = z.object({
  propertyId: z.string().uuid(),
  name: z.string().trim().min(2, "Informe seu nome").max(120),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  phone: z.string().trim().min(10, "Telefone inválido").max(20),
  message: z.string().trim().max(1000).optional(),
});

async function loadProperty(propertyId: string) {
  const [p] = await db
    .select({ id: s.properties.id, brokerId: s.properties.brokerId, title: s.properties.title, brokerUserId: s.brokers.userId })
    .from(s.properties)
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(and(eq(s.properties.id, propertyId), eq(s.properties.status, "publicado")))
    .limit(1);
  return p ?? null;
}

/** Reaproveita o lead do mesmo contato para o mesmo imóvel (evita duplicados). */
async function upsertLead(input: { brokerId: string; propertyId: string; name: string; email: string; phone: string; userId?: string; source: string }) {
  const [existing] = await db
    .select()
    .from(s.leads)
    .where(and(eq(s.leads.brokerId, input.brokerId), eq(s.leads.propertyId, input.propertyId), eq(s.leads.email, input.email)))
    .limit(1);
  if (existing) {
    await db.update(s.leads).set({ lastMessageAt: new Date(), phone: input.phone || existing.phone }).where(eq(s.leads.id, existing.id));
    return { lead: existing, created: false };
  }
  const [lead] = await db.insert(s.leads).values({ ...input, status: "novo" }).returning();
  return { lead: lead!, created: true };
}

/* Tela 03 — "Fale com o corretor" */
export async function contactBrokerAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Revise os campos.", fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const prop = await loadProperty(d.propertyId);
  if (!prop) return { error: "Este imóvel não está mais disponível." };

  // anti-spam simples: 1 mensagem por minuto por e-mail/imóvel
  const [recent] = await db
    .select({ id: s.messages.id })
    .from(s.messages)
    .innerJoin(s.leads, eq(s.leads.id, s.messages.leadId))
    .where(and(eq(s.leads.email, d.email), eq(s.leads.propertyId, d.propertyId), gt(s.messages.createdAt, new Date(Date.now() - 60_000))))
    .limit(1);
  if (recent) return { ok: true };

  const session = await auth();
  const { lead } = await upsertLead({
    brokerId: prop.brokerId,
    propertyId: prop.id,
    name: d.name,
    email: d.email,
    phone: d.phone,
    userId: session?.user.id,
    source: "formulario_anuncio",
  });
  await db.insert(s.messages).values({
    leadId: lead.id,
    fromBroker: false,
    body: d.message || `Olá! Tenho interesse no imóvel "${prop.title}". Aguardo contato.`,
  });
  await db.insert(s.notifications).values({ userId: prop.brokerUserId, title: `Novo contato: ${d.name}`, body: prop.title, href: `/painel/leads?lead=${lead.id}` });
  revalidatePath("/painel", "layout");
  return { ok: true };
}

/* Tela 03 — "Agendar visita" */
const visitSchema = contactSchema.extend({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Escolha o horário"),
});

export async function requestVisitAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = visitSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Revise os campos.", fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  // Horário de Brasília (UTC-3) → instante absoluto
  const startsAt = new Date(`${d.date}T${d.time}:00-03:00`);
  if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now() + 60 * 60_000) {
    return { fieldErrors: { date: ["Escolha um horário com pelo menos 1 hora de antecedência."] } };
  }

  const prop = await loadProperty(d.propertyId);
  if (!prop) return { error: "Este imóvel não está mais disponível." };

  // bloqueios de agenda do corretor
  const blocks = await db
    .select({ startsAt: s.brokerBlocks.startsAt, endsAt: s.brokerBlocks.endsAt })
    .from(s.brokerBlocks)
    .where(eq(s.brokerBlocks.brokerId, prop.brokerId));
  if (blocks.some((b) => startsAt >= b.startsAt && startsAt < b.endsAt)) {
    return { fieldErrors: { time: ["Horário indisponível. Escolha outro."] } };
  }

  // solicitação duplicada
  const [dup] = await db
    .select({ id: s.visits.id })
    .from(s.visits)
    .where(and(eq(s.visits.propertyId, prop.id), eq(s.visits.email, d.email), eq(s.visits.startsAt, startsAt)))
    .limit(1);
  if (dup) return { ok: true };

  const session = await auth();
  const { lead } = await upsertLead({
    brokerId: prop.brokerId,
    propertyId: prop.id,
    name: d.name,
    email: d.email,
    phone: d.phone,
    userId: session?.user.id,
    source: "agendamento_visita",
  });
  await db.insert(s.visits).values({
    brokerId: prop.brokerId,
    propertyId: prop.id,
    leadId: lead.id,
    userId: session?.user.id,
    name: d.name,
    phone: d.phone,
    email: d.email,
    startsAt,
    status: "solicitacao",
    notes: d.message,
  });
  await db.insert(s.notifications).values({ userId: prop.brokerUserId, title: `Pedido de visita: ${d.name}`, body: prop.title, href: "/painel/agenda" });
  revalidatePath("/painel", "layout");
  return { ok: true };
}

/* Favoritar (coração dos cards) */
export async function toggleFavoriteAction(propertyId: string): Promise<{ favorited?: boolean; needLogin?: boolean }> {
  const session = await auth();
  if (!session?.user) return { needLogin: true };
  const userId = session.user.id;
  const where = and(eq(s.favorites.userId, userId), eq(s.favorites.propertyId, propertyId));
  const [exists] = await db.select().from(s.favorites).where(where).limit(1);
  if (exists) {
    await db.delete(s.favorites).where(where);
    revalidatePath("/minha-conta", "layout");
    return { favorited: false };
  }
  await db.insert(s.favorites).values({ userId, propertyId }).onConflictDoNothing();
  revalidatePath("/minha-conta", "layout");
  return { favorited: true };
}

/* Denúncia de anúncio (alimenta a aba "Denúncias" da moderação) */
const REPORT_REASONS = ["Imóvel já vendido ou alugado", "Preço ou dados incorretos", "Fotos que não são do imóvel", "Possível golpe", "Conteúdo impróprio", "Outro"] as const;
const reportSchema = z.object({
  propertyId: z.string().uuid(),
  reason: z.enum(REPORT_REASONS, { message: "Escolha um motivo" }),
  details: z.string().trim().max(500).default(""),
  email: z.preprocess((v) => (v === "" ? undefined : v), z.string().trim().toLowerCase().email("E-mail inválido").optional()),
});

export async function reportPropertyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = reportSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Revise os campos.", fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;
  const prop = await loadProperty(d.propertyId);
  if (!prop) return { error: "Este anúncio não está mais disponível." };

  // Limite simples contra abuso: até 20 denúncias abertas por anúncio; 1 por e-mail
  const open = await db
    .select({ email: s.reports.reporterEmail })
    .from(s.reports)
    .where(and(eq(s.reports.propertyId, prop.id), isNull(s.reports.resolvedAt)));
  if (open.length >= 20 || (d.email && open.some((r) => r.email === d.email))) return { ok: true };

  await db.insert(s.reports).values({
    propertyId: prop.id,
    reporterEmail: d.email ?? null,
    reason: d.details ? `${d.reason}: ${d.details}` : d.reason,
  });
  revalidatePath("/admin", "layout");
  return { ok: true };
}
