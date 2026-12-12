import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CalendarDays, Heart, KeyRound, MessageSquare, Search } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader, EmptyState, Kpi, PageHeader } from "@/components/ui/misc";
import { timeAgo } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { requireUser } from "@/lib/session";
import { getOverview } from "@/server/account";
import { readNotificationsAction } from "@/server/account-actions";

export const metadata: Metadata = { title: "Minha conta" };

export default async function Page() {
  const user = await requireUser();
  const data = await getOverview(user);
  const unread = data.notifications.filter((n) => !n.readAt);
  const first = (user.name ?? "").split(" ")[0];

  return (
    <>
      <PageHeader
        title={`Olá, ${first}`}
        subtitle="Acompanhe suas buscas, visitas, conversas e candidaturas."
        actions={<ButtonLink href="/busca">Buscar imóveis</ButtonLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/minha-conta/buscas-salvas" className="rounded-[var(--radius-card)] focus-visible:ring-2 focus-visible:ring-amber">
          <Kpi label="Buscas salvas" value={data.counts.searches} icon={Search} />
        </Link>
        <Link href="/minha-conta/favoritos" className="rounded-[var(--radius-card)] focus-visible:ring-2 focus-visible:ring-amber">
          <Kpi label="Favoritos" value={data.counts.favorites} icon={Heart} />
        </Link>
        <Link href="/minha-conta/visitas" className="rounded-[var(--radius-card)] focus-visible:ring-2 focus-visible:ring-amber">
          <Kpi label="Próximas visitas" value={data.counts.visits} icon={CalendarDays} />
        </Link>
        <Link href="/minha-conta/mensagens" className="rounded-[var(--radius-card)] focus-visible:ring-2 focus-visible:ring-amber">
          <Kpi label="Mensagens não lidas" value={data.counts.messages} icon={MessageSquare} hint={data.counts.messages ? "responda" : undefined} hintTone="amber" />
        </Link>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card className="p-6">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                Notificações {unread.length > 0 && <span className="rounded-full bg-amber px-2 py-0.5 text-xs font-bold">{unread.length}</span>}
              </span>
            }
            action={
              unread.length > 0 && (
                <form action={readNotificationsAction}>
                  <Button variant="link" size="sm" type="submit">Marcar como lidas</Button>
                </form>
              )
            }
          />
          {data.notifications.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Nenhuma notificação ainda. Salve uma busca para receber imóveis novos.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {data.notifications.map((n) => (
                <li key={n.id} className="flex gap-3 py-3">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-line" : "bg-amber")} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm", !n.readAt && "font-semibold")}>
                      {n.href ? <Link href={n.href} className="hover:underline">{n.title}</Link> : n.title}
                      {!n.readAt && <span className="sr-only"> (não lida)</span>}
                    </p>
                    {n.body && <p className="mt-0.5 line-clamp-2 text-sm whitespace-pre-line text-muted">{n.body}</p>}
                  </div>
                  <span className="shrink-0 text-xs text-muted">{timeAgo(n.createdAt, data.now)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <CardHeader title="Minha locação" action={<Link href="/minha-conta/locacao" className="text-sm font-semibold text-amber-dark hover:underline">Ver todas</Link>} />
          {data.applications.length === 0 ? (
            <EmptyState icon={KeyRound} title="Nenhuma candidatura">
              Encontrou um imóvel para alugar? Use “Quero alugar” no anúncio para enviar seus dados e a proposta.
            </EmptyState>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.applications.map((a) => (
                <li key={a.id}>
                  <Link href={`/minha-conta/locacao/${a.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3 hover:bg-paper">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{a.title}</span>
                      <span className="text-xs text-muted">{a.status === "rascunho" ? `Etapa ${a.step} de 3` : "Proposta enviada"}</span>
                    </span>
                    <StatusBadge status={`app_${a.status}`} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 flex items-center gap-2 text-xs text-muted">
            <Bell className="size-4" /> Avisos chegam aqui e por e-mail, conforme suas preferências em Meu perfil.
          </p>
        </Card>
      </div>
    </>
  );
}
