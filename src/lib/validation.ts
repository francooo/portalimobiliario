import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Mínimo de 8 caracteres")
  .regex(/[A-Za-z]/, "Inclua ao menos uma letra")
  .regex(/\d/, "Inclua ao menos um número");

/** Campo numérico opcional vindo de formulário ("" → null). */
export const optInt = (min = 0, max = 1_000_000) =>
  z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(min).max(max).nullable());
export const optMoney = z.preprocess(
  (v) => (v === "" || v == null ? null : Number(v)),
  z.number().min(0).max(1_000_000_000).nullable(),
);
