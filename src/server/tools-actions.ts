"use server";

import { and, count, desc, eq, gt, ne } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import { db, schema as s } from "@/db";
import { typeLabel } from "@/lib/catalog";
import { CONDITIONS, parseOwnerInput } from "@/lib/owner-estimate";
import { requireAdmin } from "@/lib/session";
import { formatBRL } from "@/lib/utils";
import type { BrokerActionState } from "@/server/broker-actions";
import { notify } from "@/server/notify";
import { getOwnerEstimate } from "@/server/tools";

/* ================= Tela 16 — "Quero conversar com um corretor" ================= */
const contactSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido").max(120),
  phone: z.string().trim().min(10, "Informe um telefone com DDD").max(20).regex(/^[\d\s()+-]+$/, "Telefone inválido"),
  cep: z.union([z.literal(""), z.string().trim().regex(/^\d{5}-?\d{3}$/, "CEP inválido")]).default(""),
  consent: z.literal("on", { message: "Autorize o contato para continuar" }),
  query: z.string().max(500),
});

export async function requestOwnerContactAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const d = contactSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  const v = d.data;
  // recalcula no servidor: não confia em valores vindos do navegador
  const input = parseOwnerInput(Object.fromEntries(new URLSearchParams(v.query)));
  if (!input) return { error: "Preencha os dados do imóvel antes de pedir contato." };
  const est = await getOwnerEstimate(input);
  if (!est) return { error: "Bairro não encontrado." };

  // anti-abuso: até 3 pedidos por e-mail em 24 h
  const [recent] = await db
    .select({ n: count() })
    .from(s.ownerEstimates)
    .where(and(eq(s.ownerEstimates.email, v.email), gt(s.ownerEstimates.createdAt, new Date(Date.now() - 86400_000))));
  if ((recent?.n ?? 0) >= 3) return { ok: true, message: "Recebemos seus pedidos. Um corretor vai falar com você em breve." };

  // corretor com CRECI validado que atende o bairro (melhor avaliado e mais rápido)
  const [broker] = await db
    .select({ id: s.brokers.id, userId: s.brokers.userId, name: s.brokers.displayName })
    .from(s.brokerRegions)
    .innerJoin(s.brokers, eq(s.brokers.id, s.brokerRegions.brokerId))
    .innerJoin(s.users, eq(s.users.id, s.brokers.userId))
    .where(and(eq(s.brokerRegions.regionId, est.region.id), eq(s.brokers.creciStatus, "validado"), eq(s.users.status, "ativo")))
    .orderBy(desc(s.brokers.ratingAvg), s.brokers.responseTimeMin)
    .limit(1);

  const session = await auth();
  await db.insert(s.ownerEstimates).values({
    name: v.name,
    email: v.email,
    phone: v.phone,
    input: { ...input, cep: v.cep || null, scope: est.scope },
    rangeMin: est.range?.min ?? null,
    rangeMax: est.range?.max ?? null,
    sampleSize: est.sampleSize,
    wantsContact: true,
  });

  const cond = CONDITIONS.find((c) => c.value === input.condition)?.label ?? input.condition;
  const summary = [
    `Proprietário quer ${input.purpose === "venda" ? "vender" : "alugar"}: ${typeLabel(input.type)} em ${est.region.name}${v.cep ? ` (CEP ${v.cep})` : ""}.`,
    `${input.area} m² · ${input.bedrooms} quartos · ${input.parking} vagas · ${cond}${input.condoFee ? ` · condomínio ${formatBRL(input.condoFee)}` : ""}.`,
    est.range
      ? `Faixa inicial mostrada: ${formatBRL(est.range.min)} – ${formatBRL(est.range.max)} (${est.sampleSize} anúncios, ${est.scope}).`
      : "Sem referências suficientes na região: faixa não exibida.",
  ].join("\n");

  if (broker) {
    const [lead] = await db
      .insert(s.leads)
      .values({ brokerId: broker.id, name: v.name, email: v.email, phone: v.phone, userId: session?.user.id, source: "estimativa_proprietario", status: "novo" })
      .returning({ id: s.leads.id });
    await db.insert(s.messages).values({ leadId: lead!.id, fromBroker: false, body: summary });
    await notify(broker.userId, `Proprietário em ${est.region.neighborhood}: ${v.name}`, summary, `/painel/leads?lead=${lead!.id}`, { cta: "Responder" });
    revalidatePath("/painel", "layout");
  } else {
    // nenhum corretor na região: avisa os administradores para encaminhar
    const admins = await db.select({ id: s.users.id }).from(s.users).where(and(eq(s.users.role, "admin"), ne(s.users.status, "bloqueado")));
    for (const a of admins) await notify(a.id, `Proprietário sem corretor na região: ${est.region.neighborhood}`, `${summary}\nContato: ${v.name}`, "/admin/corretores");
  }
  return {
    ok: true,
    message: broker
      ? `Pedido enviado. ${broker.name} atende ${est.region.neighborhood} e vai entrar em contato.`
      : "Pedido enviado. Nossa equipe vai indicar um corretor da região e entrar em contato.",
  };
}

/* ================= Admin — tabela de custos (tela 15) ================= */
const pct = (max: number) => z.coerce.number().min(0).max(max);
const ruleSchema = z.object({
  id: z.union([z.literal(""), z.coerce.number().int().positive()]).default(""),
  city: z.string().trim().min(2, "Informe o município").max(80),
  uf: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "UF inválida"),
  itbiPct: pct(10),
  registryPct: pct(10),
  deedPct: pct(10),
  certificatesFee: z.coerce.number().min(0).max(1_000_000),
  bankFee: z.coerce.number().min(0).max(1_000_000),
  source: z.string().trim().min(5, "Informe a fonte dos valores").max(300),
  validated: z.preprocess((v) => v === "on", z.boolean()),
});

export async function saveCostRuleAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  await requireAdmin();
  const d = ruleSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Revise os campos.", fieldErrors: d.error.flatten().fieldErrors };
  const { id, validated, ...v } = d.data;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

  if (id) {
    const [cur] = await db.select({ validatedAt: s.costRules.validatedAt }).from(s.costRules).where(eq(s.costRules.id, id)).limit(1);
    if (!cur) return { error: "Regra não encontrada." };
    // revalida a data só quando alguém marca agora; desmarcar volta a "não validado"
    await db.update(s.costRules).set({ ...v, validatedAt: validated ? (cur.validatedAt ?? today) : null }).where(eq(s.costRules.id, id));
  } else {
    const [dup] = await db.select({ id: s.costRules.id }).from(s.costRules).where(and(eq(s.costRules.city, v.city), eq(s.costRules.uf, v.uf))).limit(1);
    if (dup) return { error: `${v.city}/${v.uf} já tem regra. Edite a existente.` };
    await db.insert(s.costRules).values({ ...v, validatedAt: validated ? today : null });
  }
  updateTag("cost-rules");
  revalidatePath("/admin/configuracoes");
  return { ok: true, message: `Regra de ${v.city}/${v.uf} salva.` };
}
