import Link from "next/link";
import { FileText, Plus, Search } from "lucide-react";
import { ListingTable } from "@/components/broker/listing-table";
import { ButtonLink } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Pagination } from "@/components/ui/misc";
import { requireBroker } from "@/lib/session";
import { cn } from "@/lib/utils";
import { LISTING_TABS, getMyListings, type ListingTab } from "@/server/broker";

export const metadata = { title: "Meus anúncios" };

export default async function Page({ searchParams }: PageProps<"/painel/anuncios">) {
  const { broker } = await requireBroker();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const tab = (LISTING_TABS.find((t) => t.key === one(sp.status))?.key ?? "todos") as ListingTab;
  const q = one(sp.q)?.slice(0, 80) ?? "";
  const page = Math.max(1, Number(one(sp.p)) || 1);
  const data = await getMyListings(broker.id, { tab, q, page });

  const href = (o: { tab?: string; p?: number }) => {
    const u = new URLSearchParams();
    const t = o.tab ?? tab;
    if (t !== "todos") u.set("status", t);
    if (q) u.set("q", q);
    if (o.p && o.p > 1) u.set("p", String(o.p));
    const s = u.toString();
    return `/painel/anuncios${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Meus anúncios" }]}
        title="Meus anúncios"
        subtitle="Acompanhe status, desempenho e pendências de cada imóvel."
        actions={
          <ButtonLink href="/painel/anuncios/novo">
            <Plus className="size-5" /> Novo anúncio
          </ButtonLink>
        }
      />

      <Card className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Filtrar por status" className="flex flex-wrap gap-2">
            {LISTING_TABS.map((t) => (
              <Link
                key={t.key}
                href={href({ tab: t.key })}
                aria-current={t.key === tab ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm",
                  t.key === tab ? "border-amber bg-cream font-semibold" : "border-line hover:bg-paper",
                )}
              >
                {t.label}
                <span className="text-xs text-muted">{data.tabCounts[t.key]}</span>
              </Link>
            ))}
          </nav>
          <form className="relative w-full max-w-xs" action="/painel/anuncios">
            {tab !== "todos" && <input type="hidden" name="status" value={tab} />}
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Título, bairro ou código"
              aria-label="Buscar nos meus anúncios"
              className="h-10 w-full rounded-lg border border-hairline pr-3 pl-9 text-sm focus:border-amber focus:outline-none"
            />
          </form>
        </div>

        {data.items.length ? (
          <>
            <ListingTable items={data.items} />
            <div className="mt-6">
              <Pagination page={data.page} totalPages={data.totalPages} hrefFor={(p) => href({ p })} />
            </div>
          </>
        ) : (
          <EmptyState
            icon={FileText}
            title={q ? "Nenhum anúncio encontrado" : "Nada por aqui"}
            action={q ? <ButtonLink href={href({})} variant="outline">Limpar busca</ButtonLink> : undefined}
          >
            {q ? `Nenhum resultado para “${q}”.` : "Não há anúncios com esse status."}
          </EmptyState>
        )}
      </Card>
    </>
  );
}
