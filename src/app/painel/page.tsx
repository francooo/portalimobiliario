import Link from "next/link";
import { Eye, Home, MessageSquare, Plus, Users } from "lucide-react";
import { ViewsChart } from "@/components/broker/views-chart";
import { ListingTable } from "@/components/broker/listing-table";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Avatar, Card, CardHeader, EmptyState, Kpi, PageHeader } from "@/components/ui/misc";
import { typeLabel } from "@/lib/catalog";
import { timeAgo } from "@/lib/dates";
import { requireBroker } from "@/lib/session";
import { TIMEZONE, formatNumber } from "@/lib/utils";
import { getDashboard } from "@/server/broker";

export const metadata = { title: "Visão geral" };

const delta = (v: number | null) => (v === null ? undefined : `${v > 0 ? "+" : ""}${v}%`);

export default async function Page({ searchParams }: PageProps<"/painel">) {
  const { user, broker } = await requireBroker();
  const sp = await searchParams;
  const d = await getDashboard(broker.id);
  const now = d.now;
  const month = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: TIMEZONE }).format(now);
  const first = (user.name ?? broker.displayName).split(" ")[0];

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Visão geral" }]}
        title={`Olá, ${first}`}
        subtitle={`Resumo dos seus anúncios em ${month}.`}
        actions={
          <ButtonLink href="/painel/anuncios/novo" size="lg">
            <Plus className="size-5" /> Novo anúncio
          </ButtonLink>
        }
      />

      {sp.bemvindo && (
        <div className="mb-6 rounded-[var(--radius-card)] border border-hairline bg-cream p-4 text-sm">
          <b>Cadastro recebido.</b> Seu CRECI está em validação pela equipe AF. Você já pode preparar anúncios; eles vão ao ar
          depois da validação e da moderação.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Home} label="Anúncios ativos" value={formatNumber(d.active)} delta={d.activeNew ? `+${d.activeNew}` : undefined} />
        <Kpi icon={Eye} label="Visualizações (30 dias)" value={formatNumber(d.views30)} hint={delta(d.viewsDelta)} hintTone={d.viewsDelta !== null && d.viewsDelta < 0 ? "amber" : "success"} />
        <Kpi icon={Users} label="Contatos recebidos (30 dias)" value={formatNumber(d.leads30)} hint={delta(d.leadsDelta)} hintTone={d.leadsDelta !== null && d.leadsDelta < 0 ? "amber" : "success"} />
        <Kpi icon={MessageSquare} label="Taxa de resposta" value={d.responseRate === null ? "—" : `${d.responseRate}%`} hint={d.responseRate === null ? "sem contatos" : undefined} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card className="p-6">
          <CardHeader title="Visualizações nos últimos 30 dias" className="mb-4" />
          <ViewsChart data={d.chart} />
        </Card>
        <Card className="p-6">
          <CardHeader title="Leads recentes" action={<Link href="/painel/leads" className="text-sm font-semibold text-amber-dark hover:underline">Ver todos</Link>} />
          {d.recent.length ? (
            <ul className="mt-3 divide-y divide-line">
              {d.recent.map((l) => (
                <li key={l.id}>
                  <Link href={`/painel/leads?lead=${l.id}`} className="flex items-center gap-3 py-3 hover:bg-paper/60">
                    <Avatar name={l.name} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{l.name}</span>
                      <span className="block truncate text-sm text-muted">
                        {l.type ? typeLabel(l.type) : "Contato direto"}
                        {l.neighborhood ? ` · ${l.neighborhood}` : ""}
                      </span>
                    </span>
                    <span className="text-xs whitespace-nowrap text-muted">{timeAgo(l.createdAt, now)}</span>
                    <StatusBadge status={l.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-muted">Os contatos feitos nos seus anúncios aparecem aqui.</p>
          )}
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <CardHeader
          title="Meus anúncios"
          className="mb-4"
          action={<Link href="/painel/anuncios" className="text-sm font-semibold text-amber-dark hover:underline">Ver todos os anúncios</Link>}
        />
        {d.listings.length ? (
          <ListingTable items={d.listings} />
        ) : (
          <EmptyState icon={Home} title="Você ainda não tem anúncios" action={<ButtonLink href="/painel/anuncios/novo">Cadastrar o primeiro</ButtonLink>}>
            Anúncios completos, com 10 fotos ou mais, recebem mais contatos.
          </EmptyState>
        )}
      </Card>
    </>
  );
}
