"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Photo = { url: string; alt: string | null };

/** Galeria dominante com contador, miniaturas e "Ver todas as fotos" (tela 03). */
export function Gallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [i, setI] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const n = photos.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (!el.open) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!n) {
    return <div className="grid h-[420px] place-items-center rounded-[var(--radius-card)] bg-white text-muted">Fotos em breve</div>;
  }
  const cur = photos[i]!;

  return (
    <div>
      <div className="relative h-[300px] overflow-hidden rounded-[var(--radius-card)] bg-paper sm:h-[440px]">
        <Image src={cur.url} alt={cur.alt ?? title} fill priority sizes="(max-width: 1024px) 100vw, 760px" className="object-cover" />
        {n > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className="absolute top-1/2 left-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Próxima foto" className="absolute top-1/2 right-3 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow">
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
        <span className="absolute bottom-4 left-4 rounded-lg bg-ink/70 px-3 py-1.5 text-sm font-semibold text-white" aria-live="polite">
          {i + 1} / {n}
        </span>
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          className="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold shadow"
        >
          <Images className="size-4" /> Ver todas as fotos
        </button>
      </div>

      {n > 1 && (
        <div className="mt-2 grid grid-cols-4 gap-2">
          {photos.slice(0, 4).map((p, k) => (
            <button
              key={p.url + k}
              type="button"
              onClick={() => setI(k)}
              aria-label={`Ver foto ${k + 1}`}
              aria-current={k === i}
              className={cn("relative h-20 overflow-hidden rounded-lg border-2 sm:h-24", k === i ? "border-amber" : "border-transparent")}
            >
              <Image src={p.url} alt="" fill sizes="190px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <dialog ref={dialog} className="m-auto h-[92vh] w-[min(1200px,96vw)] rounded-2xl bg-ink p-0 text-white backdrop:bg-black/80" aria-label="Todas as fotos">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-5 py-3">
            <span className="text-sm">
              {i + 1} / {n} · {title}
            </span>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Fechar" className="grid size-10 place-items-center rounded-full hover:bg-white/10">
              <X className="size-5" />
            </button>
          </div>
          <div className="relative flex-1">
            <Image src={cur.url} alt={cur.alt ?? title} fill sizes="96vw" className="object-contain" />
            <button type="button" onClick={() => go(-1)} aria-label="Foto anterior" className="absolute top-1/2 left-4 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 hover:bg-white/25">
              <ChevronLeft />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Próxima foto" className="absolute top-1/2 right-4 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 hover:bg-white/25">
              <ChevronRight />
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
