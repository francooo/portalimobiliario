import Image from "next/image";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, MoreHorizontal, X } from "lucide-react";
import { AvailabilityDialog, BlockDialog, VisitActions } from "@/components/broker/agenda-forms";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Kpi, PageHeader } from "@/components/ui/misc";
import { addDays, fmtDay, isDayKey, spDayKey, spTime, weekStart } from "@/lib/dates";
import { requireBroker } from "@/lib/session";
import { cn, formatBRL } from "@/lib/utils";
import { getAgenda, getAvailability } from "@/server/broker";
import { removeBlockAction } from "@/server/broker-actions";

export const metadata = { title: "Agenda de visitas" };

const STATUSES = [
  { value: "", label: "Todos os status" },
  { value: "solicitacao", label: "Solicitação" },
  { value: "a_confirmar", label: "A confirmar" },
  { value: "confirmada", label: "Confirmada" },
  { value: "realizada", label: "Realizada" },
  { value: "cancelada", label: "Cancelada" },
];

export default async function Page({ searchParams }: PageProps<"/painel/agenda">) {
  const { broker } = await requireBroker();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const now = new Date();
  const today = spDayKey(now);
  const day = isDayKey(one(sp.dia)) ? one(sp.dia)! : today;
  const week = weekStart(day);
  const status = STATUSES.some((st) => st.value && st.value === one(sp.status)) ? one(sp.status)! : "";

  const [agenda, avail] = await Promise.all([getAgenda(broker.id, { week, day, status: status || undefined }), getAvailability(broker.id)]);
  const selected = agenda.items.find((v) => v.id === one(sp.visita)) ?? agenda.dayItems[0] ?? null;

  const href = (o: { dia?: string; visita?: string; status?: string }) => {
    const u = new URLSearchParams();
    u.set("dia", o.dia ?? day);
    const st = o.status ?? status;
    if (st) u.set("status", st);
    if (o.visita) u.set("visita", o.visita);
    return `/painel/agenda?${u}`;
  };
  const minsToNext = agenda.kpis.next ? Math.round((agenda.kpis.next.getTime() - now.getTime()) / 60000) : null;
  const weekLabel = `${fmtDay(week, { weekday: "long", day: "numeric" })} – ${fmtDay(addDays(week, 6), { weekday: "long", day: "numeric", month: "long" })}`;

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Painel", href: "/painel" }, { label: "Agenda de visitas" }]}
        title="Agenda de visitas"
        subtitle="Organize seus horários e acompanhe cada atendimento."
        actions={
          <>
            <AvailabilityDialog rows={avail.availability} />
            <BlockDialog />
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Hoje" value={agenda.kpis.today} hint="visitas" />
        <Kpi label="Aguardando confirmação" value={agenda.kpis.pending} hint={agenda.kpis.pending ? "atenção" : undefined} hintTone="amber" />
        <Kpi
          label="Próxima visita"
          value={agenda.kpis.next ? spTime(agenda.kpis.next) : "—"}
          hint={
            minsToNext === null
              ? "nenhuma confirmada"
              : minsToNext < 60
                ? `em ${minsToNext} min`
                : spDayKey(agenda.kpis.next!) === today
                  ? `em ${Math.round(minsToNext / 60)} h`
                  : fmtDay(spDayKey(agenda.kpis.next!), { day: "numeric", month: "short" })
          }
        />
        <Kpi label="Esta semana" value={agenda.kpis.week} hint="agendadas" hintTone="success" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link href={href({ dia: addDays(week, -7) })} className="grid size-10 place-items-center rounded-lg border border-line bg-white" aria-label="Semana anterior">
          <ChevronLeft className="size-4" />
        </Link>
        <Link href={href({ dia: today })} className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold">
          Hoje
        </Link>
        <Link href={href({ dia: addDays(week, 7) })} className="grid size-10 place-items-center rounded-lg border border-line bg-white" aria-label="Próxima semana">
          <ChevronRight className="size-4" />
        </Link>
        <p className="text-lg font-bold first-letter:uppercase">{fmtDay(day, { month: "long", year: "numeric" })}</p>
        <nav aria-label="Filtrar por status" className="ml-auto flex flex-wrap gap-2">
          {STATUSES.map((st) => (
            <Link
              key={st.value}
              href={href({ status: st.value })}
              aria-current={st.value === status ? "page" : undefined}
              className={cn("rounded-full border px-3 py-1 text-sm", st.value === status ? "border-amber bg-cream font-semibold" : "border-line bg-white hover:bg-paper")}
            >
              {st.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mt-4 grid gap-6 xl:grid-cols-[1fr_380px]">
        <section className="card p-6" aria-label="Semana">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold first-letter:uppercase">{weekLabel}</h2>
            <span className="text-xs text-muted">Horário de Brasília</span>
          </div>
          <ol className="mt-4 grid grid-cols-7 gap-1 border-b border-line pb-4 sm:gap-2">
            {agenda.days.map((d) => {
              const active = d.key === day;
              return (
                <li key={d.key}>
                  <Link
                    href={href({ dia: d.key })}
                    aria-current={active ? "date" : undefined}
                    className={cn(
                      "flex flex-col items-center rounded-xl border px-1 py-2 text-center",
                      active ? "border-amber bg-cream" : "border-transparent hover:bg-paper",
                    )}
                  >
                    <span className="text-[11px] text-muted uppercase">{fmtDay(d.key, { weekday: "short" }).replace(".", "")}</span>
                    <span className={cn("text-lg font-semibold", d.key === today && "text-amber-dark")}>{Number(d.key.slice(8))}</span>
                    <span className="text-[11px] text-amber-dark">{d.count ? `${d.count} visita${d.count > 1 ? "s" : ""}` : "—"}</span>
                  </Link>
                </li>
              );
            })}
          </ol>

          <div className="mt-5 flex items-center justify-between">
            <h3 className="text-lg font-bold first-letter:uppercase">{fmtDay(day, { weekday: "long", day: "numeric", month: "long" })}</h3>
            {agenda.dayItems.length > 0 && (
              <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-bold text-amber-dark">
                {agenda.dayItems.length} visita{agenda.dayItems.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
          {agenda.dayItems.length ? (
            <ul className="mt-4 space-y-3">
              {agenda.dayItems.map((v) => (
                <li key={v.id}>
                  <Link
                    href={href({ visita: v.id })}
                    aria-current={selected?.id === v.id ? "true" : undefined}
                    className={cn(
                      "flex items-center gap-4 rounded-xl border p-3",
                      selected?.id === v.id ? "border-amber bg-cream/50" : "border-line hover:bg-paper",
                      v.status === "cancelada" && "opacity-60",
                    )}
                  >
                    <span className="w-14 shrink-0">
                      <span className="block font-bold">{spTime(v.startsAt)}</span>
                      <span className="text-xs text-muted">{v.durationMin} min</span>
                    </span>
                    <span className="relative hidden h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-paper sm:block">
                      {v.cover && <Image src={v.cover} alt="" fill sizes="80px" className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1 text-right">
                      <span className="flex items-center justify-end gap-2 font-semibold">
                        {v.name} <StatusBadge status={v.status} />
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {v.title}
                        {v.street ? ` · ${v.street}${v.number ? `, ${v.number}` : ""}` : ` · ${v.neighborhood}`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState icon={CalendarDays} title="Nenhuma visita neste dia" />
            </div>
          )}
          <p className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted">
            Legenda: <StatusBadge status="confirmada" /> <StatusBadge status="a_confirmar" /> <StatusBadge status="solicitacao" />
          </p>
        </section>

        <div className="space-y-6">
          <section className="card p-6" aria-label="Detalhes da visita">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Detalhes da visita</h2>
              <MoreHorizontal className="size-5 text-muted" aria-hidden />
            </div>
            {selected ? (
              <>
                <div className="mt-3">
                  <StatusBadge status={selected.status} />
                </div>
                <div className="mt-4 flex gap-3 border-t border-line pt-4">
                  <span className="relative block h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-paper">
                    {selected.cover && <Image src={selected.cover} alt="" fill sizes="96px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 text-sm">
                    <span className="block font-semibold">{selected.title}</span>
                    <span className="block text-muted">
                      {selected.neighborhood} · {selected.city}
                    </span>
                    <span className="block font-bold">{formatBRL(selected.price)}</span>
                  </span>
                </div>
                <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
                  {[
                    ["Data", fmtDay(spDayKey(selected.startsAt), { day: "numeric", month: "short", year: "numeric" })],
                    ["Horário", `${spTime(selected.startsAt)} – ${spTime(new Date(selected.startsAt.getTime() + selected.durationMin * 60000))}`],
                    ["Interessado(a)", selected.name],
                    ["Telefone", selected.phone ?? "—"],
                    ["Origem", selected.source],
                  ].map(([k, val]) => (
                    <div key={k} className="flex justify-between gap-4 py-2.5">
                      <dt className="text-muted">{k}</dt>
                      <dd className="text-right font-semibold">{val}</dd>
                    </div>
                  ))}
                </dl>
                {selected.notes && <p className="mt-3 rounded-lg bg-paper p-3 text-sm">{selected.notes}</p>}
                <div className="mt-5 space-y-3">
                  <VisitActions key={selected.id} visitId={selected.id} status={selected.status} past={selected.startsAt.getTime() < now.getTime()} />
                  {selected.leadId && (
                    <ButtonLink href={`/painel/leads?lead=${selected.leadId}`} variant="outline" block>
                      Enviar mensagem
                    </ButtonLink>
                  )}
                </div>
                <p className="mt-3 text-xs text-muted">A confirmação é enviada ao cliente por e-mail e notificação.</p>
              </>
            ) : (
              <p className="mt-4 text-sm text-muted">Selecione uma visita para ver os detalhes.</p>
            )}
          </section>

          <section className="card p-6" aria-label="Horários bloqueados">
            <h2 className="text-lg font-bold">Horários bloqueados</h2>
            {avail.blocks.length ? (
              <ul className="mt-3 divide-y divide-line text-sm">
                {avail.blocks.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="block font-semibold">
                        {fmtDay(spDayKey(b.startsAt), { weekday: "short", day: "numeric", month: "short" })} · {spTime(b.startsAt)}–{spTime(b.endsAt)}
                      </span>
                      {b.reason && <span className="text-xs text-muted">{b.reason}</span>}
                    </span>
                    <form action={removeBlockAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <button type="submit" className="grid size-8 place-items-center rounded-full hover:bg-paper" aria-label="Remover bloqueio">
                        <X className="size-4" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted">Nenhum bloqueio futuro.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
