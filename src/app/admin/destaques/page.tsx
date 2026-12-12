import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, EmptyState, PageHeader } from "@/components/ui/misc";
import { propertyHref } from "@/lib/catalog";
import { requireAdmin } from "@/lib/session";
import { formatBRL } from "@/lib/utils";
import { getFeaturedAdmin } from "@/server/admin";
import { featuredAction } from "@/server/admin-actions";

export const metadata = { title: "Destaques da semana" };

function Thumb({ src }: { src: string | null }) {
  return (
    <span className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-paper">
      {src && <Image src={src} alt="" fill sizes="64px" className="object-cover" />}
    </span>
  );
}

function OpButton({ id, op, label, children, danger }: { id: string; op: string; label: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <form action={featuredAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      <button type="submit" aria-label={label} title={label} className={`grid size-9 place-items-center rounded-lg hover:bg-paper ${danger ? "text-danger" : ""}`}>
        {children}
      </button>
    </form>
  );
}

export default async function Page({ searchParams }: PageProps<"/admin/destaques">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.slice(0, 80) ?? "";
  const { featured, candidates } = await getFeaturedAdmin(q);
  const live = featured.filter((f) => f.status === "publicado");

  return (
    <>
      <PageHeader title="Destaques da semana" subtitle="Curadoria do carrossel da home. Só anúncios publicados aparecem; os 8 primeiros entram no carrossel." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-lg font-bold">No carrossel ({Math.min(live.length, 8)} de 8)</h2>
          {featured.length ? (
            <ol className="mt-4 divide-y divide-line">
              {featured.map((f, i) => (
                <li key={f.id} className="flex items-center gap-3 py-3">
                  <span className="w-6 text-center text-sm font-bold text-muted">{i + 1}</span>
                  <Thumb src={f.cover} />
                  <span className="min-w-0 flex-1 text-sm">
                    <Link href={propertyHref(f)} target="_blank" className="block truncate font-semibold hover:underline">
                      {f.title}
                    </Link>
                    <span className="text-muted">
                      #{f.code} · {f.neighborhood} · {formatBRL(f.price)} · {f.broker}
                    </span>
                    {f.status !== "publicado" && <Badge tone="danger" className="ml-2">Fora do ar: não aparece</Badge>}
                    {i >= 8 && f.status === "publicado" && <Badge tone="neutral" className="ml-2">Reserva</Badge>}
                  </span>
                  <OpButton id={f.id} op="subir" label="Subir">
                    <ArrowUp className="size-4" />
                  </OpButton>
                  <OpButton id={f.id} op="descer" label="Descer">
                    <ArrowDown className="size-4" />
                  </OpButton>
                  <OpButton id={f.id} op="remover" label="Remover do carrossel" danger>
                    <Trash2 className="size-4" />
                  </OpButton>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-muted">Nenhum destaque. A home mostra “Semana sem destaques” no lugar do carrossel.</p>
          )}
        </Card>
        <Card className="p-6">
          <h2 className="text-lg font-bold">Adicionar</h2>
          <p className="text-sm text-muted">Pedidos de destaque dos corretores aparecem primeiro, depois os de melhor qualidade.</p>
          <form action="/admin/destaques" className="relative mt-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input name="q" defaultValue={q} placeholder="Título, bairro ou código" aria-label="Buscar anúncios publicados" className="h-10 w-full rounded-lg border border-hairline pr-3 pl-9 text-sm focus:border-amber focus:outline-none" />
          </form>
          {candidates.length ? (
            <ul className="mt-3 divide-y divide-line">
              {candidates.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-3">
                  <Thumb src={c.cover} />
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-semibold">{c.title}</span>
                    <span className="text-muted">
                      #{c.code} · {c.neighborhood} · qualidade {c.quality}%
                    </span>
                    {c.requested && <Badge tone="amber" className="ml-2">Pediu destaque</Badge>}
                  </span>
                  <OpButton id={c.id} op="adicionar" label="Adicionar ao carrossel">
                    <Plus className="size-4" />
                  </OpButton>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState title="Nenhum anúncio disponível">{q ? "Nada encontrado com essa busca." : "Todos os publicados já estão no carrossel."}</EmptyState>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
