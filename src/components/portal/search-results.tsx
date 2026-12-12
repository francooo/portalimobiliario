import Link from "next/link";
import { Bell, LayoutGrid, List, MapPin, SearchX, X } from "lucide-react";
import { StateForm, SubmitButton } from "@/components/account/form-kit";
import { Modal } from "@/components/broker/modal";
import { Field, Input, Select } from "@/components/ui/form";
import { describeFilters, FREQUENCIES, suggestName, toSaved } from "@/lib/saved-search";
import { saveSearchAction } from "@/server/account-actions";
import { Breadcrumb, EmptyState, Pagination } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { PROPERTY_TYPES, typeLabel } from "@/lib/catalog";
import { searchHref, type UrlFilters } from "@/lib/search-url";
import { cn, formatBRLShort, formatNumber } from "@/lib/utils";
import { getAmenityOptions, searchProperties } from "@/server/properties";
import { FilterSidebar } from "./filter-sidebar";
import { boundsOf, MapEmbed } from "./map-embed";
import { PropertyCard } from "./property-card";
import { SortSelect } from "./sort-select";

const PURPOSE_LABEL = { venda: "à venda", aluguel: "para alugar" } as const;

function buildTitle(f: UrlFilters, regionName: string | null) {
  const what =
    f.types.length === 1 ? PROPERTY_TYPES.find((t) => t.value === f.types[0])!.pluralLabel : f.launch ? "Lançamentos" : "Imóveis";
  const purpose = f.purpose ? ` ${PURPOSE_LABEL[f.purpose]}` : "";
  const where = regionName ? ` em ${regionName}` : f.q ? ` para “${f.q}”` : "";
  return `${what}${purpose}${where}`;
}

/** Tela 02 — listagem com filtros persistentes, chips, ordenação, grade/lista/mapa e paginação. */
export async function SearchResults({ filters, basePath }: { filters: UrlFilters; basePath: string }) {
  const [result, amenities] = await Promise.all([
    searchProperties({
      purpose: filters.purpose,
      types: filters.types,
      regionSlug: filters.region,
      q: filters.q,
      priceMin: filters.min,
      priceMax: filters.max,
      bedrooms: filters.quartos,
      parking: filters.vagas,
      areaMin: filters.area,
      amenities: filters.comod,
      launch: filters.launch,
      sort: filters.ordem,
      page: filters.page,
      perPage: filters.view === "mapa" ? 50 : 12,
    }),
    getAmenityOptions(),
  ]);

  const title = buildTitle(filters, result.regionName);
  const saved = toSaved(filters, result.regionName);
  const amenityLabel = (slug: string) => amenities.find((a) => a.slug === slug)?.label ?? slug;

  // chips removíveis dos filtros aplicados
  const chips: { label: string; href: string }[] = [];
  const without = (patch: Partial<UrlFilters>) => searchHref({ ...filters, ...patch, page: 1 }, basePath);
  if (filters.types.length > 1) filters.types.forEach((t) => chips.push({ label: typeLabel(t), href: without({ types: filters.types.filter((x) => x !== t) }) }));
  if (filters.region && result.regionName) chips.push({ label: result.regionName, href: without({ region: undefined }) });
  if (filters.q) chips.push({ label: `“${filters.q}”`, href: without({ q: undefined }) });
  if (filters.min) chips.push({ label: `A partir de ${formatBRLShort(filters.min)}`, href: without({ min: undefined }) });
  if (filters.max) chips.push({ label: `Até ${formatBRLShort(filters.max)}`, href: without({ max: undefined }) });
  if (filters.quartos) chips.push({ label: `${filters.quartos}+ quartos`, href: without({ quartos: undefined }) });
  if (filters.vagas) chips.push({ label: `${filters.vagas}+ vagas`, href: without({ vagas: undefined }) });
  if (filters.area) chips.push({ label: `A partir de ${filters.area} m²`, href: without({ area: undefined }) });
  filters.comod.forEach((c) => chips.push({ label: amenityLabel(c), href: without({ comod: filters.comod.filter((x) => x !== c) }) }));

  const crumbs = [
    { label: "Início", href: "/" },
    ...(filters.purpose ? [{ label: filters.purpose === "venda" ? "Comprar" : "Alugar", href: filters.purpose === "venda" ? "/comprar" : "/alugar" }] : []),
    ...(filters.types.length === 1 ? [{ label: PROPERTY_TYPES.find((t) => t.value === filters.types[0])!.pluralLabel, href: searchHref({ purpose: filters.purpose, types: filters.types }, basePath) }] : []),
    ...(result.regionName ? [{ label: result.regionName.split(",")[0]! }] : []),
  ];

  const bounds = boundsOf(result.items);

  return (
    <div className="mx-auto grid max-w-[1440px] gap-8 px-6 py-8 lg:grid-cols-[300px_1fr]">
      <div className="hidden lg:block">
        <FilterSidebar filters={filters} basePath={basePath} typeCounts={result.typeCounts} amenities={amenities} />
      </div>

      <div className="min-w-0">
        <Breadcrumb items={crumbs} />
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[1.75rem] font-bold tracking-tight md:text-[2rem]">{title}</h1>
            <p className="mt-1 text-muted">
              {formatNumber(result.total)} {result.total === 1 ? "imóvel encontrado" : "imóveis encontrados"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Modal trigger={<><Bell className="size-4" /> Salvar busca</>} title="Salvar busca e receber alertas" triggerVariant="secondary">
              <StateForm action={saveSearchAction} className="space-y-4">
                <input type="hidden" name="filters" value={JSON.stringify(saved)} />
                <p className="text-sm text-muted">{describeFilters(saved).join(" · ")}</p>
                <Field label="Nome da busca" htmlFor="save-name">
                  <Input id="save-name" name="name" defaultValue={suggestName(saved)} required minLength={3} maxLength={80} />
                </Field>
                <Field label="Quando avisar sobre imóveis novos" htmlFor="save-frequency">
                  <Select id="save-frequency" name="frequency" defaultValue="imediata">
                    {FREQUENCIES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="flex flex-wrap items-center gap-3">
                  <SubmitButton>Salvar busca</SubmitButton>
                  <Link href="/minha-conta/buscas-salvas" className="text-sm font-semibold text-amber-dark hover:underline">
                    Ver minhas buscas
                  </Link>
                </div>
              </StateForm>
            </Modal>
            <SortSelect filters={filters} basePath={basePath} />
            <div className="flex rounded-lg border border-line bg-white p-1" role="group" aria-label="Visualização">
              {([["grade", LayoutGrid, "Grade"], ["lista", List, "Lista"]] as const).map(([v, Icon, label]) => (
                <Link
                  key={v}
                  href={searchHref({ ...filters, view: v }, basePath)}
                  aria-label={label}
                  aria-current={filters.view === v ? "true" : undefined}
                  className={cn("grid size-9 place-items-center rounded-md", filters.view === v ? "bg-amber" : "hover:bg-paper")}
                >
                  <Icon className="size-5" />
                </Link>
              ))}
            </div>
            <ButtonLink href={searchHref({ ...filters, view: filters.view === "mapa" ? "grade" : "mapa", page: 1 }, basePath)} variant="secondary">
              <MapPin /> {filters.view === "mapa" ? "Ver lista" : "Ver no mapa"}
            </ButtonLink>
          </div>
        </div>

        {chips.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <Link key={c.label} href={c.href} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-amber bg-cream pr-2.5 pl-3.5 text-sm font-medium">
                {c.label} <X className="size-4" aria-label="remover" />
              </Link>
            ))}
            <Link href={searchHref({ purpose: filters.purpose }, basePath)} className="ml-1 text-sm text-info underline">
              Limpar tudo
            </Link>
          </div>
        )}

        {/* Filtros no mobile */}
        <details className="mt-5 lg:hidden">
          <summary className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold">Filtros</summary>
          <div className="mt-3">
            <FilterSidebar filters={filters} basePath={basePath} typeCounts={result.typeCounts} amenities={amenities} />
          </div>
        </details>

        <div className="mt-6">
          {result.items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Nenhum imóvel com esses filtros"
              action={<ButtonLink href={searchHref({ purpose: filters.purpose }, basePath)} variant="outline">Limpar filtros</ButtonLink>}
            >
              Tente ampliar a faixa de preço, remover comodidades ou buscar em bairros vizinhos.
            </EmptyState>
          ) : filters.view === "mapa" ? (
            <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
              {bounds ? (
                <MapEmbed lat={bounds.center.lat} lng={bounds.center.lng} bounds={bounds} marker={false} title="Mapa dos resultados" className="h-[640px]" />
              ) : (
                <EmptyState title="Sem localização">Os imóveis encontrados não têm coordenadas cadastradas.</EmptyState>
              )}
              <div className="max-h-[640px] space-y-4 overflow-y-auto pr-1">
                {result.items.map((p) => (
                  <PropertyCard key={p.id} p={p} variant="showcase" />
                ))}
              </div>
            </div>
          ) : (
            <div className={cn("grid gap-6", filters.view === "lista" ? "grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-3")}>
              {result.items.map((p) => (
                <PropertyCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </div>

        {filters.view !== "mapa" && (
          <div className="mt-10">
            <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(page) => searchHref({ ...filters, page }, basePath)} />
          </div>
        )}
      </div>
    </div>
  );
}

export function SearchSkeleton() {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-8 px-6 py-8 lg:grid-cols-[300px_1fr]">
      <div className="card hidden h-[720px] animate-pulse lg:block" />
      <div>
        <div className="h-10 w-2/3 animate-pulse rounded bg-white" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="card h-80 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
