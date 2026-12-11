import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, BarChart3, Eye, Home, MapPin, MessageCircle, Star, Timer } from "lucide-react";
import { Suspense } from "react";
import { boundsOf, MapEmbed } from "@/components/portal/map-embed";
import { PropertyCard } from "@/components/portal/property-card";
import { ShareButton } from "@/components/portal/share-button";
import { buttonVariants } from "@/components/ui/button";
import { Avatar, EmptyState, Pagination } from "@/components/ui/misc";
import { SORTS, type Sort } from "@/lib/catalog";
import { cn, formatNumber } from "@/lib/utils";
import { getBrokerBySlug, searchProperties } from "@/server/properties";

const FILTERS = [
  { id: "todos", label: "Todos" },
  { id: "venda", label: "Venda" },
  { id: "aluguel", label: "Aluguel" },
  { id: "lancamentos", label: "Lançamentos" },
] as const;

export async function generateMetadata({ params }: PageProps<"/corretores/[slug]">): Promise<Metadata> {
  const data = await getBrokerBySlug((await params).slug);
  if (!data) return { title: "Corretor não encontrado" };
  return { title: `${data.broker.displayName} — vitrine de imóveis`, description: data.broker.bio ?? undefined };
}

function responseLabel(min: number | null) {
  if (!min) return null;
  return min < 60 ? `Responde em até ${min} min` : `Responde em até ${Math.round(min / 60)}h`;
}

async function Vitrine({ params, searchParams }: PageProps<"/corretores/[slug]">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const data = await getBrokerBySlug(slug);
  if (!data) notFound();
  const { broker: b, regions, stats } = data;

  const filter = (FILTERS.find((f) => f.id === sp.f)?.id ?? "todos") as (typeof FILTERS)[number]["id"];
  const sort = (SORTS.find((s) => s.value === sp.ordem)?.value ?? "recentes") as Sort;
  const page = Math.max(1, Number(sp.p) || 1);
  const result = await searchProperties({
    brokerId: b.id,
    purpose: filter === "venda" || filter === "aluguel" ? filter : undefined,
    launch: filter === "lancamentos" || undefined,
    sort,
    page,
    perPage: 12,
  });
  const href = (patch: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    const next = { f: filter, ordem: sort, p: page, ...patch };
    if (next.f !== "todos") qs.set("f", String(next.f));
    if (next.ordem !== "recentes") qs.set("ordem", String(next.ordem));
    if (Number(next.p) > 1) qs.set("p", String(next.p));
    return `/corretores/${b.slug}${qs.size ? `?${qs}` : ""}`;
  };

  const bounds = boundsOf(regions);
  const whatsapp = b.whatsapp ? `https://wa.me/${b.whatsapp}?text=${encodeURIComponent(`Olá! Vi sua vitrine na AF Soluções Imobiliárias.`)}` : null;
  const kpis = [
    { label: "Imóveis ativos", value: formatNumber(stats.active), icon: Home },
    ...(b.yearsInMarket ? [{ label: "Anos de mercado", value: String(b.yearsInMarket), icon: BarChart3 }] : []),
    { label: "Visitas no mês", value: formatNumber(stats.visits), icon: Eye },
  ];

  return (
    <main>
      <div className="bg-amber pt-10 pb-24" />
      <div className="mx-auto -mt-28 max-w-[1440px] px-6">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          {/* Perfil */}
          <section className="card flex flex-col gap-6 p-6 sm:flex-row">
            <Avatar name={b.displayName} src={b.logoUrl ?? b.avatarUrl} size={150} className="rounded-2xl! bg-ink! text-amber!" />
            <div className="min-w-0">
              <h1 className="text-[2rem] font-bold tracking-tight">{b.displayName}</h1>
              <p className="text-muted">CRECI-{b.creciUf} {b.creci}</p>
              {b.verified ? (
                <p className="mt-2 flex items-center gap-2 font-semibold">
                  <BadgeCheck className="size-5 fill-amber text-white" /> Corretor verificado
                </p>
              ) : (
                <p className="mt-2 text-sm text-muted">CRECI em validação pela AF</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                {b.ratingCount > 0 && (
                  <span className="flex items-center gap-1">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={cn("size-4", i < Math.round(b.ratingAvg) ? "fill-amber stroke-amber" : "stroke-hairline")} />
                    ))}
                    <b className="ml-1">{b.ratingAvg.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</b>
                    <span className="text-muted underline">{b.ratingCount} avaliações</span>
                  </span>
                )}
                {responseLabel(b.responseTimeMin) && (
                  <span className="flex items-center gap-1.5">
                    <Timer className="size-4" /> {responseLabel(b.responseTimeMin)}
                  </span>
                )}
              </div>
              {b.bio && <p className="mt-3 max-w-prose text-sm text-muted">{b.bio}</p>}
              <div className="mt-5 flex flex-wrap gap-3">
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "lg" })}>
                    <MessageCircle /> Falar no WhatsApp
                  </a>
                )}
                <ShareButton title={`${b.displayName} na AF Soluções Imobiliárias`} />
              </div>
            </div>
          </section>

          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              {kpis.map((k) => (
                <div key={k.label} className="card flex items-start justify-between gap-2 p-4">
                  <div>
                    <p className="text-sm text-muted">{k.label}</p>
                    <p className="mt-1 text-[1.75rem] font-bold">{k.value}</p>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-cream text-amber-dark">
                    <k.icon className="size-5" />
                  </span>
                </div>
              ))}
            </div>
            <section className="card p-5">
              <h2 className="font-bold">Regiões atendidas</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_1.1fr]">
                {bounds ? (
                  <MapEmbed lat={bounds.center.lat} lng={bounds.center.lng} bounds={bounds} marker={false} title="Mapa das regiões atendidas" className="h-32" />
                ) : (
                  <div className="h-32 rounded-lg bg-paper" />
                )}
                <div className="flex flex-wrap content-start gap-2">
                  {regions.map((r) => (
                    <Link key={r.id} href={`/busca?q=${encodeURIComponent(r.neighborhood)}`} className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 text-sm hover:border-amber">
                      <MapPin className="size-4 text-amber" /> {r.neighborhood}
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>

        <section className="py-12">
          <h2 className="text-[1.75rem] font-bold tracking-tight">Imóveis desta vitrine</h2>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <nav className="flex flex-wrap gap-2" aria-label="Filtrar por finalidade">
              {FILTERS.map((f) => (
                <Link
                  key={f.id}
                  href={href({ f: f.id, p: 1 })}
                  aria-current={filter === f.id ? "true" : undefined}
                  className={cn("inline-flex h-10 items-center rounded-full border px-5 text-sm", filter === f.id ? "border-amber bg-amber font-semibold" : "border-line bg-white hover:border-ink")}
                >
                  {f.label}
                </Link>
              ))}
            </nav>
            <nav className="flex items-center gap-2 text-sm" aria-label="Ordenar">
              <span className="text-muted">Ordenar por:</span>
              {SORTS.filter((s) => s.value !== "relevantes").map((s) => (
                <Link key={s.value} href={href({ ordem: s.value, p: 1 })} className={cn("rounded-md px-2 py-1", sort === s.value ? "bg-cream font-semibold" : "hover:bg-white")}>
                  {s.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-6">
            {result.items.length === 0 ? (
              <EmptyState icon={Home} title="Nenhum imóvel nesta seleção">
                {stats.active === 0 ? "Este corretor ainda não tem imóveis publicados." : "Tente outro filtro."}
              </EmptyState>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
                {result.items.map((p) => (
                  <PropertyCard key={p.id} p={p} variant="showcase" />
                ))}
              </div>
            )}
          </div>
          <div className="mt-8">
            <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(p) => href({ p })} />
          </div>
        </section>
      </div>
    </main>
  );
}

export default function Page(props: PageProps<"/corretores/[slug]">) {
  return (
    <Suspense fallback={<div className="h-[80vh] animate-pulse bg-paper" />}>
      <Vitrine {...props} />
    </Suspense>
  );
}
