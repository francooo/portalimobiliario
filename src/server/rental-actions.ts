"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { db, schema as s } from "@/db";
import { propertyHref } from "@/lib/catalog";
import { isValidCpf, RENTAL_DOCUMENTS } from "@/lib/rental";
import { requireBroker, requireUser } from "@/lib/session";
import { formatBRL } from "@/lib/utils";
import { getBrokerApplication, getMyApplication } from "@/server/account";
import type { BrokerActionState } from "@/server/broker-actions";
import { notify } from "@/server/notify";

const refresh = () => {
  revalidatePath("/minha-conta", "layout");
  revalidatePath("/painel", "layout");
};

/** Botão "Quero alugar" no detalhe do imóvel: cria (ou retoma) a candidatura. */
export async function startApplicationAction(form: FormData) {
  const propertyId = z.string().uuid().safeParse(form.get("propertyId"));
  if (!propertyId.success) return;
  const [p] = await db
    .select({ id: s.properties.id, slug: s.properties.slug, code: s.properties.code, purpose: s.properties.purpose, status: s.properties.status, brokerUserId: s.brokers.userId })
    .from(s.properties)
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(eq(s.properties.id, propertyId.data))
    .limit(1);
  if (!p || p.purpose !== "aluguel" || p.status !== "publicado") return;

  const session = await auth();
  if (!session?.user) redirect(`/entrar?next=${encodeURIComponent(propertyHref(p))}`);
  const user = session.user;
  if (user.id === p.brokerUserId) redirect("/painel/candidaturas");

  const [open] = await db
    .select({ id: s.rentalApplications.id })
    .from(s.rentalApplications)
    .where(and(eq(s.rentalApplications.propertyId, p.id), eq(s.rentalApplications.userId, user.id), inArray(s.rentalApplications.status, ["rascunho", "em_analise", "aprovada"])))
    .limit(1);
  if (open) redirect(`/minha-conta/locacao/${open.id}`);

  const [u] = await db.select({ name: s.users.name, phone: s.users.phone }).from(s.users).where(eq(s.users.id, user.id)).limit(1);
  const [app] = await db
    .insert(s.rentalApplications)
    .values({ propertyId: p.id, userId: user.id, fullName: u?.name, phone: u?.phone })
    .returning({ id: s.rentalApplications.id });
  await db.insert(s.rentalDocuments).values(RENTAL_DOCUMENTS.map((d) => ({ applicationId: app!.id, kind: d.kind })));
  redirect(`/minha-conta/locacao/${app!.id}`);
}

async function ownDraft(userId: string, id: unknown) {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return null;
  return getMyApplication(userId, parsed.data);
}

/* ---------- Etapa 1: dados pessoais ---------- */
const personalSchema = z.object({
  fullName: z.string().trim().min(5, "Informe o nome completo").max(120),
  cpf: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine(isValidCpf, "CPF inválido"),
  phone: z.string().trim().min(10, "Informe um telefone com DDD").max(20).regex(/^[\d\s()+-]+$/, "Telefone inválido"),
  occupation: z.string().trim().min(2, "Informe sua ocupação").max(80),
  income: z.preprocess((v) => (v === "" ? undefined : Number(v)), z.number({ message: "Informe a renda mensal" }).positive("Informe a renda mensal").max(10_000_000)),
});

export async function savePersonalAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const user = await requireUser();
  const app = await ownDraft(user.id, form.get("id"));
  if (!app) return { error: "Candidatura não encontrada." };
  if (app.app.status !== "rascunho") return { error: "A candidatura já foi enviada e não pode ser alterada." };
  const d = personalSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  await db
    .update(s.rentalApplications)
    .set({ ...d.data, step: Math.max(app.app.step, 2) })
    .where(eq(s.rentalApplications.id, app.app.id));
  refresh();
  redirect(`/minha-conta/locacao/${app.app.id}?etapa=2`);
}

/* ---------- Etapa 3: proposta ---------- */
const proposalSchema = z.object({
  proposedRent: z.preprocess((v) => (v === "" ? null : Number(v)), z.number().positive("Informe o valor proposto").max(10_000_000).nullable()),
  moveInDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")]).default(""),
  message: z.string().trim().max(1000).default(""),
  intent: z.enum(["rascunho", "enviar"]),
});

export async function saveProposalAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const user = await requireUser();
  const app = await ownDraft(user.id, form.get("id"));
  if (!app) return { error: "Candidatura não encontrada." };
  if (app.app.status !== "rascunho") return { error: "A candidatura já foi enviada." };
  const d = proposalSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  const v = d.data;
  const values = { proposedRent: v.proposedRent, moveInDate: v.moveInDate || null, message: v.message || null };

  if (v.intent === "rascunho") {
    await db.update(s.rentalApplications).set(values).where(eq(s.rentalApplications.id, app.app.id));
    refresh();
    return { ok: true, message: "Rascunho salvo. Você pode voltar quando quiser." };
  }

  // envio: tudo completo
  const errors: Record<string, string[]> = {};
  if (!app.app.cpf || !app.app.fullName || !app.app.income) errors.dados = ["Complete a etapa 1 (dados pessoais)."];
  const missing = RENTAL_DOCUMENTS.filter((doc) => !app.docs.some((x) => x.kind === doc.kind && x.hasFile));
  if (missing.length) errors.documentos = [`Envie: ${missing.map((m) => m.label.toLowerCase()).join(", ")}.`];
  if (!v.proposedRent) errors.proposedRent = ["Informe o valor mensal proposto."];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  if (!v.moveInDate) errors.moveInDate = ["Informe a data pretendida para a mudança."];
  else if (v.moveInDate < today) errors.moveInDate = ["A data de mudança precisa ser hoje ou depois."];
  if (app.property.status !== "publicado") errors.imovel = ["Este imóvel não está mais disponível."];
  if (Object.keys(errors).length) {
    await db.update(s.rentalApplications).set(values).where(eq(s.rentalApplications.id, app.app.id));
    return { error: "Falta pouco para enviar.", fieldErrors: errors };
  }

  const now = new Date();
  await db
    .update(s.rentalApplications)
    .set({ ...values, step: 3, status: "em_analise", submittedAt: now })
    .where(and(eq(s.rentalApplications.id, app.app.id), eq(s.rentalApplications.status, "rascunho")));
  await notify(
    app.broker.userId,
    "Nova candidatura de locação",
    `${app.app.fullName} enviou proposta de ${formatBRL(v.proposedRent!)}/mês para #${app.property.code} ${app.property.title}.`,
    `/painel/candidaturas/${app.app.id}`,
    { cta: "Analisar candidatura" },
  );
  refresh();
  redirect(`/minha-conta/locacao/${app.app.id}?enviada=1`);
}

/** Candidato desiste (rascunho ou em análise). Inicia o prazo de retenção. */
export async function cancelApplicationAction(form: FormData) {
  const user = await requireUser();
  const app = await ownDraft(user.id, form.get("id"));
  if (!app || !["rascunho", "em_analise"].includes(app.app.status)) return;
  await db
    .update(s.rentalApplications)
    .set({ status: "cancelada", decidedAt: new Date() })
    .where(eq(s.rentalApplications.id, app.app.id));
  if (app.app.status === "em_analise") {
    await notify(app.broker.userId, "Candidatura cancelada", `${app.app.fullName} desistiu da candidatura para #${app.property.code} ${app.property.title}.`, `/painel/candidaturas/${app.app.id}`);
  }
  refresh();
}

/* ================= Lado do corretor ================= */
const decideSchema = z.object({
  id: z.string().uuid(),
  op: z.enum(["aprovar", "recusar"]),
  reason: z.string().trim().max(1000).default(""),
});

export async function decideApplicationAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const d = decideSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Ação inválida." };
  if (d.data.op === "recusar" && d.data.reason.length < 10) {
    return { error: "Explique o motivo (mínimo de 10 caracteres). O candidato recebe esse texto.", fieldErrors: { reason: ["Motivo obrigatório"] } };
  }
  const app = await getBrokerApplication(broker.id, d.data.id);
  if (!app) return { error: "Candidatura não encontrada." };
  if (app.app.status !== "em_analise") return { error: "A candidatura mudou de situação. Recarregue a página." };

  const approve = d.data.op === "aprovar";
  await db
    .update(s.rentalApplications)
    .set({ status: approve ? "aprovada" : "recusada", decisionReason: d.data.reason || null, decidedAt: new Date() })
    .where(eq(s.rentalApplications.id, app.app.id));
  await notify(
    app.app.userId,
    approve ? "Sua candidatura foi aprovada" : "Sua candidatura não foi aprovada",
    approve
      ? `${broker.displayName} aprovou sua proposta para ${app.property.title}. O próximo passo é combinar o contrato.${d.data.reason ? `\n${d.data.reason}` : ""}`
      : `${broker.displayName} não aprovou sua proposta para ${app.property.title}.\nMotivo: ${d.data.reason}`,
    `/minha-conta/locacao/${app.app.id}`,
    { cta: "Ver candidatura" },
  );
  refresh();
  return { ok: true, message: approve ? "Candidatura aprovada. O candidato foi avisado." : "Candidatura recusada. O candidato foi avisado." };
}

/** Pede outro arquivo para um documento específico. */
export async function requestDocumentAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const { broker } = await requireBroker();
  const appId = z.string().uuid().safeParse(form.get("applicationId"));
  const docId = z.coerce.number().int().safeParse(form.get("docId"));
  const note = z.string().trim().min(10, "Explique o que está errado (mínimo de 10 caracteres)").max(300).safeParse(form.get("note"));
  if (!appId.success || !docId.success) return { error: "Ação inválida." };
  if (!note.success) return { fieldErrors: { note: note.error.issues.map((i) => i.message) } };
  const app = await getBrokerApplication(broker.id, appId.data);
  if (!app || app.app.status !== "em_analise") return { error: "Candidatura não está em análise." };
  const doc = app.docs.find((x) => x.id === docId.data);
  if (!doc) return { error: "Documento não encontrado." };
  if (doc.status === "recusado") return { error: "Você já pediu outro arquivo deste documento. Aguarde o reenvio." };

  await db
    .update(s.rentalDocuments)
    .set({ status: "recusado", note: note.data })
    .where(and(eq(s.rentalDocuments.id, doc.id), ne(s.rentalDocuments.status, "recusado")));
  const label = RENTAL_DOCUMENTS.find((x) => x.kind === doc.kind)?.label ?? doc.kind;
  await notify(app.app.userId, "Envie outro documento", `${label}: ${note.data}`, `/minha-conta/locacao/${app.app.id}?etapa=2`, { cta: "Enviar arquivo" });
  refresh();
  return { ok: true, message: "Pedido enviado ao candidato." };
}
