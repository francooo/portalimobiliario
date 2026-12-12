import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { RENTAL_DOC_RETENTION_DAYS } from "@/lib/rental";
import { formatBRL } from "@/lib/utils";
import { notify } from "@/server/notify";
import { countMatching, findMatching, savedToQuery } from "@/server/properties";

type Search = typeof s.savedSearches.$inferSelect;

const HOUR = 3600_000;
/** Intervalo mínimo entre resumos (a cron roda 1x por dia). */
const MIN_GAP: Record<string, number> = { imediata: 0, diaria: 20 * HOUR, semanal: 6.5 * 24 * HOUR };

const watermark = (q: Search) => q.lastAlertAt ?? q.createdAt;

async function sendAlert(q: Search, now: Date, onlyIds?: string[]) {
  const filters = { ...savedToQuery(q.filters), publishedAfter: watermark(q), ids: onlyIds };
  const total = await countMatching(filters);
  if (!total) return 0;
  const items = await findMatching(filters, 5);
  const lines = items.map((p) => `• ${p.title} — ${p.neighborhood} — ${formatBRL(p.price)}${p.purpose === "aluguel" ? "/mês" : ""}`);
  if (total > items.length) lines.push(`… e mais ${total - items.length}.`);
  const title = total === 1 ? `1 imóvel novo em “${q.name}”` : `${total} imóveis novos em “${q.name}”`;
  await notify(q.userId, title, lines.join("\n"), `/minha-conta/buscas-salvas/${q.id}/ver`, { cta: "Ver imóveis" });
  await db.update(s.savedSearches).set({ lastAlertAt: now, updatedAt: q.updatedAt }).where(eq(s.savedSearches.id, q.id));
  return total;
}

const activeSearches = (frequency?: "imediata") =>
  db
    .select({ q: s.savedSearches })
    .from(s.savedSearches)
    .innerJoin(s.users, eq(s.users.id, s.savedSearches.userId))
    .where(
      and(
        eq(s.users.status, "ativo"),
        frequency ? eq(s.savedSearches.frequency, frequency) : ne(s.savedSearches.frequency, "pausada"),
      ),
    );

/** Alerta imediato: chamado (via after()) quando um anúncio é aprovado. */
export async function alertsForProperty(propertyId: string) {
  const now = new Date();
  let sent = 0;
  for (const { q } of await activeSearches("imediata")) {
    if (await sendAlert(q, now, [propertyId])) sent++;
  }
  return sent;
}

/** Resumos diário/semanal e rede de segurança dos imediatos (cron diária). */
export async function runScheduledAlerts(now = new Date()) {
  let sent = 0;
  for (const { q } of await activeSearches()) {
    if (now.getTime() - watermark(q).getTime() < MIN_GAP[q.frequency]!) continue;
    if (await sendAlert(q, now)) sent++;
  }
  return sent;
}

/** Fotos e documentos enviados que nunca foram ligados a um anúncio/candidatura. */
export async function purgeOrphanMedia(now = new Date()) {
  const cutoff = new Date(now.getTime() - 24 * HOUR);
  const res = await db.execute(sql`
    delete from ${s.media} m
    where m.created_at < ${cutoff}
      and (
        (m.kind = 'foto' and not exists (select 1 from ${s.propertyPhotos} pp where pp.media_id = m.id))
        or (m.kind = 'documento' and not exists (select 1 from ${s.rentalDocuments} rd where rd.media_id = m.id))
      )
    returning m.id`);
  return res.rows.length;
}

/**
 * LGPD: apaga os arquivos das candidaturas decididas/canceladas há mais de
 * RENTAL_DOC_RETENTION_DAYS dias e dos rascunhos abandonados pelo mesmo prazo.
 */
export async function purgeRentalDocuments(now = new Date()) {
  const cutoff = new Date(now.getTime() - RENTAL_DOC_RETENTION_DAYS * 24 * HOUR);
  const apps = await db.execute<{ id: string }>(sql`
    select a.id from ${s.rentalApplications} a
    where a.documents_purged_at is null
      and ((a.decided_at is not null and a.decided_at < ${cutoff})
        or (a.status = 'rascunho' and a.updated_at < ${cutoff}))`);
  let files = 0;
  for (const { id } of apps.rows) {
    const del = await db.execute(sql`
      delete from ${s.media} m using ${s.rentalDocuments} rd
      where rd.media_id = m.id and rd.application_id = ${id}
      returning m.id`);
    files += del.rows.length;
    await db.batch([
      db.delete(s.rentalDocuments).where(eq(s.rentalDocuments.applicationId, id)),
      db.update(s.rentalApplications).set({ documentsPurgedAt: now }).where(eq(s.rentalApplications.id, id)),
    ]);
  }
  return { applications: apps.rows.length, files };
}
