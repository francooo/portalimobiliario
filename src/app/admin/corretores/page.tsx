import Link from "next/link";
import { Search } from "lucide-react";
import { BrokerAdminForm } from "@/components/admin/broker-admin-form";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader, Pagination } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/session";
import { cn, formatDate } from "@/lib/utils";
import { BROKER_TABS, getBrokersAdmin, type BrokerTab } from "@/server/admin";

export const metadata = { title: "Corretores" };

const CRECI = {
  pendente: { label: "Pendente", tone: "cream" },
  validado: { label: "Validado", tone: "success" },
  recusado: { label: "Recusado", tone: "danger" },
} as const;

export default async function Page({ searchParams }: PageProps<"/admin/corretores">) {
  await requireAdmin();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const tab = (BROKER_TABS.find((t) => t.key === one(sp.aba))?.key ?? "pendentes") as BrokerTab;
  const q = one(sp.q)?.slice(0, 80) ?? "";
  const page = Math.max(1, Number(one(sp.p)) || 1);
  const data = await getBrokersAdmin({ tab, q, page });

  const href = (o: { aba?: string; p?: number }) => {
    const u = new URLSearchParams();
    const a = o.aba ?? tab;
    if (a !== "pendentes") u.set("aba", a);
    if (q) u.set("q", q);
    if (o.p && o.p > 1) u.set("p", String(o.p));
    const str = u.toString();
    return `/admin/corretores${str ? `?${str}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Corretores"
        subtitle="Valide o CRECI antes de liberar publicações. Confira o número no conselho regional (CRECI) da UF."
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Filtrar corretores" className="flex flex-wrap gap-2">
          {BROKER_TABS.map((t) => (
            <Link
              key={t.key}
              href={href({ aba: t.key })}
              aria-current={t.key === tab ? "page" : undefined}
              className={cn("inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm", t.key === tab ? "border-amber bg-cream font-semibold" : "border-line bg-white hover:bg-paper")}
            >
              {t.label} <span className="text-xs text-muted">{data.tabCounts[t.key]}</span>
            </Link>
          ))}
        </nav>
        <form action="/admin/corretores" className="relative w-full max-w-sm">
          {tab !== "pendentes" && <input type="hidden" name="aba" value={tab} />}
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input name="q" defaultValue={q} placeholder="Nome, e-mail, imobiliária ou CRECI" aria-label="Buscar corretores" className="h-10 w-full rounded-lg border border-hairline bg-white pr-3 pl-9 text-sm focus:border-amber focus:outline-none" />
        </form>
      </div>

      <div className="card overflow-x-auto">
        {data.items.length ? (
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="px-4 py-3 font-semibold">Corretor</th>
                <th className="px-4 py-3 font-semibold">CRECI</th>
                <th className="px-4 py-3 font-semibold">Contato</th>
                <th className="px-4 py-3 text-right font-semibold">Publicados</th>
                <th className="px-4 py-3 text-right font-semibold">Regiões</th>
                <th className="px-4 py-3 font-semibold">Cadastro</th>
                <th className="px-4 py-3 text-right font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((b) => (
                <tr key={b.id} className="border-b border-line align-top last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/corretores/${b.slug}`} target="_blank" className="font-semibold hover:underline">
                      {b.name}
                    </Link>
                    <span className="block text-muted">{b.displayName}{b.agency && b.agency !== b.displayName ? ` · ${b.agency}` : ""}</span>
                    {b.userStatus === "bloqueado" && <Badge tone="danger" className="mt-1">Bloqueado</Badge>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-semibold">
                      {b.creci}-{b.creciUf}
                    </span>
                    <Badge tone={CRECI[b.creciStatus].tone}>{CRECI[b.creciStatus].label}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block break-all">{b.email}</span>
                    <span className="text-muted">{b.phone ?? "—"}</span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{b.listings}</td>
                  <td className={cn("px-4 py-3 text-right tabular-nums", b.regions === 0 && "font-semibold text-danger")}>{b.regions}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <BrokerAdminForm key={b.id} brokerId={b.id} creciStatus={b.creciStatus} blocked={b.userStatus === "bloqueado"} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-6">
            <EmptyState title="Nenhum corretor aqui">{q ? `Nada encontrado para “${q}”.` : "Nenhum corretor nesta situação."}</EmptyState>
          </div>
        )}
        {data.totalPages > 1 && (
          <div className="border-t border-line px-4 py-3">
            <Pagination page={page} totalPages={data.totalPages} hrefFor={(p) => href({ p })} />
          </div>
        )}
      </div>
    </>
  );
}
