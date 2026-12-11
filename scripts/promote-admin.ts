/**
 * Promove uma conta existente a admin (acesso total).
 * Uso: npm run admin:promote -- email@exemplo.com
 * Sem argumento, usa SEED_ADMIN_EMAIL do .env.local.
 */
import { neon } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import * as s from "../src/db/schema";

const email = (process.argv[2] || process.env.SEED_ADMIN_EMAIL || "").trim().toLowerCase();
if (!email) throw new Error("Informe o e-mail: npm run admin:promote -- email@exemplo.com");

const db = drizzle(neon(process.env.DATABASE_URL!), { schema: s });

async function main() {
  const updated = await db
    .update(s.users)
    .set({ role: "admin", status: "ativo", failedLogins: 0, lockedUntil: null })
    .where(eq(s.users.email, email))
    .returning({ id: s.users.id });

  console.log(updated.length ? `${email} agora é admin.` : `Nenhuma conta com ${email}. Crie a conta em /criar-conta e rode de novo.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
