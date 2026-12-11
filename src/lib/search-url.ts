import { PROPERTY_TYPES, SORTS, typeFromPlural, typePlural, type Purpose, type Sort } from "./catalog";

/** Filtros da busca representados na URL (compartilháveis). */
export type UrlFilters = {
  purpose?: Purpose;
  types: string[];
  region?: string; // slug do bairro
  q?: string;
  min?: number;
  max?: number;
  quartos?: number;
  vagas?: number;
  area?: number;
  comod: string[];
  launch?: boolean;
  ordem: Sort;
  page: number;
  view: "grade" | "lista" | "mapa";
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : v.split(","));
const num = (v: string | string[] | undefined) => {
  const n = Number(one(v));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

export function parseSearch(purpose: Purpose | undefined, segs: string[] = [], sp: SP = {}): UrlFilters {
  let types: string[] = [];
  let region: string | undefined;
  const [a, b] = segs;
  if (a) {
    const t = typeFromPlural(a);
    if (t) {
      types = [t];
      region = b;
    } else region = a;
  }
  const qTypes = many(sp.tipo).filter((t) => PROPERTY_TYPES.some((x) => x.value === t));
  if (qTypes.length) types = qTypes;
  const ordem = (one(sp.ordem) as Sort) ?? "relevantes";
  const view = one(sp.ver);
  return {
    purpose,
    types,
    region,
    q: one(sp.q)?.slice(0, 80) || undefined,
    min: num(sp.min),
    max: num(sp.max),
    quartos: num(sp.quartos),
    vagas: num(sp.vagas),
    area: num(sp.area),
    comod: many(sp.comod).filter((c) => /^[a-z0-9-]+$/.test(c)),
    launch: one(sp.lancamento) === "1" || undefined,
    ordem: SORTS.some((s) => s.value === ordem) ? ordem : "relevantes",
    page: num(sp.p) ?? 1,
    view: view === "lista" || view === "mapa" ? view : "grade",
  };
}

/** Monta a URL canônica: /comprar/apartamentos/pinheiros?quartos=2… */
export function searchHref(f: Partial<UrlFilters>, basePath?: string) {
  const base = basePath ?? (f.purpose === "aluguel" ? "/alugar" : f.purpose === "venda" ? "/comprar" : "/busca");
  let path = base;
  const qs = new URLSearchParams();
  const types = f.types ?? [];
  const pathBased = base === "/comprar" || base === "/alugar";
  if (pathBased && types.length === 1) {
    path += `/${typePlural(types[0]!)}`;
    if (f.region) path += `/${f.region}`;
  } else {
    if (types.length) qs.set("tipo", types.join(","));
    if (f.region) {
      if (pathBased) path += `/${f.region}`;
      else qs.set("q", f.region);
    }
  }
  if (f.q) qs.set("q", f.q);
  if (f.min) qs.set("min", String(f.min));
  if (f.max) qs.set("max", String(f.max));
  if (f.quartos) qs.set("quartos", String(f.quartos));
  if (f.vagas) qs.set("vagas", String(f.vagas));
  if (f.area) qs.set("area", String(f.area));
  if (f.comod?.length) qs.set("comod", f.comod.join(","));
  if (f.launch && base !== "/lancamentos") qs.set("lancamento", "1");
  if (f.ordem && f.ordem !== "relevantes") qs.set("ordem", f.ordem);
  if (f.view && f.view !== "grade") qs.set("ver", f.view);
  if (f.page && f.page > 1) qs.set("p", String(f.page));
  return path + (qs.size ? `?${qs}` : "");
}
