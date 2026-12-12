import Link from "next/link";
import { KeyRound } from "lucide-react";
import { Card, EmptyState, PageHeader } from "@/components/ui/misc";
import { requireBroker } from "@/lib/session";
import { cn, formatBRL, formatDate } from "@/lib/utils";
import { APPLICATION_TABS, getBrokerApplications, type ApplicationTab } from "@/server/account";

export const metadata = { title: "Candidaturas de locação" };

export default async function Page({ searchParams }: PageProps<"/painel/candidaturas">) {
  const { broker } = await requireBroker();
  const sp = await searchParams;
  const tab = (APPLICATION_TABS.find((t) => t.value === sp.status)?.value ?? "em_analise") as ApplicationTab;
  const { rows, counts } = await getBrokerApplications(broker.id, tab);

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Candidaturas" }]}
        title="Candidaturas de locação"
        subtitle="Analise dados, documentos e propostas dos interessados nos seus imóveis para alugar."
      />
      <Card className="p-6">
        <nav aria-label="Filtrar por situação" className="mb-5 flex flex-wrap gap-2">
          {APPLICATION_TABS.map((t) => (
            <Link
              key={t.value}
              href={t.value === "em_analise" ? "/painel/candidaturas" : `/painel/candidaturas?status=${t.value}`}
              aria-current={t.value === tab ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm",
                t.value === tab ? "border-amber bg-cream font-semibold" : "border-line hover:bg-paper",
              )}
            >
              {t.label}
              <span className="text-xs text-muted">{counts[t.value] ?? 0}</span>
            </Link>
          ))}
        </nav>
        {rows.length === 0 ? (
          <EmptyState icon={KeyRound} title="Nenhuma candidatura aqui">
            Quando um interessado enviar dados e proposta para um imóvel seu de aluguel, ela aparece nesta lista.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line text-xs text-muted uppercase">
                <tr>
                  <th className="py-3 pr-4 font-semibold">Candidato</th>
                  <th className="py-3 pr-4 font-semibold">Imóvel</th>
                  <th className="py-3 pr-4 font-semibold">Proposta</th>
                  <th className="py-3 pr-4 font-semibold">Renda</th>
                  <th className="py-3 pr-4 font-semibold">Documentos</th>
                  <th className="py-3 pr-4 font-semibold">Enviada</th>
                  <th className="py-3 font-semibold"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3.5 pr-4 font-semibold">{r.fullName ?? "—"}</td>
                    <td className="py-3.5 pr-4">
                      <span className="block max-w-56 truncate">{r.title}</span>
                      <span className="text-xs text-muted">#{r.code} · {formatBRL(r.price)}/mês</span>
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">{r.proposedRent ? formatBRL(r.proposedRent) : "—"}</td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      {r.income ? formatBRL(r.income) : "—"}
                      {r.income && r.proposedRent ? <span className="block text-xs text-muted">{(r.income / r.proposedRent).toFixed(1).replace(".", ",")}× o aluguel</span> : null}
                    </td>
                    <td className="py-3.5 pr-4">{r.docs} de 3</td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">{r.submittedAt ? formatDate(r.submittedAt) : "—"}</td>
                    <td className="py-3.5 text-right">
                      <Link href={`/painel/candidaturas/${r.id}`} className="font-semibold text-amber-dark hover:underline">
                        Analisar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
