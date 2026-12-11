import "server-only";
import { eq } from "drizzle-orm";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth, homeForRole, type Role } from "@/auth";
import { db, schema } from "@/db";

/** Usuário da sessão ou null. Lê cookies: use dentro de <Suspense>. */
export async function getSessionUser() {
  await io(); // Auth.js gera valores aleatórios: fica fora do shell estático
  const session = await auth();
  return session?.user ?? null;
}

/** Exige login e (opcionalmente) um dos perfis. Redireciona caso contrário. */
export async function requireUser(roles?: Role[]) {
  const user = await getSessionUser();
  if (!user) redirect("/entrar");
  if (roles && !roles.includes(user.role)) redirect(homeForRole(user.role));
  return user;
}

/** Exige corretor e devolve o registro do corretor. */
export async function requireBroker() {
  const user = await requireUser(["corretor", "admin"]);
  const [broker] = await db.select().from(schema.brokers).where(eq(schema.brokers.userId, user.id)).limit(1);
  if (!broker) redirect(user.role === "admin" ? "/admin" : "/cadastro");
  return { user, broker };
}

export async function requireAdmin() {
  return requireUser(["admin"]);
}
