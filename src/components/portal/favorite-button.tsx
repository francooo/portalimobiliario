"use client";

import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import { toggleFavoriteAction } from "@/server/public-actions";

export function FavoriteButton({ propertyId, initial = false, className }: { propertyId: string; initial?: boolean; className?: string }) {
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <button
      type="button"
      aria-pressed={fav}
      aria-label={fav ? "Remover dos favoritos" : "Salvar nos favoritos"}
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setFav((v) => !v); // otimista
        start(async () => {
          const res = await toggleFavoriteAction(propertyId);
          if (res.needLogin) {
            setFav(false);
            router.push(`/entrar?next=${encodeURIComponent(pathname)}`);
          } else if (res.favorited !== undefined) setFav(res.favorited);
        });
      }}
      className={cn("grid size-10 place-items-center rounded-full bg-white/95 shadow-sm transition hover:scale-105", className)}
    >
      <Heart className={cn("size-5", fav ? "fill-amber stroke-amber-dark" : "stroke-ink")} strokeWidth={1.8} />
    </button>
  );
}
