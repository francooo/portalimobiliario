import "server-only";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { emailLayout, escapeHtml, sendEmail, siteUrl } from "@/lib/email";

/**
 * Notificação no portal + e-mail, respeitando as preferências do usuário
 * (sem preferência gravada = ambos ligados).
 */
export async function notify(userId: string, title: string, body: string, href: string, opts: { cta?: string } = {}) {
  const [u] = await db
    .select({ email: s.users.email, prefEmail: s.notificationPrefs.email, prefPortal: s.notificationPrefs.portal })
    .from(s.users)
    .leftJoin(s.notificationPrefs, eq(s.notificationPrefs.userId, s.users.id))
    .where(eq(s.users.id, userId))
    .limit(1);
  if (!u) return { portal: false, email: false };
  const portal = u.prefPortal !== false;
  const email = u.prefEmail !== false;
  if (portal) await db.insert(s.notifications).values({ userId, title, body, href });
  if (email) {
    await sendEmail({
      to: u.email,
      subject: `${title} — AF Soluções Imobiliárias`,
      html: emailLayout(
        escapeHtml(title),
        `<p style="white-space:pre-wrap">${escapeHtml(body)}</p><p><a href="${siteUrl(href)}">${escapeHtml(opts.cta ?? "Abrir no portal")}</a></p>`,
      ),
    });
  }
  return { portal, email };
}
