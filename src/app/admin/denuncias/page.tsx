import Link from "next/link";
import { Flag } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Card, EmptyState, PageHeader } from "@/components/ui/misc";
import { requireAdmin } from "@/lib/session";
import { cn, formatDateTime } from "@/lib/utils";
import { getReports } from "@/server/admin";
import { resolveReportAction } from "@/server/admin-actions";

export const metadata = { title: "Denúncias" };

export default async function Page({ searchParams }: PageProps<"/admin/denuncias">) {
  await requireAdmin();
  const sp = await searchParams;
  const all = sp.todas === "1";
  const reports = await getReports(all);
  return (
    <>
      <PageHeader title="Denúncias" subtitle="Enviadas por visitantes na página do imóvel. Suspender ou aprovar o anúncio na moderação arquiva as denúncias dele." />
      <nav className="mb-5 flex gap-2" aria-label="Filtro">
        {[
          ["Abertas", "/admin/denuncias", !all],
          ["Todas", "/admin/denuncias?todas=1", all],
        ].map(([label, href, on]) => (
          <Link key={String(label)} href={String(href)} className={cn("rounded-full border px-3.5 py-1.5 text-sm", on ? "border-amber bg-cream font-semibold" : "border-line bg-white")}>
            {label}
          </Link>
        ))}
      </nav>
      <Card className="p-0">
        {reports.length ? (
          <ul className="divide-y divide-line">
            {reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="font-semibold">{r.reason}</p>
                  <p className="text-sm text-muted">
                    <Link href={`/admin/anuncios?id=${r.propertyId}`} className="font-semibold text-ink hover:underline">
                      #{r.code} {r.title}
                    </Link>{" "}
                    <StatusBadge status={r.status} /> · {formatDateTime(r.createdAt)}
                    {r.reporterEmail ? ` · ${r.reporterEmail}` : " · anônima"}
                  </p>
                </div>
                {r.resolvedAt ? (
                  <span className="text-sm text-muted">Arquivada em {formatDateTime(r.resolvedAt)}</span>
                ) : (
                  <div className="flex gap-2">
                    <Link href={`/admin/anuncios?id=${r.propertyId}`} className="inline-flex h-9 items-center rounded-lg border border-line px-3 text-sm font-semibold hover:bg-paper">
                      Analisar anúncio
                    </Link>
                    <form action={resolveReportAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="inline-flex h-9 items-center rounded-lg px-3 text-sm text-muted hover:bg-paper hover:text-ink">
                        Arquivar
                      </button>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-6">
            <EmptyState icon={Flag} title="Nenhuma denúncia">{all ? "Ainda não houve denúncias." : "Nenhuma denúncia aberta."}</EmptyState>
          </div>
        )}
      </Card>
    </>
  );
}
