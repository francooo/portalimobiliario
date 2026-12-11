import Image from "next/image";
import Link from "next/link";
import { BarChart3, Building, Building2, ChevronRight, Crown, Home as HomeIcon, KeyRound, MapPin, Store, UserRound } from "lucide-react";
import { Suspense } from "react";
import { Carousel } from "@/components/portal/carousel";
import { HomeSearch } from "@/components/portal/home-search";
import { PropertyCard } from "@/components/portal/property-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { THEMES } from "@/lib/catalog";
import { formatNumber } from "@/lib/utils";
import { getPortalStats, getWeeklyHighlights } from "@/server/properties";
import { getRegionOptions } from "@/server/regions";

const THEME_ICONS = { building: Building, crown: Crown, building2: Building2, home: HomeIcon, store: Store, key: KeyRound } as const;

async function Stats() {
  const { total } = await getPortalStats();
  return <>{total > 0 ? `${formatNumber(total)} imóveis verificados pela curadoria AF.` : "Imóveis verificados pela curadoria AF."}</>;
}

async function NewToday() {
  const { today } = await getPortalStats();
  return (
    <div className="absolute top-5 right-5 flex items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-[var(--shadow-card)]">
      <BarChart3 className="size-7 text-amber" strokeWidth={1.6} />
      <div className="leading-tight">
        <p className="text-xs text-muted">Novos hoje:</p>
        <p className="text-lg font-bold">{formatNumber(today)} imóve{today === 1 ? "l" : "is"}</p>
      </div>
    </div>
  );
}

async function SearchWithRegions() {
  const regions = await getRegionOptions();
  return <HomeSearch neighborhoods={[...new Set(regions.map((r) => r.neighborhood))]} />;
}

async function Highlights() {
  const items = await getWeeklyHighlights();
  if (!items.length) {
    return <EmptyState title="Semana sem destaques">Os destaques são curados pela equipe AF toda semana.</EmptyState>;
  }
  return (
    <Carousel title="Destaques da semana" viewAllHref="/comprar" count={items.length}>
      {items.map((p) => (
        <PropertyCard key={p.id} p={p} variant="highlight" />
      ))}
    </Carousel>
  );
}

export default function HomePage() {
  return (
    <main>
      {/* Hero */}
      <section className="bg-cream/70">
        <div className="mx-auto grid max-w-[1440px] items-stretch gap-8 lg:grid-cols-[1.25fr_1fr]">
          <div className="px-6 py-12 lg:py-16 lg:pl-[max(1.5rem,calc((100vw-1200px)/2))]">
            <h1 className="max-w-xl text-[2.5rem] leading-[1.05] font-extrabold tracking-tight md:text-[3.25rem]">
              Encontre o lugar certo para viver
            </h1>
            <p className="mt-3 text-lg text-ink/80">
              <Suspense fallback="Imóveis verificados pela curadoria AF.">
                <Stats />
              </Suspense>
            </p>
            <div className="mt-8">
              <Suspense fallback={<div className="h-32 max-w-[900px] rounded-xl bg-white" />}>
                <SearchWithRegions />
              </Suspense>
            </div>
          </div>
          <div className="relative hidden min-h-[360px] overflow-hidden lg:block lg:rounded-bl-[var(--radius-card)]">
            <Image src="/img/referencia/imovel-4.jpg" alt="Prédio residencial com varandas e jardim" fill priority sizes="45vw" className="object-cover" />
            <Suspense>
              <NewToday />
            </Suspense>
            <span className="absolute right-5 bottom-5 inline-flex items-center gap-1.5 rounded-lg bg-ink/70 px-3 py-2 text-sm text-white">
              <MapPin className="size-4" /> Pinheiros, São Paulo - SP
            </span>
          </div>
        </div>
      </section>

      <div className="container-site space-y-14 py-12">
        <Suspense fallback={<div className="h-80 animate-pulse rounded-[var(--radius-card)] bg-white" />}>
          <Highlights />
        </Suspense>

        {/* Vitrines temáticas */}
        <section aria-labelledby="vitrines">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="vitrines" className="text-[1.75rem] font-bold tracking-tight">
              Vitrines
            </h2>
            <Link href="/vitrines" className="inline-flex items-center gap-1 text-sm font-semibold hover:text-amber-dark">
              Ver todas <ChevronRight className="size-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            {THEMES.map((t) => {
              const Icon = THEME_ICONS[t.icon];
              return (
                <Link key={t.slug} href={t.href} className="card flex items-center gap-3 p-4 transition hover:border-amber">
                  <Icon className="size-9 shrink-0 text-amber" strokeWidth={1.5} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{t.title}</span>
                    <span className="block text-xs text-muted">{t.subtitle}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* Faixa de captação de corretores */}
      <section className="bg-amber">
        <div className="container-site flex flex-col items-center gap-4 py-6 md:flex-row">
          <UserRound className="size-10 shrink-0" strokeWidth={1.4} />
          <p className="text-xl font-bold">É corretor? Anuncie seus imóveis na AF</p>
          <p className="text-sm md:ml-8">Mais visibilidade, mais oportunidades, mais negócios.</p>
          <ButtonLink href="/cadastro" variant="secondary" className="md:ml-auto">
            Criar conta grátis
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
