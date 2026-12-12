/**
 * Regras da candidatura de locação (tela 14).
 * Lista de documentos e prazo de retenção são padrões provisórios: ajuste aqui.
 */
export const RENTAL_DOCUMENTS = [
  { kind: "identidade", label: "Documento com foto", hint: "RG, CNH ou passaporte", icon: "ID" },
  { kind: "renda", label: "Comprovante de renda", hint: "Holerite, extrato ou declaração de IR", icon: "R$" },
  { kind: "endereco", label: "Comprovante de endereço", hint: "Conta de consumo dos últimos 3 meses", icon: "⌂" },
] as const;
export type RentalDocKind = (typeof RENTAL_DOCUMENTS)[number]["kind"];
export const isRentalDocKind = (v: unknown): v is RentalDocKind => RENTAL_DOCUMENTS.some((d) => d.kind === v);

/** Dias após a decisão (ou após o abandono do rascunho) para apagar os arquivos. */
export const RENTAL_DOC_RETENTION_DAYS = 90;

export const DOC_MIMES = ["application/pdf", "image/jpeg", "image/png"] as const;
export const MAX_DOC_BYTES = 4 * 1024 * 1024;

export const RENTAL_STEPS = ["Dados pessoais", "Documentos", "Proposta"];

/** Valida CPF pelos dígitos verificadores. Recebe com ou sem máscara. */
export function isValidCpf(value: string) {
  const d = value.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digit = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return digit(9) === Number(d[9]) && digit(10) === Number(d[10]);
}

export const formatCpf = (d: string) => d.replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
/** Exibição parcial para listas: ***.456.789-** */
export const maskCpf = (d: string) => {
  const c = formatCpf(d);
  return c.length === 14 ? `***.${c.slice(4, 11)}-**` : "—";
};
