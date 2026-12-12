import Image from "next/image";
import Link from "next/link";
import { after } from "next/server";
import { Download, MessageSquare, Search } from "lucide-react";
import { and, desc, eq, isNull } from "drizzle-orm";
import { LeadStatusForm, MessageComposer, NewLeadDialog, ScheduleVisitDialog } from "@/components/broker/lead-forms";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Avatar, EmptyState, Kpi, PageHeader } from "@/components/ui/misc";
import { db, schema as s } from "@/db";
import { propertyHref, typeLabel } from "@/lib/catalog";
import { fmtDay, spDayKey, spTime } from "@/lib/dates";
import { requireBroker } from "@/lib/session";
import { cn, formatBRL, formatDateTime } from "@/lib/utils";
import { LEAD_FILTERS, getInbox, getLeadKpis, getLeadThread, type LeadFilter } from "@/server/broker";

export const metadata = { title: "Leads e mensagens" };

const SOURCE: Record<string, string> = { formulario_anuncio: "formulário do anúncio", agendamento: "pedido de visita", manual: "cadastro manual", estimativa_proprietario: "estimativa para proprietário" };

export default async function Page({ searchParams }: PageProps<"/painel/leads">) {
  const { broker } = await requireBroker();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const filter = (LEAD_FILTERS.find((f) => f.key === one(sp.f))?.key ?? "todos") as LeadFilter;
  const q = one(sp.q)?.slice(0, 80) ?? "";

  const [kpis, inbox, myProps] = await Promise.all([
    getLeadKpis(broker.id),
    getInbox(broker.id, filter, q),
    db
      .select({ id: s.properties.id, code: s.properties.code, title: s.properties.title })
      .from(s.properties)
      .where(eq(s.properties.brokerId, broker.id))
      .orderBy(desc(s.properties.updatedAt))
      .limit(100),
  ]);
  const selectedId = one(sp.lead) ?? inbox[0]?.id;
  const thread = selectedId && /^[0-9a-f-]{36}$/i.test(selectedId) ? await getLeadThread(broker.id, selectedId) : null;

  if (thread) {
    after(() =>
      db
        .update(s.messages)
        .set({ readAt: new Date() })
        .where(and(eq(s.messages.leadId, thread.lead.id), eq(s.messages.fromBroker, false), isNull(s.messages.readAt))),
    );
  }

  const href = (o: { f?: string; lead?: string }) => {
    const u = new URLSearchParams();
    const f = o.f ?? filter;
    if (f !== "todos") u.set("f", f);
    if (q) u.set("q", q);
    if (o.lead) u.set("lead", o.lead);
    const str = u.toString();
    return `/painel/leads${str ? `?${str}` : ""}`;
  };
  const today = spDayKey(new Date());
  const newCount = inbox.filter((i) => i.status === "novo").length;

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Leads e mensagens" }]}
        title="Leads e mensagens"
        subtitle="Converse com interessados e acompanhe cada oportunidade."
        actions={
          <>
            <ButtonLink href="/painel/leads/exportar" variant="outline" prefetch={false}>
              <Download className="size-5" /> Exportar lista
            </ButtonLink>
            <NewLeadDialog properties={myProps.map((p) => ({ id: p.id, label: `#${p.code} · ${p.title}` }))} />
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Novos contatos" value={kpis.novos} hint={kpis.hoje ? `+${kpis.hoje} hoje` : undefined} hintTone="success" />
        <Kpi label="Aguardando resposta" value={kpis.aguardando} hint={kpis.aguardando ? "prioridade" : undefined} hintTone="amber" />
        <Kpi label="Visitas marcadas" value={kpis.visitas} hint="esta semana" hintTone="success" />
        <Kpi label="Tempo médio de resposta" value={kpis.resposta === null ? "—" : kpis.resposta < 60 ? `${kpis.resposta} min` : `${Math.round(kpis.resposta / 60)} h`} hint="30 dias" />
      </div>

      <div className="card mt-6 grid overflow-hidden lg:grid-cols-[320px_1fr] 2xl:grid-cols-[320px_1fr_300px]">
        {/* ---------- Caixa de entrada ---------- */}
        <section aria-label="Caixa de entrada" className="border-b border-line lg:border-r lg:border-b-0">
          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Caixa de entrada</h2>
              {newCount > 0 && <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-bold text-amber-dark">{newCount} novos</span>}
            </div>
            <form className="relative" action="/painel/leads">
              {filter !== "todos" && <input type="hidden" name="f" value={filter} />}
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input name="q" defaultValue={q} placeholder="Buscar nome, imóvel ou bairro" aria-label="Buscar leads" className="h-10 w-full rounded-lg border border-hairline pr-3 pl-9 text-sm focus:border-amber focus:outline-none" />
            </form>
            <nav aria-label="Filtrar leads" className="flex flex-wrap gap-2">
              {LEAD_FILTERS.map((f) => (
                <Link
                  key={f.key}
                  href={href({ f: f.key })}
                  aria-current={f.key === filter ? "page" : undefined}
                  className={cn("rounded-full px-3 py-1 text-sm", f.key === filter ? "bg-cream font-semibold" : "bg-paper hover:bg-line")}
                >
                  {f.label}
                </Link>
              ))}
            </nav>
          </div>
          <ul className="max-h-[640px] overflow-y-auto">
            {inbox.map((l) => {
              const active = l.id === thread?.lead.id;
              const k = spDayKey(l.lastMessageAt);
              return (
                <li key={l.id}>
                  <Link
                    href={href({ lead: l.id })}
                    aria-current={active ? "true" : undefined}
                    className={cn("flex gap-3 border-t border-line px-5 py-4", active ? "border-l-[3px] border-l-amber bg-cream/60" : "hover:bg-paper")}
                  >
                    <Avatar name={l.name} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold">{l.name}</span>
                        <span className="shrink-0 text-xs text-muted">{k === today ? spTime(l.lastMessageAt) : fmtDay(k, { day: "2-digit", month: "2-digit" })}</span>
                      </span>
                      <span className="block truncate text-sm text-muted">{l.snippet ?? "Sem mensagens"}</span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-amber-dark">
                          {l.propertyType ? `${typeLabel(l.propertyType)} · ${l.neighborhood}` : "Contato direto"}
                        </span>
                        {l.unread > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-amber px-1 text-xs font-bold">{l.unread}</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
            {inbox.length === 0 && <li className="border-t border-line px-5 py-10 text-center text-sm text-muted">Nenhum lead encontrado.</li>}
          </ul>
        </section>

        {/* ---------- Conversa ---------- */}
        {thread ? (
          <>
            <section aria-label={`Conversa com ${thread.lead.name}`} className="flex min-h-[560px] flex-col">
              <header className="flex items-center gap-3 border-b border-line px-6 py-4">
                <Avatar name={thread.lead.name} size={40} />
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold">
                    {thread.lead.name} <StatusBadge status={thread.lead.status} />
                  </p>
                  <p className="truncate text-sm text-muted">
                    {thread.property ? `Interessado(a) em ${thread.property.title} · ${thread.property.neighborhood}` : "Contato sem imóvel vinculado"}
                  </p>
                </div>
              </header>
              <ol className="flex-1 space-y-4 overflow-y-auto bg-paper/60 px-6 py-6">
                {thread.messages.map((m, i) => {
                  const k = spDayKey(m.createdAt);
                  const prev = thread.messages[i - 1];
                  return (
                    <li key={m.id}>
                      {(!prev || spDayKey(prev.createdAt) !== k) && (
                        <p className="mb-4 text-center text-xs font-semibold tracking-wide text-muted uppercase">
                          {k === today ? "Hoje" : fmtDay(k, { weekday: "long", day: "numeric", month: "long" })}
                        </p>
                      )}
                      <div className={cn("max-w-[80%] rounded-xl px-4 py-3 text-sm", m.fromBroker ? "ml-auto bg-cream" : "bg-white shadow-[var(--shadow-card)]")}>
                        <p className="whitespace-pre-wrap">{m.body}</p>
                        <p className="mt-1 text-right text-[11px] text-muted">
                          {spTime(m.createdAt)}
                          {m.fromBroker ? " · Enviada" : ""}
                        </p>
                      </div>
                    </li>
                  );
                })}
                {thread.messages.length === 0 && <li className="text-center text-sm text-muted">Nenhuma mensagem ainda. Comece a conversa.</li>}
              </ol>
              <div className="space-y-2 border-t border-line p-4">
                <p className="text-xs text-muted">
                  Canal de origem: {SOURCE[thread.lead.source] ?? thread.lead.source}
                  {thread.lead.firstResponseAt &&
                    ` · Resposta inicial em ${Math.max(1, Math.round((thread.lead.firstResponseAt.getTime() - thread.lead.createdAt.getTime()) / 60000))} min`}
                </p>
                <MessageComposer key={thread.lead.id} leadId={thread.lead.id} />
              </div>
            </section>

            {/* ---------- Perfil ---------- */}
            <aside aria-label="Perfil do contato" className="space-y-5 border-t border-line p-5 lg:col-span-2 2xl:col-span-1 2xl:border-t-0 2xl:border-l">
              <div className="text-center">
                <Avatar name={thread.lead.name} size={56} className="mx-auto" />
                <p className="mt-2 font-semibold">{thread.lead.name}</p>
                <p className="text-xs text-muted">Contato desde {formatDateTime(thread.lead.createdAt)}</p>
              </div>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-muted">Telefone</dt>
                  <dd className="font-semibold">{thread.lead.phone ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">E-mail</dt>
                  <dd className="font-semibold break-all">{thread.lead.email}</dd>
                </div>
                {thread.nextVisit && (
                  <div>
                    <dt className="text-xs text-muted">Próxima visita</dt>
                    <dd className="flex items-center gap-2 font-semibold">
                      <Link href={`/painel/agenda?dia=${spDayKey(thread.nextVisit.startsAt)}&visita=${thread.nextVisit.id}`} className="hover:underline">
                        {formatDateTime(thread.nextVisit.startsAt)}
                      </Link>
                      <StatusBadge status={thread.nextVisit.status} />
                    </dd>
                  </div>
                )}
              </dl>
              {thread.property && (
                <div className="border-t border-line pt-4">
                  <p className="mb-2 text-sm font-bold">Imóvel de interesse</p>
                  <Link href={propertyHref(thread.property)} target="_blank" className="flex gap-3">
                    <span className="relative block h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-paper">
                      {thread.property.cover && <Image src={thread.property.cover} alt="" fill sizes="80px" className="object-cover" />}
                    </span>
                    <span className="min-w-0 text-sm">
                      <span className="block truncate font-semibold">{thread.property.title}</span>
                      <span className="block text-xs text-muted">
                        {thread.property.neighborhood} · {thread.property.city}
                      </span>
                      <span className="block font-semibold">{formatBRL(thread.property.price)}</span>
                    </span>
                  </Link>
                </div>
              )}
              <div className="space-y-3 border-t border-line pt-4">
                {thread.property && <ScheduleVisitDialog key={thread.lead.id} leadId={thread.lead.id} />}
                <LeadStatusForm key={thread.lead.id} leadId={thread.lead.id} status={thread.lead.status} nextAction={thread.lead.nextAction} />
              </div>
            </aside>
          </>
        ) : (
          <div className="p-8 2xl:col-span-2">
            <EmptyState icon={MessageSquare} title="Nenhuma conversa selecionada">
              Quando alguém usar “Fale com o corretor” em um anúncio seu, a conversa aparece aqui.
            </EmptyState>
          </div>
        )}
      </div>
    </>
  );
}
