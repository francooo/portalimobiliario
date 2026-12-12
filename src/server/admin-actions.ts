"use server";

import { and, asc, eq, inArray, isNull, max } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { emailLayout, escapeHtml, sendEmail, siteUrl } from "@/lib/email";
import { requireAdmin } from "@/lib/session";
import type { BrokerActionState } from "@/server/broker-actions";

const refreshAdmin = () => revalidatePath("/admin", "layout");

/** Notificação no portal + e-mail (se o usuário não desligou e-mails). */
async function notify(userId: string, title: string, body: string, href: string) {
  await db.insert(s.notifications).values({ userId, title, body, href });
  const [u] = await db
    .select({ email: s.users.email, pref: s.notificationPrefs.email })
    .from(s.users)
    .leftJoin(s.notificationPrefs, eq(s.notificationPrefs.userId, s.users.id))
    .where(eq(s.users.id, userId))
    .limit(1);
  if (u && u.pref !== false) {
    await sendEmail({
      to: u.email,
      subject: `${title} — AF Soluções Imobiliárias`,
      html: emailLayout(escapeHtml(title), `<p style="white-space:pre-wrap">${escapeHtml(body)}</p><p><a href="${siteUrl(href)}">Abrir no painel</a></p>`),
    });
  }
}

/* ================= Tela 10 — Moderação ================= */
const modSchema = z.object({
  id: z.string().uuid(),
  op: z.enum(["aprovar", "recusar", "correcao", "suspender"]),
  reason: z.string().trim().max(1000).default(""),
  checklist: z.string().max(2000).default("{}"),
});

const ALLOWED_FROM: Record<string, string[]> = {
  aprovar: ["em_analise", "correcao", "recusado", "suspenso"],
  recusar: ["em_analise"],
  correcao: ["em_analise", "publicado"],
  suspender: ["publicado"],
};
const TO = { aprovar: "publicado", recusar: "recusado", correcao: "correcao", suspender: "suspenso" } as const;

export async function moderateAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const admin = await requireAdmin();
  const d = modSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Ação inválida." };
  const { id, op, reason } = d.data;
  if (op !== "aprovar" && reason.length < 10) {
    return { error: "Explique o motivo (mínimo de 10 caracteres). O corretor recebe esse texto.", fieldErrors: { reason: ["Motivo obrigatório"] } };
  }

  const [row] = await db
    .select({ p: s.properties, b: s.brokers })
    .from(s.properties)
    .innerJoin(s.brokers, eq(s.brokers.id, s.properties.brokerId))
    .where(eq(s.properties.id, id))
    .limit(1);
  if (!row) return { error: "Anúncio não encontrado." };
  if (!ALLOWED_FROM[op]!.includes(row.p.status)) return { error: "O anúncio mudou de status. Recarregue a página." };

  if (op === "aprovar") {
    if (row.b.creciStatus !== "validado") return { error: "Valide o CRECI do corretor antes de aprovar (em Corretores)." };
    const [region] = await db.select({ id: s.brokerRegions.regionId }).from(s.brokerRegions).where(eq(s.brokerRegions.brokerId, row.b.id)).limit(1);
    if (!region) return { error: "O corretor não tem região atendida cadastrada." };
  }

  let checklist: Record<string, boolean> = {};
  try {
    checklist = z.record(z.string(), z.boolean()).parse(JSON.parse(d.data.checklist));
  } catch {
    checklist = {};
  }

  const to = TO[op];
  const now = new Date();
  await db.batch([
    db
      .update(s.properties)
      .set({
        status: to,
        rejectionReason: op === "aprovar" ? null : reason,
        publishedAt: op === "aprovar" ? (row.p.publishedAt ?? now) : row.p.publishedAt,
      })
      .where(eq(s.properties.id, id)),
    db.insert(s.moderationEvents).values({ propertyId: id, adminId: admin.id, action: op, reason: reason || null, checklist }),
    ...(op === "suspender" || op === "aprovar"
      ? [db.update(s.reports).set({ resolvedAt: now }).where(and(eq(s.reports.propertyId, id), isNull(s.reports.resolvedAt)))]
      : []),
  ]);

  const label = `#${row.p.code} ${row.p.title}`;
  const msg = {
    aprovar: ["Anúncio aprovado", `${label} foi aprovado e já está no ar.`],
    recusar: ["Anúncio recusado", `${label} foi recusado.\nMotivo: ${reason}`],
    correcao: ["Correção solicitada", `${label} precisa de ajustes antes de ir ao ar.\nO que corrigir: ${reason}`],
    suspender: ["Anúncio suspenso", `${label} foi suspenso e saiu do ar.\nMotivo: ${reason}`],
  }[op];
  await notify(row.b.userId, msg[0]!, msg[1]!, `/painel/anuncios/${id}`);

  updateTag("properties");
  revalidatePath("/painel", "layout");
  refreshAdmin();
  return { ok: true, message: `${msg[0]}. O corretor foi avisado.` };
}

/** Aprovação rápida direto da tabela (mesmas regras). */
export async function quickApproveAction(form: FormData) {
  const fd = new FormData();
  fd.set("id", String(form.get("id")));
  fd.set("op", "aprovar");
  await moderateAction({}, fd);
}

export async function resolveReportAction(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  await db.update(s.reports).set({ resolvedAt: new Date() }).where(eq(s.reports.id, id));
  refreshAdmin();
}

/* ================= Corretores ================= */
const brokerSchema = z.object({
  brokerId: z.string().uuid(),
  op: z.enum(["validar", "recusar", "bloquear", "desbloquear"]),
  reason: z.string().trim().max(500).default(""),
});

export async function brokerAdminAction(_: BrokerActionState, form: FormData): Promise<BrokerActionState> {
  const admin = await requireAdmin();
  const d = brokerSchema.safeParse(Object.fromEntries(form));
  if (!d.success) return { error: "Ação inválida." };
  const [b] = await db
    .select({ id: s.brokers.id, userId: s.brokers.userId, slug: s.brokers.slug, creci: s.brokers.creci, uf: s.brokers.creciUf })
    .from(s.brokers)
    .where(eq(s.brokers.id, d.data.brokerId))
    .limit(1);
  if (!b) return { error: "Corretor não encontrado." };
  if (b.userId === admin.id && (d.data.op === "bloquear" || d.data.op === "recusar")) return { error: "Você não pode aplicar isso à sua própria conta." };

  switch (d.data.op) {
    case "validar":
      await db.update(s.brokers).set({ creciStatus: "validado", verified: true }).where(eq(s.brokers.id, b.id));
      await notify(b.userId, "CRECI validado", `Seu CRECI ${b.creci}-${b.uf} foi validado. Seus anúncios enviados já podem ser aprovados.`, "/painel");
      break;
    case "recusar":
      if (d.data.reason.length < 10) return { error: "Explique o motivo da recusa (mínimo de 10 caracteres)." };
      await db.update(s.brokers).set({ creciStatus: "recusado", verified: false }).where(eq(s.brokers.id, b.id));
      await notify(b.userId, "CRECI não validado", `Não foi possível validar o CRECI ${b.creci}-${b.uf}.\nMotivo: ${d.data.reason}`, "/painel/vitrine");
      break;
    case "bloquear": {
      // Bloqueia o acesso e tira os anúncios do ar (suspensos, com histórico)
      const live = await db
        .select({ id: s.properties.id })
        .from(s.properties)
        .where(and(eq(s.properties.brokerId, b.id), eq(s.properties.status, "publicado")));
      const reason = d.data.reason || "Conta do corretor bloqueada pela administração.";
      await db.batch([
        db.update(s.users).set({ status: "bloqueado" }).where(eq(s.users.id, b.userId)),
        ...(live.length
          ? [
              db.update(s.properties).set({ status: "suspenso", rejectionReason: reason }).where(inArray(s.properties.id, live.map((l) => l.id))),
              db.insert(s.moderationEvents).values(live.map((l) => ({ propertyId: l.id, adminId: admin.id, action: "suspender" as const, reason }))),
            ]
          : []),
      ]);
      updateTag("properties");
      break;
    }
    case "desbloquear":
      await db.update(s.users).set({ status: "ativo", failedLogins: 0, lockedUntil: null }).where(eq(s.users.id, b.userId));
      break;
  }
  revalidatePath(`/corretores/${b.slug}`);
  refreshAdmin();
  const done = { validar: "CRECI validado.", recusar: "CRECI recusado.", bloquear: "Corretor bloqueado e anúncios suspensos.", desbloquear: "Corretor desbloqueado." };
  return { ok: true, message: done[d.data.op] };
}

/* ================= Destaques da semana ================= */
export async function featuredAction(form: FormData) {
  await requireAdmin();
  const id = z.string().uuid().safeParse(form.get("id"));
  const op = form.get("op");
  if (!id.success) return;

  if (op === "adicionar") {
    const [p] = await db.select({ status: s.properties.status }).from(s.properties).where(eq(s.properties.id, id.data)).limit(1);
    if (p?.status !== "publicado") return;
    const [m] = await db.select({ m: max(s.featuredWeekly.position) }).from(s.featuredWeekly);
    await db.insert(s.featuredWeekly).values({ propertyId: id.data, position: (m?.m ?? -1) + 1 }).onConflictDoNothing();
  } else if (op === "remover") {
    await db.delete(s.featuredWeekly).where(eq(s.featuredWeekly.propertyId, id.data));
  } else if (op === "subir" || op === "descer") {
    const list = await db.select().from(s.featuredWeekly).orderBy(asc(s.featuredWeekly.position));
    const i = list.findIndex((x) => x.propertyId === id.data);
    const j = op === "subir" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j]!, list[i]!];
    const [first, ...rest] = list.map((x, pos) =>
      db.update(s.featuredWeekly).set({ position: pos }).where(eq(s.featuredWeekly.propertyId, x.propertyId)),
    );
    await db.batch([first!, ...rest]);
  }
  updateTag("properties");
  refreshAdmin();
}
