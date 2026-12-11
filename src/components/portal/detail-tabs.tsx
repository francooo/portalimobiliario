"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Abas "Sobre / Características / Localização / Financiamento" (tela 03). */
export function DetailTabs({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]!.id);
  return (
    <div>
      <div role="tablist" className="flex gap-2 overflow-x-auto border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            id={`tab-${t.id}`}
            aria-controls={`panel-${t.id}`}
            aria-selected={active === t.id}
            onClick={() => setActive(t.id)}
            className={cn(
              "-mb-px h-12 shrink-0 border-b-[3px] px-5 text-[15px]",
              active === t.id ? "border-amber font-semibold" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={active !== t.id} className="pt-5">
          {t.content}
        </div>
      ))}
    </div>
  );
}
