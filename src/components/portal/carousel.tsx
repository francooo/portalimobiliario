"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";

/** Carrossel horizontal com setas, contador e "Ver todos" (tela 01). */
export function Carousel({ title, viewAllHref, children, count }: { title: string; viewAllHref: string; children: ReactNode; count: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const step = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? 300) + 24), behavior: "smooth" });
  };

  return (
    <section aria-roledescription="carrossel" aria-label={title}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-[1.75rem] font-bold tracking-tight">{title}</h2>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:inline" aria-live="polite">
            {Math.min(index + 1, count)} / {count}
          </span>
          <Link href={viewAllHref} className="inline-flex items-center gap-1 text-sm font-semibold hover:text-amber-dark">
            Ver todos <ChevronRight className="size-4" />
          </Link>
          <button type="button" onClick={() => step(-1)} aria-label="Anterior" className="grid size-10 place-items-center rounded-full border border-line bg-white hover:bg-paper">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Próximo" className="grid size-10 place-items-center rounded-full border border-line bg-white hover:bg-paper">
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>
      <div
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 1;
          setIndex(Math.round(el.scrollLeft / (w + 24)));
        }}
        className="-mx-1 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] [&>*]:w-[min(85vw,330px)] [&>*]:shrink-0 [&>*]:snap-start"
      >
        {children}
      </div>
    </section>
  );
}
