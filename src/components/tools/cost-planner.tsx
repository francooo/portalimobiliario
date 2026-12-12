"use client";

import Link from "next/link";
import { Check, Link2 } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { computeCosts, type CostRule } from "@/lib/costs";
import { cn, formatBRL, formatBRLShort } from "@/lib/utils";

export type PlannerInitial = { value: number; ruleId: number; mode: "avista" | "financiado"; firstHome: boolean; includeCosts: boolean };

const digits = (s: string) => Number(s.replace(/\D/g, "").slice(0, 12)) || 0;
const fmtDate = (d: string) => new Date(`${d}T12:00:00-03:00`).toLocaleDateString("pt-BR");

/** Tela 15 — simulação instantânea; o estado fica na URL para compartilhar. */
export function CostPlanner({ rules, initial }: { rules: CostRule[]; initial: PlannerInitial }) {
  const [value, setValue] = useState(initial.value);
  const [ruleId, setRuleId] = useState(initial.ruleId);
  const [mode, setMode] = useState(initial.mode);
  const [firstHome, setFirstHome] = useState(initial.firstHome);
  const [includeCosts, setIncludeCosts] = useState(initial.includeCosts);
  const [copied, setCopied] = useState(false);
  const ids = { value: useId(), city: useId(), mode: useId(), first: useId(), toggle: useId() };

  const rule = rules.find((r) => r.id === ruleId) ?? rules[0]!;
  const result = useMemo(() => computeCosts(rule, { value, mode, firstHome, includeCosts }), [rule, value, mode, firstHome, includeCosts]);

  // URL compartilhável, sem criar entradas no histórico
  useEffect(() => {
    const q = new URLSearchParams({ valor: String(value), cidade: String(rule.id), tipo: mode, primeiro: firstHome ? "1" : "0" });
    if (!includeCosts) q.set("custos", "0");
    window.history.replaceState(null, "", `${window.location.pathname}?${q}`);
  }, [value, rule.id, mode, firstHome, includeCosts]);

  const similar = `/comprar?min=${Math.round((value * 0.9) / 1000) * 1000}&max=${Math.round((value * 1.1) / 1000) * 1000}`;
  const bars = [
    { label: "Imóvel", amount: value, className: "bg-amber/50" },
    { label: "Custos", amount: result.extra, className: "bg-amber" },
    { label: "Total", amount: result.total, className: "bg-hairline" },
  ];
  const maxBar = Math.max(1, ...bars.map((b) => b.amount));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,0.9fr)]">
      <div className="space-y-6">
        <section className="card p-6" aria-labelledby="dados-imovel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="dados-imovel" className="text-lg font-bold">Dados do imóvel</h2>
            <span className="text-sm text-muted">Ajuste os campos para simular</span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={ids.value} className="mb-1.5 block text-sm font-semibold">Valor de compra</label>
              <input
                id={ids.value}
                inputMode="numeric"
                value={value ? formatBRL(value) : ""}
                onChange={(e) => setValue(digits(e.target.value))}
                placeholder="R$ 0"
                className="h-11 w-full rounded-[var(--radius-btn)] border border-hairline bg-white px-3.5 text-sm focus:border-amber focus:ring-2 focus:ring-amber/30 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={ids.city} className="mb-1.5 block text-sm font-semibold">Município</label>
              <Select id={ids.city} value={rule.id} onChange={(e) => setRuleId(Number(e.target.value))}>
                {rules.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.city}, {r.uf}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor={ids.mode} className="mb-1.5 block text-sm font-semibold">Tipo de compra</label>
              <Select id={ids.mode} value={mode} onChange={(e) => setMode(e.target.value as "avista" | "financiado")}>
                <option value="avista">À vista</option>
                <option value="financiado">Financiado</option>
              </Select>
            </div>
            <div>
              <label htmlFor={ids.first} className="mb-1.5 block text-sm font-semibold">Primeiro imóvel?</label>
              <Select id={ids.first} value={firstHome ? "1" : "0"} onChange={(e) => setFirstHome(e.target.value === "1")}>
                <option value="0">Não</option>
                <option value="1">Sim</option>
              </Select>
            </div>
          </div>
          <label htmlFor={ids.toggle} className="mt-5 flex cursor-pointer items-center justify-between gap-4 border-t border-line pt-4">
            <span>
              <span className="block text-sm font-semibold">Incluir custos estimados</span>
              <span className="block text-xs text-muted">Taxas variam conforme município e cartório.</span>
            </span>
            <span className="relative inline-flex shrink-0">
              <input id={ids.toggle} type="checkbox" className="peer sr-only" checked={includeCosts} onChange={(e) => setIncludeCosts(e.target.checked)} />
              <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-amber peer-focus-visible:ring-2 peer-focus-visible:ring-amber/50" />
              <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
            </span>
          </label>
          {firstHome && mode === "avista" && (
            <p className="mt-3 text-xs text-muted">A redução de taxas para primeiro imóvel vale para compras financiadas pelo SFH. À vista, os custos não mudam.</p>
          )}
        </section>

        <section className={cn("card p-6", !includeCosts && "opacity-60")} aria-labelledby="custos">
          <div className="flex items-center justify-between gap-2">
            <h2 id="custos" className="text-lg font-bold">Custos estimados da compra</h2>
            <Badge tone="cream" pill>{result.validated ? "Estimativa" : "Simulação"}</Badge>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {result.lines.map((l) => (
              <li key={l.key} className="flex items-start justify-between gap-4 py-3">
                <span>
                  <span className="block text-sm">{l.label}</span>
                  {l.note && <span className="block text-xs text-muted">{l.note}</span>}
                </span>
                <span className="shrink-0 text-sm font-bold tabular-nums">{l.amount ? formatBRL(l.amount) : "—"}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between gap-4 rounded-xl border border-amber/40 bg-cream px-4 py-4">
            <span className="text-sm font-bold">Custos adicionais estimados</span>
            <span className="text-2xl font-bold tabular-nums">{formatBRL(result.extra)}</span>
          </div>
          <p className="mt-3 rounded-lg bg-paper px-4 py-3 text-xs text-muted">
            {result.validated
              ? `Taxas de ${rule.city} conferidas pela AF em ${fmtDate(rule.validatedAt!)}${rule.source ? ` (fonte: ${rule.source})` : ""}. `
              : `Valores de exemplo, ainda não validados pela AF${rule.source ? ` (${rule.source})` : ""}. `}
            O cálculo final depende da legislação municipal, do valor venal, do cartório, do financiamento e das condições da operação. Valores arredondados.
          </p>
        </section>
      </div>

      <div className="space-y-6">
        <section className="card p-6" aria-labelledby="resumo">
          <div className="flex items-center justify-between gap-2">
            <h2 id="resumo" className="text-lg font-bold">Resumo do planejamento</h2>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(window.location.href).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 2500);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-dark hover:underline"
            >
              {copied ? <Check className="size-4" /> : <Link2 className="size-4" />} {copied ? "Link copiado" : "Salvar simulação"}
            </button>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Valor do imóvel</dt>
              <dd className="font-bold tabular-nums">{formatBRL(value)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Custos adicionais</dt>
              <dd className="font-bold tabular-nums">{formatBRL(result.extra)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <dt className="font-bold">Total estimado para compra</dt>
              <dd className="text-2xl font-bold tabular-nums" aria-live="polite">{formatBRL(result.total)}</dd>
            </div>
          </dl>

          <figure className="mt-5">
            <figcaption className="text-xs text-muted">Composição aproximada do desembolso (em escala)</figcaption>
            <div className="mt-3 flex h-48 items-end gap-6 border-b border-line px-4" role="img" aria-label={bars.map((b) => `${b.label}: ${formatBRL(b.amount)}`).join("; ")}>
              {bars.map((b) => (
                <div key={b.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${b.label}: ${formatBRL(b.amount)}`}>
                  <span className="text-[11px] font-semibold text-ink tabular-nums">{formatBRLShort(b.amount)}</span>
                  <span className={cn("w-full rounded-t-[4px] transition-[height]", b.className)} style={{ height: `${Math.max(b.amount ? 2 : 0, (b.amount / maxBar) * 85)}%` }} />
                </div>
              ))}
            </div>
            <div className="flex gap-6 px-4 pt-1.5">
              {bars.map((b) => (
                <span key={b.label} className="flex-1 text-center text-xs text-muted">{b.label}</span>
              ))}
            </div>
          </figure>

          <ButtonLink href={similar} block className="mt-5">Encontrar imóveis semelhantes</ButtonLink>
          <p className="mt-3 text-xs text-muted">Use esta referência para organizar a busca. Confirme valores com os profissionais envolvidos na compra.</p>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-bold">Quer entender cada taxa?</h2>
          <p className="mt-1 text-xs text-muted">Veja o que entra em cada custo e quais etapas costumam gerar despesas extras.</p>
          <Link href="#como-calculamos" className="mt-2 inline-block text-sm font-semibold text-amber-dark hover:underline">Ler o guia de custos →</Link>
        </section>
      </div>
    </div>
  );
}
