"use client";

import Link from "next/link";
import { CalendarDays, CheckCircle2, Star, X } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input, Textarea } from "@/components/ui/form";
import { Avatar } from "@/components/ui/misc";
import { contactBrokerAction, requestVisitAction, type ActionState } from "@/server/public-actions";

type Broker = { slug: string; displayName: string; personName: string; agency: string | null; creci: string; creciUf: string; ratingAvg: number; ratingCount: number; avatarUrl: string | null; verified: boolean };

/** "Fale com o corretor": formulário curto + agendar visita (tela 03). */
export function ContactCard({ propertyId, broker, prefill }: { propertyId: string; broker: Broker; prefill?: { name?: string; email?: string } }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(contactBrokerAction, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const fe = state.fieldErrors ?? {};

  return (
    <div className="card p-6">
      <h2 className="text-lg font-bold">Fale com o corretor</h2>
      <div className="mt-4 flex items-center gap-4">
        <Avatar name={broker.personName} src={broker.avatarUrl} size={72} />
        <div className="min-w-0">
          <p className="font-semibold">{broker.personName}</p>
          <p className="text-sm text-muted">
            {broker.agency ? `${broker.agency} · ` : ""}CRECI-{broker.creciUf} {broker.creci}
          </p>
          {broker.ratingCount > 0 && (
            <p className="mt-0.5 flex items-center gap-1 text-sm">
              <Star className="size-4 fill-amber stroke-amber" /> <b>{broker.ratingAvg.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</b>
              <span className="text-muted">({broker.ratingCount} avaliações)</span>
            </p>
          )}
        </div>
      </div>

      {state.ok ? (
        <div role="status" className="mt-5 rounded-xl bg-success-bg p-4 text-sm text-success">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="size-5" /> Mensagem enviada!
          </p>
          <p className="mt-1">{broker.personName.split(" ")[0]} vai responder pelo e-mail ou telefone informado.</p>
        </div>
      ) : (
        <form action={action} className="mt-5 space-y-3">
          <input type="hidden" name="propertyId" value={propertyId} />
          <FormMessage>{state.error}</FormMessage>
          <Field label={<span className="sr-only">Seu nome</span>} htmlFor="c-name" error={fe.name}>
            <Input id="c-name" name="name" placeholder="Seu nome" required autoComplete="name" defaultValue={prefill?.name} />
          </Field>
          <Field label={<span className="sr-only">E-mail</span>} htmlFor="c-email" error={fe.email}>
            <Input id="c-email" name="email" type="email" placeholder="E-mail" required autoComplete="email" defaultValue={prefill?.email} />
          </Field>
          <Field label={<span className="sr-only">Telefone</span>} htmlFor="c-phone" error={fe.phone}>
            <Input id="c-phone" name="phone" type="tel" placeholder="Telefone" required autoComplete="tel" />
          </Field>
          <Button type="submit" size="lg" block disabled={pending}>
            {pending ? "Enviando…" : "Enviar mensagem"}
          </Button>
        </form>
      )}

      <Button type="button" variant="outline" size="lg" block className="mt-3" onClick={() => dialog.current?.showModal()}>
        <CalendarDays /> Agendar visita
      </Button>
      <Link href={`/corretores/${broker.slug}`} className="mt-4 block text-center text-sm font-semibold text-amber-dark underline">
        Ver todos os imóveis deste corretor
      </Link>

      <dialog ref={dialog} className="m-auto w-[min(520px,94vw)] rounded-2xl p-0 backdrop:bg-black/50" aria-labelledby="visit-title">
        <VisitForm propertyId={propertyId} prefill={prefill} onClose={() => dialog.current?.close()} />
      </dialog>
    </div>
  );
}

function VisitForm({ propertyId, prefill, onClose }: { propertyId: string; prefill?: { name?: string; email?: string }; onClose: () => void }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(requestVisitAction, {});
  const fe = state.fieldErrors ?? {};
  // calculado uma vez (inicializador do estado), mantendo o render puro
  const [tomorrow] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));

  return (
    <div className="p-6 sm:p-8">
      <div className="flex items-start justify-between">
        <h2 id="visit-title" className="text-xl font-bold">
          Agendar visita
        </h2>
        <button type="button" onClick={onClose} aria-label="Fechar" className="grid size-9 place-items-center rounded-full hover:bg-paper">
          <X className="size-5" />
        </button>
      </div>
      {state.ok ? (
        <div role="status" className="mt-5 space-y-4">
          <p className="rounded-xl bg-success-bg p-4 text-sm text-success">
            Solicitação enviada. O corretor vai confirmar o horário e você recebe a confirmação por e-mail.
          </p>
          <Button type="button" block onClick={onClose}>
            Fechar
          </Button>
        </div>
      ) : (
        <form action={action} className="mt-5 space-y-4">
          <input type="hidden" name="propertyId" value={propertyId} />
          <FormMessage>{state.error}</FormMessage>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Data" htmlFor="v-date" error={fe.date}>
              <Input id="v-date" name="date" type="date" min={tomorrow} defaultValue={tomorrow} required />
            </Field>
            <Field label="Horário" htmlFor="v-time" error={fe.time}>
              <Input id="v-time" name="time" type="time" min="08:00" max="19:00" step={1800} defaultValue="10:00" required />
            </Field>
          </div>
          <p className="-mt-2 text-xs text-muted">Horário de Brasília. O corretor confirma a disponibilidade.</p>
          <Field label="Nome" htmlFor="v-name" error={fe.name}>
            <Input id="v-name" name="name" required autoComplete="name" defaultValue={prefill?.name} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="E-mail" htmlFor="v-email" error={fe.email}>
              <Input id="v-email" name="email" type="email" required autoComplete="email" defaultValue={prefill?.email} />
            </Field>
            <Field label="Telefone" htmlFor="v-phone" error={fe.phone}>
              <Input id="v-phone" name="phone" type="tel" required autoComplete="tel" />
            </Field>
          </div>
          <Field label="Observação (opcional)" htmlFor="v-msg">
            <Textarea id="v-msg" name="message" className="min-h-20" />
          </Field>
          <Button type="submit" size="lg" block disabled={pending}>
            {pending ? "Enviando…" : "Solicitar visita"}
          </Button>
        </form>
      )}
    </div>
  );
}
