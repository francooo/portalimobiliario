import "server-only";

/**
 * Envio de e-mail transacional via Resend (API HTTP, sem SDK).
 * Sem RESEND_API_KEY, em desenvolvimento o e-mail é apenas registrado no console.
 */
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "AF Soluções Imobiliárias <nao-responda@afsolucoes.com.br>";

  if (!key) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[email:dev] para=${to} assunto="${subject}"\n${html.replace(/<[^>]+>/g, " ")}`);
      return { ok: true, dev: true };
    }
    console.error("[email] RESEND_API_KEY ausente — e-mail não enviado");
    return { ok: false };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html }),
  });
  if (!res.ok) console.error("[email] falha no envio", res.status);
  return { ok: res.ok };
}

/** Escapa conteúdo digitado por usuários antes de pôr em HTML de e-mail. */
export function escapeHtml(v: string) {
  return v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function siteUrl(path = "") {
  // na Vercel, sem NEXT_PUBLIC_SITE_URL, usa o domínio de produção do projeto
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
  const base = process.env.NEXT_PUBLIC_SITE_URL || vercel || "http://localhost:3000";
  return base.replace(/\/$/, "") + path;
}

export function emailLayout(title: string, body: string) {
  return `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;color:#262626">
  <div style="background:#F5B301;padding:16px 24px;border-radius:12px 12px 0 0;font-weight:700">AF Soluções Imobiliárias</div>
  <div style="border:1px solid #E8DFCC;border-top:0;padding:24px;border-radius:0 0 12px 12px">
    <h1 style="font-size:20px;margin:0 0 12px">${title}</h1>${body}
  </div></div>`;
}
