import { timingSafeEqual } from "node:crypto";
import { purgeOrphanMedia, purgeRentalDocuments, runScheduledAlerts } from "@/server/alerts";

/**
 * Cron diária (vercel.json): resumos de buscas salvas, limpeza de arquivos
 * órfãos e exclusão de documentos de locação vencidos.
 * A Vercel envia "Authorization: Bearer $CRON_SECRET".
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET não configurado" }, { status: 503 });
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return Response.json({ error: "Não autorizado" }, { status: 401 });

  const now = new Date();
  const alerts = await runScheduledAlerts(now);
  const orphans = await purgeOrphanMedia(now);
  const rental = await purgeRentalDocuments(now);
  return Response.json({ ok: true, alerts, orphans, rental });
}
