import type { SavedFilters } from "@/db/schema";
import { PROPERTY_TYPES, typeLabel } from "./catalog";
import { searchHref, type UrlFilters } from "./search-url";
import { formatBRLShort } from "./utils";

export const MAX_SAVED_SEARCHES = 20;

export const FREQUENCIES = [
  { value: "imediata", label: "Alerta imediato", short: "Imediato" },
  { value: "diaria", label: "Resumo diário", short: "Diário" },
  { value: "semanal", label: "Resumo semanal", short: "Semanal" },
  { value: "pausada", label: "Alerta pausado", short: "Pausado" },
] as const;
export type Frequency = (typeof FREQUENCIES)[number]["value"];
export const frequencyLabel = (f: string) => FREQUENCIES.find((x) => x.value === f)?.label ?? f;

/** Filtros da URL → filtros guardados (sem página, ordem e modo de exibição). */
export function toSaved(f: UrlFilters, regionName?: string | null): SavedFilters {
  const out: SavedFilters = {};
  if (f.purpose) out.purpose = f.purpose;
  if (f.types.length) out.types = f.types;
  if (f.region) {
    out.region = f.region;
    if (regionName) out.regionName = regionName;
  }
  if (f.q) out.q = f.q;
  if (f.min) out.min = f.min;
  if (f.max) out.max = f.max;
  if (f.quartos) out.quartos = f.quartos;
  if (f.vagas) out.vagas = f.vagas;
  if (f.area) out.area = f.area;
  if (f.comod.length) out.comod = f.comod;
  if (f.launch) out.launch = true;
  return out;
}

/** Link da busca no portal a partir dos filtros guardados. */
export function savedHref(f: SavedFilters) {
  return searchHref({ ...f, types: f.types ?? [], comod: f.comod ?? [] });
}

/** Nome sugerido: "Apartamentos em Pinheiros", "Imóveis para alugar em Moema". */
export function suggestName(f: SavedFilters) {
  const what = f.types?.length === 1 ? PROPERTY_TYPES.find((t) => t.value === f.types![0])?.pluralLabel ?? "Imóveis" : "Imóveis";
  const purpose = f.purpose === "aluguel" && what === "Imóveis" ? " para alugar" : f.purpose === "venda" && what === "Imóveis" ? " à venda" : "";
  const where = f.regionName ? ` em ${f.regionName.split(",")[0]}` : f.q ? ` — “${f.q}”` : "";
  return `${what}${purpose}${where}`.slice(0, 80);
}

/** Resumo em uma linha: "Comprar · 2+ quartos · R$ 700 mil – R$ 1,2 mi · 2+ vagas". */
export function describeFilters(f: SavedFilters) {
  const parts: string[] = [];
  parts.push(f.purpose === "aluguel" ? "Alugar" : f.purpose === "venda" ? "Comprar" : "Comprar ou alugar");
  if (f.types && f.types.length > 1) parts.push(f.types.map(typeLabel).join(", "));
  if (f.quartos) parts.push(`${f.quartos}+ quartos`);
  if (f.min && f.max) parts.push(`${formatBRLShort(f.min)} – ${formatBRLShort(f.max)}`);
  else if (f.min) parts.push(`a partir de ${formatBRLShort(f.min)}`);
  else if (f.max) parts.push(`até ${formatBRLShort(f.max)}`);
  if (f.vagas) parts.push(`${f.vagas}+ vagas`);
  if (f.area) parts.push(`${f.area}+ m²`);
  if (f.launch) parts.push("Lançamentos");
  if (f.comod?.length) parts.push(`${f.comod.length} comodidade${f.comod.length > 1 ? "s" : ""}`);
  return parts;
}
