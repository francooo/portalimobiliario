import { PROPERTY_TYPES } from "./catalog";

/** Tela 16 — dados do imóvel do proprietário (lidos da URL, etapa 1). */
export type OwnerInput = {
  type: string;
  purpose: "venda" | "aluguel";
  region: string; // slug completo da região
  area: number;
  bedrooms: number;
  parking: number;
  condition: string;
  condoFee: number | null;
};

export const CONDITIONS = [
  { value: "novo", label: "Novo ou reformado" },
  { value: "bom", label: "Bom estado" },
  { value: "regular", label: "Precisa de reparos" },
] as const;

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const int = (v: string | undefined, min: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

/** Valida os parâmetros; devolve null se faltar algo essencial. */
export function parseOwnerInput(sp: SP): OwnerInput | null {
  const type = one(sp.tipo);
  const purpose = one(sp.finalidade);
  const region = one(sp.bairro);
  const area = int(one(sp.area), 10, 100_000);
  if (!type || !PROPERTY_TYPES.some((t) => t.value === type)) return null;
  if (purpose !== "venda" && purpose !== "aluguel") return null;
  if (!region || !/^[a-z0-9-]{1,120}$/.test(region) || !area) return null;
  const condition = one(sp.estado);
  return {
    type,
    purpose,
    region,
    area,
    bedrooms: int(one(sp.quartos), 0, 20) ?? 0,
    parking: int(one(sp.vagas), 0, 20) ?? 0,
    condition: CONDITIONS.some((c) => c.value === condition) ? condition! : "bom",
    condoFee: int(one(sp.cond), 0, 1_000_000),
  };
}

export function ownerQuery(i: OwnerInput) {
  const q = new URLSearchParams({
    tipo: i.type,
    finalidade: i.purpose,
    bairro: i.region,
    area: String(i.area),
    quartos: String(i.bedrooms),
    vagas: String(i.parking),
    estado: i.condition,
  });
  if (i.condoFee) q.set("cond", String(i.condoFee));
  return q.toString();
}
