/**
 * Tela 15 — cálculo do planejador de custos de compra.
 * As taxas vêm da tabela cost_rules (por município) e são SEMPRE estimativas.
 */
export type CostRule = {
  id: number;
  city: string;
  uf: string;
  itbiPct: number;
  registryPct: number;
  deedPct: number;
  certificatesFee: number;
  bankFee: number;
  source: string | null;
  validatedAt: string | null;
};

export type CostInput = {
  value: number;
  mode: "avista" | "financiado";
  firstHome: boolean;
  includeCosts: boolean;
};

/**
 * Lei 6.015/73, art. 290: primeira aquisição residencial financiada pelo SFH
 * tem redução de 50% nos emolumentos de registro. Aplicado só como estimativa.
 */
export const FIRST_HOME_REGISTRY_DISCOUNT = 0.5;

export type CostLine = { key: string; label: string; amount: number; note?: string };

/** Arredonda para centenas: são estimativas, não cotação. */
const r100 = (v: number) => Math.round(v / 100) * 100;

export function computeCosts(rule: CostRule, input: CostInput) {
  const v = Math.max(0, input.value);
  const financed = input.mode === "financiado";
  const firstHomeDiscount = financed && input.firstHome;
  const lines: CostLine[] = [
    { key: "itbi", label: `ITBI · estimativa para ${rule.city}`, amount: r100((v * rule.itbiPct) / 100), note: `${fmtPct(rule.itbiPct)} do valor de compra` },
    financed
      ? { key: "escritura", label: "Escritura pública", amount: 0, note: "No financiamento, o contrato do banco substitui a escritura" }
      : { key: "escritura", label: "Escritura pública", amount: r100((v * rule.deedPct) / 100), note: `cerca de ${fmtPct(rule.deedPct)} do valor` },
    {
      key: "registro",
      label: "Registro do imóvel",
      amount: r100(((v * rule.registryPct) / 100) * (firstHomeDiscount ? 1 - FIRST_HOME_REGISTRY_DISCOUNT : 1)),
      note: firstHomeDiscount ? "com 50% de redução para primeiro imóvel financiado (SFH)" : `cerca de ${fmtPct(rule.registryPct)} do valor`,
    },
    { key: "certidoes", label: "Avaliação e certidões", amount: r100(rule.certificatesFee), note: "certidões, despachante e taxas avulsas" },
  ];
  if (financed) lines.push({ key: "banco", label: "Avaliação do banco e tarifas", amount: r100(rule.bankFee), note: "cobradas pelo banco na contratação" });

  const extra = input.includeCosts ? lines.reduce((s, l) => s + l.amount, 0) : 0;
  return { lines, extra, total: v + extra, validated: Boolean(rule.validatedAt) };
}

export const fmtPct = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
