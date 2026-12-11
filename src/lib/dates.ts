import { TIMEZONE } from "@/lib/utils";

/**
 * Datas no fuso de Brasília. O Brasil não tem horário de verão desde 2019,
 * então o deslocamento fixo de -03:00 é exato.
 */
export const SP_OFFSET = "-03:00";

/** "2026-12-11" do dia em São Paulo. */
export function spDayKey(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Início do dia (00:00 em São Paulo) como Date. */
export function spDayStart(key: string) {
  return new Date(`${key}T00:00:00${SP_OFFSET}`);
}

export function addDays(key: string, n: number) {
  const d = spDayStart(key);
  d.setUTCDate(d.getUTCDate() + n);
  return spDayKey(d);
}

/** Segunda-feira da semana do dia informado. */
export function weekStart(key: string) {
  const dow = spDayStart(key).getUTCDay(); // 00:00 em SP = 03:00 UTC, mesmo dia da semana
  const diff = dow === 0 ? -6 : 1 - dow;
  return addDays(key, diff);
}

export function isDayKey(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(spDayStart(v).getTime());
}

/** "09:30" em São Paulo. */
export function spTime(d: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit" }).format(d);
}

export function fmtDay(key: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TIMEZONE, ...opts }).format(spDayStart(key));
}

/** "há 2 h", "há 3 dias" */
export function timeAgo(d: Date, now: number) {
  const min = Math.max(0, Math.round((now - d.getTime()) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const days = Math.round(h / 24);
  return days === 1 ? "ontem" : `há ${days} dias`;
}
