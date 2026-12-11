"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PROPERTY_TYPES } from "@/lib/catalog";
import { searchHref, type UrlFilters } from "@/lib/search-url";
import { cn, formatBRLShort, formatNumber } from "@/lib/utils";

const RANGE = { venda: { max: 5_000_000, step: 50_000 }, aluguel: { max: 30_000, step: 500 } } as const;

/** Filtros persistentes à esquerda com contagem por tipo (tela 02). */
export function FilterSidebar({
  filters,
  basePath,
  typeCounts,
  amenities,
}: {
  filters: UrlFilters;
  basePath: string;
  typeCounts: Record<string, number>;
  amenities: { slug: string; label: string }[];
}) {
  const router = useRouter();
  const range = RANGE[filters.purpose ?? "venda"];
  const [f, setF] = useState<UrlFilters>(filters);
  const lo = f.min ?? 0;
  const hi = f.max ?? range.max;

  const set = (patch: Partial<UrlFilters>) => setF((cur) => ({ ...cur, ...patch }));
  const toggle = (key: "types" | "comod", v: string) =>
    setF((cur) => ({ ...cur, [key]: cur[key].includes(v) ? cur[key].filter((x) => x !== v) : [...cur[key], v] }));

  const apply = () => router.push(searchHref({ ...f, page: 1, min: lo > 0 ? lo : undefined, max: hi < range.max ? hi : undefined }, basePath));
  const pct = (v: number) => (v / range.max) * 100;

  return (
    <aside className="card h-fit p-6" aria-label="Filtros">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <h2 className="text-lg font-bold">Filtros</h2>
        <Link href={searchHref({ purpose: filters.purpose, region: filters.region }, basePath)} className="text-sm text-info underline">
          Limpar
        </Link>
      </div>

      <section className="border-b border-line py-5">
        <h3 className="font-semibold">Faixa de preço</h3>
        <div className="mt-3 flex justify-between text-sm text-muted">
          <span>{formatBRLShort(lo)}</span>
          <span>{hi >= range.max ? `${formatBRLShort(range.max)}+` : formatBRLShort(hi)}</span>
        </div>
        <div className="relative mt-3 h-6">
          <div className="absolute top-1/2 h-1 w-full -translate-y-1/2 rounded bg-line" />
          <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded bg-amber" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
          {(["min", "max"] as const).map((k) => (
            <input
              key={k}
              type="range"
              min={0}
              max={range.max}
              step={range.step}
              value={k === "min" ? lo : hi}
              aria-label={k === "min" ? "Preço mínimo" : "Preço máximo"}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (k === "min") set({ min: Math.min(v, hi - range.step) });
                else set({ max: Math.max(v, lo + range.step) });
              }}
              className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
            />
          ))}
        </div>
      </section>

      <section className="border-b border-line py-5">
        <h3 className="font-semibold">Tipo de imóvel</h3>
        <ul className="mt-3 space-y-2.5">
          {PROPERTY_TYPES.filter((t) => typeCounts[t.value] || f.types.includes(t.value)).map((t) => (
            <li key={t.value}>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input type="checkbox" checked={f.types.includes(t.value)} onChange={() => toggle("types", t.value)} className="size-5 accent-amber" />
                {t.label} <span className="text-muted">({formatNumber(typeCounts[t.value] ?? 0)})</span>
              </label>
            </li>
          ))}
          {Object.keys(typeCounts).length === 0 && <li className="text-sm text-muted">Nenhum tipo com resultados.</li>}
        </ul>
      </section>

      {(["quartos", "vagas"] as const).map((k) => (
        <section key={k} className="border-b border-line py-5">
          <h3 className="font-semibold">{k === "quartos" ? "Quartos" : "Vagas"}</h3>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={f[k] === n}
                onClick={() => set({ [k]: f[k] === n ? undefined : n })}
                className={cn("h-10 rounded-full border text-sm", f[k] === n ? "border-amber bg-cream font-semibold" : "border-line hover:border-ink")}
              >
                {n}+
              </button>
            ))}
          </div>
        </section>
      ))}

      <section className="border-b border-line py-5">
        <h3 className="font-semibold">Área útil</h3>
        <label className="sr-only" htmlFor="area-min">Área útil mínima</label>
        <input
          id="area-min"
          type="number"
          min={0}
          inputMode="numeric"
          value={f.area ?? ""}
          onChange={(e) => set({ area: Number(e.target.value) || undefined })}
          placeholder="a partir de 50 m²"
          className="mt-3 h-11 w-full rounded-lg border border-hairline px-3 text-sm focus:border-amber focus:outline-none"
        />
      </section>

      <section className="py-5">
        <h3 className="font-semibold">Comodidades</h3>
        <ul className="mt-3 space-y-2.5">
          {amenities.map((a) => (
            <li key={a.slug}>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input type="checkbox" checked={f.comod.includes(a.slug)} onChange={() => toggle("comod", a.slug)} className="size-5 accent-amber" />
                {a.label}
              </label>
            </li>
          ))}
        </ul>
      </section>

      <Button type="button" block onClick={apply}>
        Aplicar filtros
      </Button>
    </aside>
  );
}
