import Link from "next/link";
import { Building2, Flag, Home, UserCheck, Users } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader, Kpi, PageHeader } from "@/components/ui/misc";
import { timeAgo } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { formatDateTime, formatNumber } from "@/lib/utils";
import { getAdminDashboard } from "@/server/admin";

export const metadata = { title: "Painel do admin" };

const ACTION = { aprovar: "Aprovou", recusar: "Recusou", correcao: "Pediu correção em", suspender: "Suspendeu" } as const;

export default async function Page() {
  await requireAdmin();
  const d = await getAdminDashboard();
  const now = d.now;
  return (
    <>
      <PageHeader title="Painel" subtitle="Fila de moderação, credenciamento e movimento do portal." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi icon={Building2} label="Aguardando moderação" value={d.badges.pending} hint={d.badges.pending ? "na fila" : undefined} hintTone="amber" />
        <Kpi icon={UserCheck} label="CRECI pendentes" value={d.badges.brokers} />
        <Kpi icon={Flag} label="Denúncias abertas" value={d.badges.reports} />
        <Kpi icon={Home} label="Anúncios publicados" value={formatNumber(d.published)} />
        <Kpi icon={Users} label="Contatos (30 dias)" value={formatNumber(d.leads30)} hint={`${d.users30} cadastros`} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="p-6">
          <CardHeader title="Mais antigos na fila" action={<Link href="/admin/anuncios" className="text-sm font-semibold text-amber-dark hover:underline">Abrir moderação</Link>} />
          {d.oldest.length ? (
            <ul className="mt-3 divide-y divide-line">
              {d.oldest.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/anuncios?id=${p.id}`} className="flex items-center justify-between gap-4 py-3 hover:bg-paper/60">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{p.title}</span>
                      <span className="text-sm text-muted">
                        #{p.code} · {p.broker}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-amber-dark">{p.submittedAt ? timeAgo(p.submittedAt, now) : "—"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">Fila vazia. Nenhum anúncio aguardando.</p>
          )}
        </Card>
        <Card className="p-6">
          <CardHeader title="Últimas decisões" />
          {d.events.length ? (
            <ul className="mt-3 divide-y divide-line text-sm">
              {d.events.map((e) => (
                <li key={e.id} className="py-3">
                  <p>
                    <b>{e.admin ?? "Admin"}</b> {ACTION[e.action].toLowerCase()} <b>#{e.code}</b> {e.title}
                  </p>
                  {e.reason && <p className="truncate text-muted">“{e.reason}”</p>}
                  <p className="text-xs text-muted">{formatDateTime(e.createdAt)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">Nenhuma decisão registrada ainda.</p>
          )}
        </Card>
      </div>
      {d.badges.brokers > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-cream p-5">
          <p className="text-sm">
            <b>{d.badges.brokers} corretor(es)</b> aguardam validação do CRECI. Os anúncios deles só podem ser aprovados depois disso.
          </p>
          <ButtonLink href="/admin/corretores" variant="dark">
            Validar CRECI
          </ButtonLink>
        </div>
      )}
    </>
  );
}
