import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bath, BedDouble, Car, MapPin, Ruler } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/misc";
import { propertyHref, typeLabel } from "@/lib/catalog";
import { cn, formatBRL } from "@/lib/utils";
import type { PropertyCardData } from "@/server/properties";
import { FavoriteButton } from "./favorite-button";

function Price({ p, className }: { p: PropertyCardData; className?: string }) {
  return (
    <p className={cn("text-xl font-bold tracking-tight", className)}>
      {formatBRL(p.price)}
      {p.purpose === "aluguel" && <span className="text-sm font-medium text-muted">/mês</span>}
    </p>
  );
}

function Photo({ p, height, badge, favorited }: { p: PropertyCardData; height: string; badge?: "Destaque" | "Novo" | null; favorited?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden bg-paper", height)}>
      {p.cover && (
        <Image src={p.cover} alt={p.coverAlt ?? p.title} fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
      )}
      {badge && (
        <Badge tone={badge === "Destaque" ? "white" : "amber"} pill className="absolute top-3 left-3">
          {badge}
        </Badge>
      )}
      <FavoriteButton propertyId={p.id} initial={favorited} className="absolute top-3 right-3" />
    </div>
  );
}

/**
 * Card padronizado: foto, selo, preço, atributos e corretor (telas 01, 02, 04).
 * - highlight: carrossel "Destaques da semana" (título antes do preço)
 * - result:    grade de resultados da busca
 * - showcase:  vitrine do corretor ("Ver detalhes →")
 */
export function PropertyCard({ p, variant = "result", favorited }: { p: PropertyCardData; variant?: "highlight" | "result" | "showcase"; favorited?: boolean }) {
  const href = propertyHref(p);
  const location = `${p.neighborhood}, ${p.city}`;
  const short = `${typeLabel(p.type)} ${p.bedrooms ? `${p.bedrooms} quarto${p.bedrooms > 1 ? "s" : ""}` : ""}`.trim();

  if (variant === "highlight") {
    return (
      <Link href={href} className="group card block overflow-hidden">
        <Photo p={p} height="h-40" badge="Destaque" favorited={favorited} />
        <div className="space-y-1 p-4">
          <p className="font-semibold">{short}</p>
          <p className="flex items-center gap-1 text-sm text-muted">
            <MapPin className="size-3.5" /> {location}
          </p>
          <Price p={p} className="pt-1 text-lg" />
          <p className="text-sm text-muted">
            {p.usefulArea ? `${p.usefulArea} m²` : ""} {p.parking ? `· ${p.parking} vaga${p.parking > 1 ? "s" : ""}` : ""}
          </p>
          <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-sm">
            <Avatar name={p.broker.name} src={p.broker.avatarUrl ?? p.broker.logoUrl} size={28} />
            {p.broker.name}
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "showcase") {
    return (
      <Link href={href} className="group card block overflow-hidden">
        <Photo p={p} height="h-44" favorited={favorited} />
        <div className="space-y-1 p-4">
          <Price p={p} />
          <p className="text-sm">
            {short} {p.usefulArea ? `· ${p.usefulArea} m²` : ""}
          </p>
          <p className="text-sm text-muted">{location}</p>
          <p className="inline-flex items-center gap-1 pt-2 text-sm font-semibold text-amber-dark">
            Ver detalhes <ArrowRight className="size-4" />
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} className="group card block overflow-hidden">
      <Photo p={p} height="h-48" badge={p.isNew ? "Novo" : p.featured ? "Destaque" : null} favorited={favorited} />
      <div className="space-y-1.5 p-4">
        <Price p={p} />
        <p className="font-medium">
          {short} {p.usefulArea ? `· ${p.usefulArea} m²` : ""}
        </p>
        <p className="flex items-center gap-1 text-sm text-muted">
          <MapPin className="size-3.5" /> {location}
        </p>
        <PropertyFacts p={p} />
        <div className="mt-3 flex items-center gap-2 pt-1 text-sm">
          <Avatar name={p.broker.name} src={p.broker.avatarUrl ?? p.broker.logoUrl} size={32} />
          {p.broker.name}
        </div>
      </div>
    </Link>
  );
}

export function PropertyFacts({ p, className }: { p: Pick<PropertyCardData, "bedrooms" | "parking" | "bathrooms" | "usefulArea">; className?: string }) {
  const items = [
    p.bedrooms ? { icon: BedDouble, label: `${p.bedrooms} quarto${p.bedrooms > 1 ? "s" : ""}` } : null,
    p.parking ? { icon: Car, label: `${p.parking} vaga${p.parking > 1 ? "s" : ""}` } : null,
    p.bathrooms ? { icon: Bath, label: `${p.bathrooms} banheiro${p.bathrooms > 1 ? "s" : ""}` } : null,
  ].filter(Boolean) as { icon: typeof Ruler; label: string }[];
  return <p className={cn("text-sm text-muted", className)}>{items.map((i) => i.label).join(" · ")}</p>;
}

/** Card compacto da coluna "Imóveis semelhantes" (tela 03). */
export function PropertyMiniCard({ p }: { p: PropertyCardData }) {
  return (
    <Link href={propertyHref(p)} className="group card block overflow-hidden">
      <div className="relative h-24 bg-paper">
        {p.cover && <Image src={p.cover} alt={p.coverAlt ?? p.title} fill sizes="200px" className="object-cover" />}
      </div>
      <div className="space-y-0.5 p-3">
        <p className="text-sm font-bold">{formatBRL(p.price)}</p>
        <p className="text-xs">{typeLabel(p.type)} {p.bedrooms} quartos</p>
        <p className="text-xs text-muted">{p.neighborhood}, {p.city}</p>
        <p className="flex gap-3 pt-1.5 text-xs text-muted">
          {p.usefulArea && <span className="inline-flex items-center gap-1"><Ruler className="size-3" />{p.usefulArea} m²</span>}
          <span className="inline-flex items-center gap-1"><BedDouble className="size-3" />{p.bedrooms}</span>
          <span className="inline-flex items-center gap-1"><Bath className="size-3" />{p.bathrooms}</span>
        </p>
      </div>
    </Link>
  );
}
