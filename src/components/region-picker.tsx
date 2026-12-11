"use client";

import { MapPin, Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export type RegionOpt = { id: number; label: string; neighborhood: string };

/**
 * Seleção de regiões atendidas como chips pesquisáveis (tela 07).
 * Envia `regionIds` (existentes) e `newRegions` ("Bairro, Cidade") no form.
 */
export function RegionPicker({
  options,
  defaultSelected = [],
  invalid,
}: {
  options: RegionOpt[];
  defaultSelected?: number[];
  invalid?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number[]>(defaultSelected);
  const [created, setCreated] = useState<string[]>([]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return options.filter((o) => !selected.includes(o.id) && o.label.toLowerCase().includes(q)).slice(0, 6);
  }, [query, options, selected]);

  const add = (id: number) => {
    setSelected((s) => [...s, id]);
    setQuery("");
  };
  const addNew = () => {
    const v = query.trim();
    if (v.length < 2 || created.includes(v)) return;
    setCreated((c) => [...c, v]);
    setQuery("");
  };

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (matches[0]) add(matches[0].id);
              else addNew();
            }
          }}
          placeholder="Buscar bairro ou cidade"
          aria-label="Buscar bairro ou cidade"
          aria-invalid={invalid}
          className="h-11 w-full rounded-[var(--radius-btn)] border border-hairline bg-white pr-3 pl-10 text-sm focus:border-amber focus:outline-none aria-[invalid=true]:border-danger"
        />
        {query && (
          <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-line bg-white shadow-[var(--shadow-pop)]">
            {matches.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => add(m.id)} className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm hover:bg-paper">
                  <MapPin className="size-4 text-amber-dark" /> {m.label}
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={addNew} className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-amber-dark hover:bg-paper">
                <Plus className="size-4" /> Adicionar “{query.trim()}” (formato: Bairro, Cidade)
              </button>
            </li>
          </ul>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {selected.map((id) => {
          const o = options.find((x) => x.id === id);
          return (
            <Chip key={id} label={o?.neighborhood ?? String(id)} title={o?.label} onRemove={() => setSelected((s) => s.filter((x) => x !== id))}>
              <input type="hidden" name="regionIds" value={id} />
            </Chip>
          );
        })}
        {created.map((c) => (
          <Chip key={c} label={c} onRemove={() => setCreated((s) => s.filter((x) => x !== c))}>
            <input type="hidden" name="newRegions" value={c} />
          </Chip>
        ))}
        {selected.length + created.length === 0 && (
          <span className={cn("text-sm", invalid ? "text-danger" : "text-muted")}>Nenhuma região selecionada.</span>
        )}
      </div>
    </div>
  );
}

function Chip({ label, title, onRemove, children }: { label: string; title?: string; onRemove: () => void; children?: React.ReactNode }) {
  return (
    <span title={title} className="inline-flex h-10 items-center gap-2 rounded-full bg-neutral-bg pr-2 pl-4 text-sm">
      {label}
      <button type="button" onClick={onRemove} aria-label={`Remover ${label}`} className="grid size-7 place-items-center rounded-full hover:bg-white">
        <X className="size-4" />
      </button>
      {children}
    </span>
  );
}
