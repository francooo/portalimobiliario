"use server";

import bcrypt from "bcryptjs";
import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { PROPERTY_TYPES } from "@/lib/catalog";
import { SP_OFFSET } from "@/lib/dates";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/email";
import { MAX_PHOTOS, MIN_QUALITY, computeQuality } from "@/lib/quality";
import { requireBroker, requireUser } from "@/lib/session";
import { formatDateTime, slugify } from "@/lib/utils";
import { optInt, optMoney, passwordSchema } from "@/lib/validation";
import { mediaUrl, ownedMedia } from "@/server/media";

export type BrokerActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  status?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

const refreshPanel = () => revalidatePath("/painel", "layout");

/* ================= Tela 09 — salvar anúncio ================= */
const typeValues = PROPERTY_TYPES.map((t) => t.value) as [string, ...string[]];
const url = z.preprocess((v) => (v === "" ? null : v), z.string().trim().url("Link inválido").max(500).nullable());

const listingSchema = z.object({
  id: z.string().uuid().nullable(),
  purpose: z.enum(["venda", "aluguel"]),
  type: z.enum(typeValues),
  title: z.string().trim().min(5, "Título muito curto").max(120),
  description: z.string().trim().max(5000).default(""),
  usefulArea: optInt(0, 100_000),
  totalArea: optInt(0, 1_000_000),
  bedrooms: optInt(0, 50),
  suites: optInt(0, 50),
  bathrooms: optInt(0, 50),
  parking: optInt(0, 50),
  floor: optInt(-5, 200),
  yearBuilt: optInt(1800, 2100),
  price: optMoney,
  condoFee: optMoney,
  iptu: optMoney,
  acceptsFinancing: z.boolean(),
  acceptsExchange: z.boolean(),
  isLaunch: z.boolean(),
  featured: z.boolean(),
  cep: z.string().trim().max(9).default(""),
  street: z.string().trim().max(160).default(""),
  number: z.string().trim().max(20).default(""),
  regionId: z.coerce.number({ message: "Escolha o bairro" }).int().positive("Escolha o bairro"),
  showExactAddress: z.boolean(),
  videoUrl: url,
  tourUrl: url,
  amenities: z.array(z.string().max(60)).max(60),
  photos: z
    .array(z.object({ mediaId: z.string().uuid().nullable(), url: z.string().max(300), alt: z.string().trim().max(160).nullable() }))
    .max(MAX_PHOTOS, `Máximo de ${MAX_PHOTOS} fotos`),
});
export type ListingPayload = z.input<typeof listingSchema>;

/** Campos que, num anúncio publicado, podem mudar sem nova moderação. */
const CONDITION_FIELDS = ["price", "condoFee", "iptu", "acceptsFinancing", "acceptsExchange", "featured"] as const;

export async function saveListingAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { user, broker } = await requireBroker();
  const intent = form.get("intent") === "submit" ? "submit" : "draft";

  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("payload") ?? "{}"));
  } catch {
    return { error: "Não foi possível ler o formulário." };
  }
  const parsed = listingSchema.safeParse(raw);
  if (!parsed.success) return { error: "Revise os campos destacados.", fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;

  const current = d.id
    ? (await db.select().from(s.properties).where(and(eq(s.properties.id, d.id), eq(s.properties.brokerId, broker.id))).limit(1))[0]
    : undefined;
  if (d.id && !current) return { error: "Anúncio não encontrado." };
  if (current && (current.status === "vendido" || current.status === "suspenso")) {
    return { error: "Este anúncio está encerrado e não pode ser editado." };
  }

  const [region] = await db.select().from(s.regions).where(eq(s.regions.id, d.regionId)).limit(1);
  if (!region) return { error: "Bairro inválido.", fieldErrors: { regionId: ["Escolha o bairro"] } };

  // Fotos: só mídias do próprio corretor, ou fotos que já eram deste anúncio
  const prevPhotos = current ? await db.select().from(s.propertyPhotos).where(eq(s.propertyPhotos.propertyId, current.id)) : [];
  const owned = new Map((await ownedMedia(user.id, d.photos.flatMap((p) => (p.mediaId ? [p.mediaId] : [])))).map((m) => [m.id, m]));
  type SavedPhoto = { url: string; mediaId: string | null; width: number | null; height: number | null; alt: string | null };
  const photos = d.photos.flatMap((p): SavedPhoto[] => {
    if (p.mediaId) {
      const m = owned.get(p.mediaId);
      return m && m.kind === "foto" ? [{ url: mediaUrl(m.id), mediaId: m.id, width: m.width, height: m.height, alt: p.alt }] : [];
    }
    const old = prevPhotos.find((o) => o.url === p.url && !o.mediaId);
    return old ? [{ url: old.url, mediaId: null, width: old.width, height: old.height, alt: p.alt }] : [];
  });

  const amenityRows = d.amenities.length
    ? await db.select({ id: s.amenities.id }).from(s.amenities).where(inArray(s.amenities.slug, d.amenities))
    : [];

  const quality = computeQuality({ ...d, photos, amenityCount: amenityRows.length });

  if (intent === "submit") {
    const errors: string[] = [];
    if (!d.price || d.price <= 0) errors.push("informe o preço");
    if (photos.length < 3) errors.push("envie pelo menos 3 fotos");
    if (quality.pct < MIN_QUALITY) errors.push(`a qualidade precisa chegar a ${MIN_QUALITY}% (está em ${quality.pct}%)`);
    const [hasRegion] = await db.select({ id: s.brokerRegions.regionId }).from(s.brokerRegions).where(eq(s.brokerRegions.brokerId, broker.id)).limit(1);
    if (!hasRegion) errors.push("cadastre ao menos uma região atendida");
    if (errors.length) return { error: `Para enviar: ${errors.join("; ")}.` };
  }

  const values = {
    brokerId: broker.id,
    purpose: d.purpose,
    type: d.type as (typeof PROPERTY_TYPES)[number]["value"],
    title: d.title,
    slug: slugify(`${d.title} ${region.neighborhood}`).slice(0, 90),
    description: d.description || null,
    usefulArea: d.usefulArea,
    totalArea: d.totalArea,
    bedrooms: d.bedrooms ?? 0,
    suites: d.suites ?? 0,
    bathrooms: d.bathrooms ?? 0,
    parking: d.parking ?? 0,
    floor: d.floor,
    yearBuilt: d.yearBuilt,
    price: d.price ?? 0,
    condoFee: d.condoFee,
    iptu: d.iptu,
    acceptsFinancing: d.acceptsFinancing,
    acceptsExchange: d.acceptsExchange,
    isLaunch: d.isLaunch,
    featured: d.featured,
    cep: d.cep || null,
    street: d.street || null,
    number: d.number || null,
    regionId: region.id,
    neighborhood: region.neighborhood,
    city: region.city,
    uf: region.uf,
    // Sem geocodificação: o mapa usa o centro do bairro
    lat: region.lat,
    lng: region.lng,
    showExactAddress: d.showExactAddress,
    videoUrl: d.videoUrl,
    tourUrl: d.tourUrl,
    qualityPct: quality.pct,
  };

  // Transição de status
  let status = current?.status ?? "rascunho";
  let submittedAt = current?.submittedAt ?? null;
  let message = "Rascunho salvo.";
  if (intent === "submit") {
    if (current?.status === "publicado") {
      const contentChanged = (Object.keys(values) as (keyof typeof values)[]).some(
        (k) =>
          !(CONDITION_FIELDS as readonly string[]).includes(k) &&
          k !== "qualityPct" &&
          k !== "brokerId" &&
          String(values[k] ?? "") !== String(current[k as keyof typeof current] ?? ""),
      );
      const photosChanged = photos.map((p) => p.url).join("|") !== [...prevPhotos].sort((a, b) => a.position - b.position).map((p) => p.url).join("|");
      if (contentChanged || photosChanged) {
        status = "em_analise";
        submittedAt = new Date();
        message = "Alterações enviadas para análise. O anúncio volta ao ar após a aprovação.";
      } else {
        message = "Preço e condições atualizados no anúncio publicado.";
      }
    } else {
      status = "em_analise";
      submittedAt = new Date();
      message = "Anúncio enviado para análise. Você será avisado quando for aprovado.";
    }
  } else if (current?.status === "publicado") {
    return { error: "Anúncios publicados não voltam a rascunho. Use “Enviar alterações”." };
  }

  const id = current?.id ?? crypto.randomUUID();
  const removedMedia = prevPhotos
    .filter((p) => p.mediaId && !photos.some((n) => n.mediaId === p.mediaId))
    .map((p) => p.mediaId!);

  const rowValues = { ...values, status, submittedAt, rejectionReason: status === "em_analise" ? null : current?.rejectionReason ?? null };
  await db.batch([
    current
      ? db.update(s.properties).set(rowValues).where(eq(s.properties.id, id))
      : db.insert(s.properties).values({ id, ...rowValues }),
    db.delete(s.propertyPhotos).where(eq(s.propertyPhotos.propertyId, id)),
    db.delete(s.propertyAmenities).where(eq(s.propertyAmenities.propertyId, id)),
    ...(photos.length
      ? [db.insert(s.propertyPhotos).values(photos.map((p, i) => ({ propertyId: id, position: i, url: p.url, mediaId: p.mediaId, width: p.width, height: p.height, alt: p.alt || `${d.title} — foto ${i + 1}` })))]
      : []),
    ...(amenityRows.length ? [db.insert(s.propertyAmenities).values(amenityRows.map((a) => ({ propertyId: id, amenityId: a.id })))] : []),
    ...(removedMedia.length ? [db.delete(s.media).where(and(eq(s.media.ownerId, user.id), inArray(s.media.id, removedMedia)))] : []),
  ]);

  if (current?.status === "publicado") updateTag("properties");
  refreshPanel();

  if (!current) redirect(`/painel/anuncios/${id}?salvo=${intent === "submit" ? "enviado" : "rascunho"}`);
  return { ok: true, message, status };
}

/* ================= Ações na lista de anúncios ================= */
export async function listingAction(form: FormData) {
  const { user, broker } = await requireBroker();
  const id = z.string().uuid().safeParse(form.get("id"));
  const op = form.get("op");
  if (!id.success) return;
  const [p] = await db
    .select({ id: s.properties.id, status: s.properties.status })
    .from(s.properties)
    .where(and(eq(s.properties.id, id.data), eq(s.properties.brokerId, broker.id)))
    .limit(1);
  if (!p) return;

  if (op === "vendido" && p.status === "publicado") {
    await db.update(s.properties).set({ status: "vendido" }).where(eq(s.properties.id, p.id));
    updateTag("properties");
  } else if (op === "excluir" && p.status === "rascunho") {
    const photos = await db.select({ mediaId: s.propertyPhotos.mediaId }).from(s.propertyPhotos).where(eq(s.propertyPhotos.propertyId, p.id));
    const mediaIds = photos.flatMap((x) => (x.mediaId ? [x.mediaId] : []));
    await db.batch([
      db.delete(s.properties).where(eq(s.properties.id, p.id)),
      ...(mediaIds.length ? [db.delete(s.media).where(and(eq(s.media.ownerId, user.id), inArray(s.media.id, mediaIds)))] : []),
    ]);
  }
  refreshPanel();
}

/* ================= Tela 13 — Leads e mensagens ================= */
async function ownLead(brokerId: string, leadId: unknown) {
  const id = z.string().uuid().safeParse(leadId);
  if (!id.success) return null;
  const [lead] = await db.select().from(s.leads).where(and(eq(s.leads.id, id.data), eq(s.leads.brokerId, brokerId))).limit(1);
  return lead ?? null;
}

export async function sendMessageAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const lead = await ownLead(broker.id, form.get("leadId"));
  if (!lead) return { error: "Conversa não encontrada." };
  const body = z.string().trim().min(1, "Escreva uma mensagem").max(2000).safeParse(form.get("body"));
  if (!body.success) return { error: body.error.issues[0]?.message };

  const now = new Date();
  await db.batch([
    db.insert(s.messages).values({ leadId: lead.id, fromBroker: true, body: body.data }),
    db
      .update(s.leads)
      .set({
        lastMessageAt: now,
        firstResponseAt: lead.firstResponseAt ?? now,
        status: lead.status === "novo" || lead.status === "aberto" ? "em_atendimento" : lead.status,
      })
      .where(eq(s.leads.id, lead.id)),
    db
      .update(s.messages)
      .set({ readAt: now })
      .where(and(eq(s.messages.leadId, lead.id), eq(s.messages.fromBroker, false))),
  ]);

  if (lead.userId) {
    await db.insert(s.notifications).values({ userId: lead.userId, title: `Resposta de ${broker.displayName}`, body: body.data.slice(0, 140), href: "/minha-conta/mensagens" });
  }
  await sendEmail({
    to: lead.email,
    subject: `${broker.displayName} respondeu sua mensagem`,
    html: emailLayout(
      `Resposta de ${escapeHtml(broker.displayName)}`,
      `<p style="white-space:pre-wrap">${escapeHtml(body.data)}</p>
       <p style="color:#6B6B6B;font-size:13px">Você recebeu este e-mail porque entrou em contato por um anúncio na AF Soluções Imobiliárias.</p>`,
    ),
  });
  refreshPanel();
  return { ok: true };
}

const leadUpdateSchema = z.object({
  status: z.enum(["novo", "aberto", "em_atendimento", "ganho", "perdido"]),
  nextAction: z.string().trim().max(200).default(""),
});

export async function updateLeadAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const lead = await ownLead(broker.id, form.get("leadId"));
  if (!lead) return { error: "Lead não encontrado." };
  const d = leadUpdateSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Status inválido." };
  await db.update(s.leads).set({ status: d.data.status, nextAction: d.data.nextAction || null }).where(eq(s.leads.id, lead.id));
  refreshPanel();
  return { ok: true, message: "Lead atualizado." };
}

const newLeadSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome").max(120),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  phone: z.string().trim().max(20).default(""),
  propertyId: z.preprocess((v) => (v === "" ? null : v), z.string().uuid().nullable()),
  nextAction: z.string().trim().max(200).default(""),
});

export async function createLeadAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const d = newLeadSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  if (d.data.propertyId) {
    const [p] = await db.select({ id: s.properties.id }).from(s.properties).where(and(eq(s.properties.id, d.data.propertyId), eq(s.properties.brokerId, broker.id))).limit(1);
    if (!p) return { error: "Imóvel inválido." };
  }
  const [lead] = await db
    .insert(s.leads)
    .values({ brokerId: broker.id, name: d.data.name, email: d.data.email, phone: d.data.phone || null, propertyId: d.data.propertyId, nextAction: d.data.nextAction || null, source: "manual", status: "aberto" })
    .returning({ id: s.leads.id });
  refreshPanel();
  redirect(`/painel/leads?lead=${lead!.id}`);
}

/* ================= Tela 12 — Agenda ================= */
const slotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido"),
  durationMin: z.coerce.number().int().min(15).max(240).default(30),
});

async function blockedAt(brokerId: string, startsAt: Date) {
  const [b] = await db
    .select({ id: s.brokerBlocks.id })
    .from(s.brokerBlocks)
    .where(and(eq(s.brokerBlocks.brokerId, brokerId), lt(s.brokerBlocks.startsAt, new Date(startsAt.getTime() + 1)), gt(s.brokerBlocks.endsAt, startsAt)))
    .limit(1);
  return Boolean(b);
}

/** "Agendar visita" a partir de um lead: fica "a confirmar" até o cliente aceitar. */
export async function scheduleVisitAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const lead = await ownLead(broker.id, form.get("leadId"));
  if (!lead) return { error: "Lead não encontrado." };
  if (!lead.propertyId) return { error: "Este contato não está ligado a um imóvel." };
  const d = slotSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise data e horário.", fieldErrors: d.error.flatten().fieldErrors };
  const startsAt = new Date(`${d.data.date}T${d.data.time}:00${SP_OFFSET}`);
  if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now()) return { error: "Escolha um horário futuro." };
  if (await blockedAt(broker.id, startsAt)) return { error: "Esse horário está bloqueado na sua agenda." };

  const when = formatDateTime(startsAt);
  await db.batch([
    db.insert(s.visits).values({
      brokerId: broker.id,
      propertyId: lead.propertyId,
      leadId: lead.id,
      userId: lead.userId,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      startsAt,
      durationMin: d.data.durationMin,
      status: "a_confirmar",
    }),
    db.insert(s.messages).values({ leadId: lead.id, fromBroker: true, body: `Visita proposta para ${when}. Pode confirmar?` }),
    db
      .update(s.leads)
      .set({ lastMessageAt: new Date(), firstResponseAt: lead.firstResponseAt ?? new Date(), status: lead.status === "novo" ? "em_atendimento" : lead.status })
      .where(eq(s.leads.id, lead.id)),
  ]);
  if (lead.userId) {
    await db.insert(s.notifications).values({ userId: lead.userId, title: "Visita proposta", body: `${broker.displayName} propôs uma visita em ${when}.`, href: "/minha-conta/visitas" });
  }
  refreshPanel();
  return { ok: true, message: `Visita proposta para ${when}.` };
}

const VISIT_OPS = {
  confirmar: { from: ["solicitacao", "a_confirmar"], to: "confirmada" },
  cancelar: { from: ["solicitacao", "a_confirmar", "confirmada"], to: "cancelada" },
  realizada: { from: ["confirmada"], to: "realizada" },
} as const;

export async function visitAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const id = z.string().uuid().safeParse(form.get("visitId"));
  const op = VISIT_OPS[String(form.get("op")) as keyof typeof VISIT_OPS];
  if (!id.success || !op) return { error: "Ação inválida." };
  const [v] = await db
    .select({ visit: s.visits, title: s.properties.title })
    .from(s.visits)
    .innerJoin(s.properties, eq(s.properties.id, s.visits.propertyId))
    .where(and(eq(s.visits.id, id.data), eq(s.visits.brokerId, broker.id)))
    .limit(1);
  if (!v) return { error: "Visita não encontrada." };
  if (!(op.from as readonly string[]).includes(v.visit.status)) return { error: "Essa visita não pode mudar para esse status." };
  if (op.to === "realizada" && v.visit.startsAt.getTime() > Date.now()) return { error: "A visita ainda não aconteceu." };

  await db.update(s.visits).set({ status: op.to }).where(eq(s.visits.id, v.visit.id));

  if (op.to === "confirmada" || op.to === "cancelada") {
    const when = formatDateTime(v.visit.startsAt);
    const title = op.to === "confirmada" ? "Visita confirmada" : "Visita cancelada";
    const text = `${title}: ${v.title} em ${when}.`;
    if (v.visit.userId) await db.insert(s.notifications).values({ userId: v.visit.userId, title, body: text, href: "/minha-conta/visitas" });
    if (v.visit.email) {
      await sendEmail({
        to: v.visit.email,
        subject: `${title} — ${v.title}`,
        html: emailLayout(title, `<p>${escapeHtml(text)}</p><p>Corretor: ${escapeHtml(broker.displayName)}</p>`),
      });
    }
  }
  refreshPanel();
  return { ok: true, message: op.to === "confirmada" ? "Visita confirmada. O cliente foi avisado." : op.to === "cancelada" ? "Visita cancelada. O cliente foi avisado." : "Visita marcada como realizada." };
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function saveAvailabilityAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const rows: { brokerId: string; weekday: number; startTime: string; endTime: string }[] = [];
  for (let wd = 0; wd < 7; wd++) {
    if (form.get(`on_${wd}`) !== "on") continue;
    const start = String(form.get(`start_${wd}`) ?? "");
    const end = String(form.get(`end_${wd}`) ?? "");
    if (!TIME.test(start) || !TIME.test(end) || start >= end) return { error: "Revise os horários: o fim precisa ser depois do início." };
    rows.push({ brokerId: broker.id, weekday: wd, startTime: start, endTime: end });
  }
  await db.batch([
    db.delete(s.brokerAvailability).where(eq(s.brokerAvailability.brokerId, broker.id)),
    ...(rows.length ? [db.insert(s.brokerAvailability).values(rows)] : []),
  ]);
  refreshPanel();
  return { ok: true, message: "Disponibilidade salva." };
}

const blockSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  start: z.string().regex(TIME, "Horário inválido"),
  end: z.string().regex(TIME, "Horário inválido"),
  reason: z.string().trim().max(120).default(""),
});

export async function addBlockAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const d = blockSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise data e horários.", fieldErrors: d.error.flatten().fieldErrors };
  const startsAt = new Date(`${d.data.date}T${d.data.start}:00${SP_OFFSET}`);
  const endsAt = new Date(`${d.data.date}T${d.data.end}:00${SP_OFFSET}`);
  if (!(endsAt > startsAt)) return { error: "O fim precisa ser depois do início." };
  if (endsAt.getTime() < Date.now()) return { error: "Escolha um horário futuro." };

  const conflicts = await db
    .select({ id: s.visits.id })
    .from(s.visits)
    .where(and(eq(s.visits.brokerId, broker.id), eq(s.visits.status, "confirmada"), lt(s.visits.startsAt, endsAt), gt(s.visits.startsAt, new Date(startsAt.getTime() - 1))));
  if (conflicts.length) return { error: `Há ${conflicts.length} visita(s) confirmada(s) nesse intervalo. Cancele ou remarque antes de bloquear.` };

  await db.insert(s.brokerBlocks).values({ brokerId: broker.id, startsAt, endsAt, reason: d.data.reason || null });
  refreshPanel();
  return { ok: true, message: "Horário bloqueado." };
}

export async function removeBlockAction(form: FormData) {
  const { broker } = await requireBroker();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  await db.delete(s.brokerBlocks).where(and(eq(s.brokerBlocks.id, id), eq(s.brokerBlocks.brokerId, broker.id)));
  refreshPanel();
}

/* ================= Regiões atendidas ================= */
export async function saveRegionsAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const ids = new Set(
    form
      .getAll("regionIds")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0),
  );
  const created = form
    .getAll("newRegions")
    .map((v) => String(v).trim())
    .filter((v) => v.length >= 2 && v.length <= 80);
  if (ids.size + created.length === 0) return { error: "Mantenha ao menos uma região: ela é exigida para publicar anúncios." };

  for (const raw of created) {
    const [neighborhood, city = "São Paulo"] = raw.split(",").map((p) => p.trim());
    if (!neighborhood) continue;
    const rslug = slugify(`${neighborhood}-${city}-${broker.creciUf}`);
    const [r] = await db
      .insert(s.regions)
      .values({ neighborhood, city, uf: broker.creciUf, slug: rslug })
      .onConflictDoUpdate({ target: s.regions.slug, set: { slug: rslug } })
      .returning({ id: s.regions.id });
    ids.add(r!.id);
  }
  const valid = await db.select({ id: s.regions.id }).from(s.regions).where(inArray(s.regions.id, [...ids]));
  if (!valid.length) return { error: "Selecione regiões válidas." };

  await db.batch([
    db.delete(s.brokerRegions).where(eq(s.brokerRegions.brokerId, broker.id)),
    db.insert(s.brokerRegions).values(valid.map((r) => ({ brokerId: broker.id, regionId: r.id }))),
  ]);
  if (created.length) updateTag("regions");
  revalidatePath(`/corretores/${broker.slug}`);
  refreshPanel();
  return { ok: true, message: "Regiões atualizadas." };
}

/* ================= Vitrine (perfil público) ================= */
const vitrineSchema = z.object({
  displayName: z.string().trim().min(2, "Informe o nome da vitrine").max(80),
  agency: z.string().trim().max(120).default(""),
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || (v.length >= 10 && v.length <= 13), "WhatsApp inválido"),
  bio: z.string().trim().max(1200).default(""),
  yearsInMarket: optInt(0, 80),
  logoMediaId: z.preprocess((v) => (v === "" || v == null ? null : v), z.string().uuid().nullable()),
  removeLogo: z.preprocess((v) => v === "on", z.boolean()),
});

export async function saveVitrineAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { user, broker } = await requireBroker();
  const d = vitrineSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };

  let logoUrl = d.data.removeLogo ? null : broker.logoUrl;
  if (d.data.logoMediaId) {
    const [m] = await ownedMedia(user.id, [d.data.logoMediaId]);
    if (!m || m.kind !== "logo") return { error: "Logo inválido. Envie novamente." };
    logoUrl = mediaUrl(m.id);
  }
  await db
    .update(s.brokers)
    .set({
      displayName: d.data.displayName,
      agency: d.data.agency || null,
      whatsapp: d.data.whatsapp || null,
      bio: d.data.bio || null,
      yearsInMarket: d.data.yearsInMarket,
      logoUrl,
    })
    .where(eq(s.brokers.id, broker.id));
  updateTag("properties"); // nome/logo aparecem nos cards públicos
  revalidatePath(`/corretores/${broker.slug}`);
  refreshPanel();
  return { ok: true, message: "Vitrine atualizada." };
}

/* ================= Configurações da conta ================= */
const accountSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(120),
  phone: z.string().trim().max(20).default(""),
  emailAlerts: z.preprocess((v) => v === "on", z.boolean()),
});

export async function saveAccountAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const user = await requireUser();
  const d = accountSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  await db.batch([
    db.update(s.users).set({ name: d.data.name, phone: d.data.phone || null }).where(eq(s.users.id, user.id)),
    db
      .insert(s.notificationPrefs)
      .values({ userId: user.id, email: d.data.emailAlerts })
      .onConflictDoUpdate({ target: s.notificationPrefs.userId, set: { email: d.data.emailAlerts } }),
  ]);
  refreshPanel();
  return { ok: true, message: "Dados salvos. O nome no topo é atualizado no próximo login." };
}

export async function changePasswordAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = passwordSchema.safeParse(form.get("password"));
  if (!next.success) return { fieldErrors: { password: next.error.issues.map((i) => i.message) } };
  if (form.get("password") !== form.get("confirm")) return { fieldErrors: { confirm: ["As senhas não conferem."] } };

  const [row] = await db.select({ hash: s.users.passwordHash }).from(s.users).where(eq(s.users.id, user.id)).limit(1);
  if (!row?.hash || !(await bcrypt.compare(current, row.hash))) return { fieldErrors: { current: ["Senha atual incorreta."] } };
  if (await bcrypt.compare(next.data, row.hash)) return { fieldErrors: { password: ["Use uma senha diferente da atual."] } };

  await db.update(s.users).set({ passwordHash: await bcrypt.hash(next.data, 12) }).where(eq(s.users.id, user.id));
  return { ok: true, message: "Senha alterada." };
}

