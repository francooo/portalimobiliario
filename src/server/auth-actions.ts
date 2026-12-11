"use server";

import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { and, count, eq, gt, inArray, isNull } from "drizzle-orm";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { homeForRole, signIn, signOut } from "@/auth";
import { db, schema } from "@/db";
import { emailLayout, sendEmail, siteUrl } from "@/lib/email";
import { slugify } from "@/lib/utils";

export type FormState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

const passwordSchema = z
  .string()
  .min(8, "Mínimo de 8 caracteres")
  .regex(/[A-Za-z]/, "Inclua ao menos uma letra")
  .regex(/\d/, "Inclua ao menos um número");

/** Evita open redirect: só aceita caminhos internos. */
function safeNext(next: FormDataEntryValue | null) {
  const v = typeof next === "string" ? next : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : null;
}

/* ============ Tela 05 — Login ============ */
export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Informe e-mail e senha." };

  const [user] = await db
    .select({ role: schema.users.role, lockedUntil: schema.users.lockedUntil, status: schema.users.status })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (user?.status === "bloqueado") return { error: "Conta bloqueada. Fale com o suporte da AF." };
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return { error: "Muitas tentativas. Por segurança, sua conta foi bloqueada por 15 minutos." };
  }

  const destination = safeNext(form.get("next")) ?? (user ? homeForRole(user.role) : "/");
  try {
    await signIn("credentials", { email, password, redirectTo: destination });
  } catch (e) {
    if (e instanceof AuthError) return { error: "E-mail ou senha incorretos." };
    throw e; // redirect de sucesso
  }
  return {};
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

/* ============ Tela 06 — Recuperação de senha ============ */
const RESET_TTL_MIN = 30;
const RESET_MAX_PER_HOUR = 3;

export async function requestPasswordResetAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  if (!parsed.success) return { fieldErrors: { email: ["Informe um e-mail válido."] } };

  // Mensagem sempre neutra: não revela se o e-mail existe.
  const neutral: FormState = {
    success: "Se este e-mail estiver cadastrado, você receberá um link para criar uma nova senha em instantes.",
  };

  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, parsed.data)).limit(1);
  if (!user) return neutral;

  const [{ value: recent }] = await db
    .select({ value: count() })
    .from(schema.passwordResetTokens)
    .where(
      and(
        eq(schema.passwordResetTokens.userId, user.id),
        gt(schema.passwordResetTokens.createdAt, new Date(Date.now() - 3600_000)),
      ),
    );
  if (recent >= RESET_MAX_PER_HOUR) return neutral; // limite de 3 envios/hora

  const token = randomBytes(32).toString("base64url");
  await db.insert(schema.passwordResetTokens).values({
    userId: user.id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + RESET_TTL_MIN * 60_000),
  });

  const link = siteUrl(`/redefinir-senha/${token}`);
  await sendEmail({
    to: user.email,
    subject: "Criar nova senha — AF Soluções Imobiliárias",
    html: emailLayout(
      "Criar nova senha",
      `<p>Olá, ${user.name.split(" ")[0]}. Recebemos um pedido para redefinir sua senha.</p>
       <p><a href="${link}" style="display:inline-block;background:#F5B301;color:#262626;padding:12px 20px;border-radius:8px;font-weight:600;text-decoration:none">Criar nova senha</a></p>
       <p style="color:#6B6B6B;font-size:13px">O link expira em ${RESET_TTL_MIN} minutos. Se não foi você, ignore este e-mail.</p>`,
    ),
  });
  return neutral;
}

export async function resetPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const token = String(form.get("token") ?? "");
  const password = passwordSchema.safeParse(form.get("password"));
  if (!password.success) return { fieldErrors: { password: password.error.issues.map((i) => i.message) } };
  if (form.get("password") !== form.get("confirm")) return { fieldErrors: { confirm: ["As senhas não conferem."] } };

  const [row] = await db
    .select()
    .from(schema.passwordResetTokens)
    .where(
      and(
        eq(schema.passwordResetTokens.tokenHash, sha256(token)),
        isNull(schema.passwordResetTokens.usedAt),
        gt(schema.passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row) return { error: "Este link expirou ou já foi usado. Solicite um novo link." };

  await db
    .update(schema.users)
    .set({ passwordHash: await bcrypt.hash(password.data, 12), failedLogins: 0, lockedUntil: null })
    .where(eq(schema.users.id, row.userId));
  // invalida este e quaisquer outros links pendentes do usuário
  await db
    .update(schema.passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(schema.passwordResetTokens.userId, row.userId), isNull(schema.passwordResetTokens.usedAt)));

  redirect("/entrar?senha=redefinida");
}

/* ============ Tela 07 — Cadastro do corretor ============ */
const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"] as const;

const brokerSignupSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome completo"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: passwordSchema,
  creci: z.string().trim().regex(/^[\d.\-A-Za-z]{3,15}$/, "CRECI inválido"),
  creciUf: z.enum(UFS, { message: "Selecione a UF" }),
  agency: z.string().trim().max(120).optional(),
  phone: z.string().trim().min(10, "Telefone inválido"),
  regionIds: z.array(z.coerce.number().int().positive()).default([]),
  newRegions: z.array(z.string().trim().min(2).max(80)).default([]),
  terms: z.literal("on", { message: "É preciso aceitar os termos" }),
});

export async function registerBrokerAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = brokerSignupSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    password: form.get("password"),
    creci: form.get("creci"),
    creciUf: form.get("creciUf"),
    agency: form.get("agency") || undefined,
    phone: form.get("phone"),
    regionIds: form.getAll("regionIds"),
    newRegions: form.getAll("newRegions"),
    terms: form.get("terms"),
  });
  if (!parsed.success) return { error: "Revise os campos destacados.", fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;
  if (d.regionIds.length + d.newRegions.length === 0) {
    return { error: "Selecione ao menos uma região atendida.", fieldErrors: { regionIds: ["Selecione ao menos uma região"] } };
  }

  const [exists] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, d.email)).limit(1);
  if (exists) return { error: "Este e-mail já está cadastrado.", fieldErrors: { email: ["E-mail já cadastrado. Entre ou recupere sua senha."] } };

  const [user] = await db
    .insert(schema.users)
    .values({ name: d.name, email: d.email, phone: d.phone, role: "corretor", passwordHash: await bcrypt.hash(d.password, 12) })
    .returning();

  // slug único da vitrine
  const baseSlug = slugify(d.agency || d.name) || "corretor";
  let slug = baseSlug;
  for (let i = 2; ; i++) {
    const [taken] = await db.select({ id: schema.brokers.id }).from(schema.brokers).where(eq(schema.brokers.slug, slug)).limit(1);
    if (!taken) break;
    slug = `${baseSlug}-${i}`;
  }

  const [broker] = await db
    .insert(schema.brokers)
    .values({
      userId: user!.id,
      slug,
      displayName: d.agency || d.name,
      agency: d.agency,
      creci: d.creci,
      creciUf: d.creciUf,
      creciStatus: "pendente",
      whatsapp: d.phone.replace(/\D/g, "").replace(/^(?!55)/, "55"),
    })
    .returning();

  // regiões novas digitadas pelo corretor ("Bairro, Cidade")
  const ids = new Set(d.regionIds);
  for (const raw of d.newRegions) {
    const [neighborhood, city = "São Paulo"] = raw.split(",").map((p) => p.trim());
    const rslug = slugify(`${neighborhood}-${city}-${d.creciUf}`);
    const [r] = await db
      .insert(schema.regions)
      .values({ neighborhood: neighborhood!, city, uf: d.creciUf, slug: rslug })
      .onConflictDoUpdate({ target: schema.regions.slug, set: { slug: rslug } })
      .returning({ id: schema.regions.id });
    ids.add(r!.id);
  }
  const valid = await db.select({ id: schema.regions.id }).from(schema.regions).where(inArray(schema.regions.id, [...ids]));
  if (valid.length) {
    await db.insert(schema.brokerRegions).values(valid.map((r) => ({ brokerId: broker!.id, regionId: r.id })));
  }

  await signIn("credentials", { email: d.email, password: d.password, redirectTo: "/painel?bemvindo=1" });
  return {};
}

/* ============ Cadastro simples do interessado ============ */
const clientSignupSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: passwordSchema,
  terms: z.literal("on", { message: "É preciso aceitar os termos" }),
});

export async function registerClientAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = clientSignupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Revise os campos destacados.", fieldErrors: parsed.error.flatten().fieldErrors };
  const d = parsed.data;
  const [exists] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, d.email)).limit(1);
  if (exists) return { fieldErrors: { email: ["E-mail já cadastrado. Entre ou recupere sua senha."] } };

  await db.insert(schema.users).values({ name: d.name, email: d.email, role: "interessado", passwordHash: await bcrypt.hash(d.password, 12) });
  await db.insert(schema.notificationPrefs).values({ userId: (await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, d.email)))[0]!.id });
  await signIn("credentials", { email: d.email, password: d.password, redirectTo: safeNext(form.get("next")) ?? "/minha-conta" });
  return {};
}
