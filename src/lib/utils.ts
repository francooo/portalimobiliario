import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

/** R$ 890.000 */
export function formatBRL(value: number | null | undefined) {
  if (value == null) return "—";
  return brl.format(value);
}

/** R$ 300 mil / R$ 1,2 mi — usado em filtros e faixas */
export function formatBRLShort(value: number) {
  if (value >= 1_000_000) {
    const mi = value / 1_000_000;
    return `R$ ${mi.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  }
  if (value >= 1_000) return `R$ ${Math.round(value / 1_000)} mil`;
  return brl.format(value);
}

export function formatNumber(value: number) {
  return value.toLocaleString("pt-BR");
}

export const TIMEZONE = "America/Sao_Paulo";

export function formatDateTime(d: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: TIMEZONE,
  }).format(new Date(d));
}

export function formatDate(d: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: TIMEZONE }).format(
    new Date(d),
  );
}

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
