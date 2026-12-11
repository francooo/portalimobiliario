"use client";

import { Building2, ChevronDown, MapPin, Search, Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PROPERTY_TYPES, type Purpose } from "@/lib/catalog";
import { cn, slugify } from "@/lib/utils";

const PRICE_RANGES: Record<Purpose, { label: string; min?: number; max?: number }[]> = {
  venda: [
    { label: "Qualquer valor" },
    { label: "Até R$ 300 mil", max: 300000 },
    { label: "R$ 300 mil a R$ 800 mil", min: 300000, max: 800000 },
    { label: "R$ 800 mil a R$ 1,5 mi", min: 800000, max: 1500000 },
    { label: "Acima de R$ 1,5 mi", min: 1500000 },
  ],
  aluguel: [
    { label: "Qualquer valor" },
    { label: "Até R$ 2 mil", max: 2000 },
    { label: "R$ 2 mil a R$ 5 mil", min: 2000, max: 5000 },
    { label: "R$ 5 mil a R$ 10 mil", min: 5000, max: 10000 },
    { label: "Acima de R$ 10 mil", min: 10000 },
  ],
};

/** Busca em um passo: Comprar/Alugar + onde, tipo e preço (tela 01). */
export function HomeSearch({ neighborhoods }: { neighborhoods: string[] }) {
  const router = useRouter();
  const [purpose, setPurpose] = useState<Purpose>("venda");
  const [where, setWhere] = useState("");
  const [type, setType] = useState("apartamento");
  const [range, setRange] = useState(0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const base = purpose === "venda" ? "/comprar" : "/alugar";
    const t = PROPERTY_TYPES.find((x) => x.value === type);
    const known = neighborhoods.find((n) => slugify(n) === slugify(where.split(",")[0] ?? ""));
    let path = base + (t ? `/${t.plural}` : "");
    const qs = new URLSearchParams();
    if (known && t) path += `/${slugify(known)}`;
    else if (where.trim()) qs.set("q", where.trim());
    const r = PRICE_RANGES[purpose][range]!;
    if (r.min) qs.set("min", String(r.min));
    if (r.max) qs.set("max", String(r.max));
    router.push(path + (qs.size ? `?${qs}` : ""));
  }

  const fieldCls = "flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5";
  return (
    <div className="max-w-[900px]">
      <div role="tablist" aria-label="Finalidade" className="inline-flex gap-1 rounded-t-xl bg-white p-1.5 pb-0">
        {(["venda", "aluguel"] as const).map((p) => (
          <button
            key={p}
            role="tab"
            type="button"
            aria-selected={purpose === p}
            onClick={() => {
              setPurpose(p);
              setRange(0);
            }}
            className={cn("h-10 w-28 rounded-lg text-sm font-semibold", purpose === p ? "bg-amber" : "bg-paper text-ink hover:bg-cream")}
          >
            {p === "venda" ? "Comprar" : "Alugar"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl rounded-tl-none bg-white p-3 shadow-[var(--shadow-card)] md:flex-row">
        <div className="flex flex-1 flex-col divide-y divide-line rounded-lg border border-hairline md:flex-row md:divide-x md:divide-y-0">
          <label className={fieldCls}>
            <MapPin className="size-5 shrink-0 text-muted" strokeWidth={1.6} />
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted">Onde?</span>
              <input
                list="home-neighborhoods"
                value={where}
                onChange={(e) => setWhere(e.target.value)}
                placeholder="Ex.: Pinheiros, São Paulo"
                className="w-full bg-transparent text-sm focus:outline-none"
              />
              <datalist id="home-neighborhoods">
                {neighborhoods.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </span>
          </label>
          <label className={fieldCls}>
            <Building2 className="size-5 shrink-0 text-muted" strokeWidth={1.6} />
            <span className="relative min-w-0 flex-1">
              <span className="block text-xs text-muted">Tipo</span>
              <select value={type} onChange={(e) => setType(e.target.value)} className="w-full appearance-none bg-transparent pr-6 text-sm focus:outline-none">
                <option value="">Todos os tipos</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 bottom-0.5 size-4" />
            </span>
          </label>
          <label className={fieldCls}>
            <Tag className="size-5 shrink-0 text-muted" strokeWidth={1.6} />
            <span className="relative min-w-0 flex-1">
              <span className="block text-xs text-muted">Faixa de preço</span>
              <select value={range} onChange={(e) => setRange(Number(e.target.value))} className="w-full appearance-none bg-transparent pr-6 text-sm focus:outline-none">
                {PRICE_RANGES[purpose].map((r, i) => (
                  <option key={r.label} value={i}>
                    {r.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 bottom-0.5 size-4" />
            </span>
          </label>
        </div>
        <button type="submit" className="inline-flex h-14 items-center justify-center gap-2 rounded-lg bg-amber px-7 font-semibold hover:bg-amber-hover md:h-auto">
          <Search className="size-5" /> Buscar imóveis
        </button>
      </form>
    </div>
  );
}
