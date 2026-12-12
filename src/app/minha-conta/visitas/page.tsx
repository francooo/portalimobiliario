import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { StateForm, SubmitButton } from "@/components/account/form-kit";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, EmptyState, PageHeader } from "@/components/ui/misc";
import { propertyHref } from "@/lib/catalog";
import { spTime } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getMyVisits } from "@/server/account";
import { visitClientAction } from "@/server/account-actions";

export const metadata: Metadata = { title: "Minhas visitas" };

const fmtDate = (d: Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "long" }).format(d);

const HINT: Record<string, string> = {
  solicitacao: "Aguardando o corretor confirmar o horário.",
  a_confirmar: "O corretor propôs este horário. Confirme se puder ir.",
  confirmada: "Tudo certo. Chegue alguns minutos antes.",
};

type Visit = Awaited<ReturnType<typeof getMyVisits>>["upcoming"][number];

function VisitCard({ v, upcoming }: { v: Visit; upcoming: boolean }) {
  return (
    <Card className="flex flex-col gap-4 p-5 sm:flex-row">
      <Link href={propertyHref(v)} className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-paper sm:w-40">
        {v.cover && <Image src={v.cover} alt={v.title} fill sizes="160px" className="object-cover" />}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <Link href={propertyHref(v)} className="font-bold hover:underline">{v.title}</Link>
          <StatusBadge status={v.status} />
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 first-letter:uppercase"><CalendarDays className="size-4 text-muted" /> {fmtDate(v.startsAt)}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="size-4 text-muted" /> {spTime(v.startsAt)} · {v.durationMin} min</span>
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <MapPin className="size-4" /> {v.showAddress && v.address ? `${v.address}, ` : ""}{v.neighborhood}, {v.city}
        </p>
        <p className="mt-1 text-sm text-muted">
          Corretor: <Link href={`/corretores/${v.brokerSlug}`} className="font-medium text-ink hover:underline">{v.broker}</Link>
        </p>
        {upcoming && HINT[v.status] && <p className="mt-2 text-xs text-muted">{HINT[v.status]}</p>}
        {upcoming && (
          // um só formulário: a mensagem de retorno continua visível depois que o status muda
          <StateForm action={visitClientAction} className="mt-3 space-y-2">
            <input type="hidden" name="id" value={v.id} />
            <div className="flex flex-wrap gap-2">
              {v.status === "a_confirmar" && (
                <SubmitButton size="sm" name="op" value="confirmar">Confirmar visita</SubmitButton>
              )}
              <SubmitButton size="sm" variant="secondary" name="op" value="cancelar">Cancelar visita</SubmitButton>
            </div>
          </StateForm>
        )}
      </div>
    </Card>
  );
}

export default async function Page() {
  const user = await requireUser();
  const { upcoming, past } = await getMyVisits(user);
  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Minha conta", href: "/minha-conta" }, { label: "Minhas visitas" }]}
        title="Minhas visitas"
        subtitle="Confirme, acompanhe ou cancele as visitas agendadas."
      />
      {upcoming.length === 0 && past.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Nenhuma visita agendada" action={<ButtonLink href="/busca">Encontrar imóveis</ButtonLink>}>
          Use “Agendar visita” no anúncio para escolher um horário com o corretor.
        </EmptyState>
      ) : (
        <div className="space-y-10">
          <section>
            <h2 className="mb-4 text-lg font-bold">Próximas <span className="font-normal text-muted">({upcoming.length})</span></h2>
            {upcoming.length === 0 ? <p className="text-sm text-muted">Nenhuma visita futura.</p> : <div className="space-y-4">{upcoming.map((v) => <VisitCard key={v.id} v={v} upcoming />)}</div>}
          </section>
          {past.length > 0 && (
            <section>
              <h2 className="mb-4 text-lg font-bold">Histórico</h2>
              <div className="space-y-4 opacity-90">{past.map((v) => <VisitCard key={v.id} v={v} upcoming={false} />)}</div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
