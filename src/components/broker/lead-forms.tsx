"use client";

import { Loader2, Plus, Send } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { spDayKey } from "@/lib/dates";
import {
  createLeadAction,
  scheduleVisitAction,
  sendMessageAction,
  updateLeadAction,
  type BrokerActionState,
} from "@/server/broker-actions";
import { FormFeedback, Modal } from "./modal";

export function MessageComposer({ leadId }: { leadId: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<BrokerActionState, FormData>(async (prev, fd) => {
    const r = await sendMessageAction(prev, fd);
    if (r.ok) form.current?.reset();
    return r;
  }, {});
  return (
    <form ref={form} action={action} className="rounded-xl border border-hairline bg-white p-2">
      <input type="hidden" name="leadId" value={leadId} />
      <div className="flex items-end gap-2">
        <label htmlFor="msg" className="sr-only">
          Mensagem
        </label>
        <textarea
          id="msg"
          name="body"
          rows={2}
          maxLength={2000}
          required
          placeholder="Escreva uma mensagem…"
          className="min-h-11 flex-1 resize-none bg-transparent px-2 py-2 text-sm focus:outline-none"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Enviar
        </Button>
      </div>
      {state.error && <p className="px-2 pt-1 text-xs text-danger">{state.error}</p>}
    </form>
  );
}

export function LeadStatusForm({ leadId, status, nextAction }: { leadId: string; status: string; nextAction: string | null }) {
  const [state, action, pending] = useActionState(updateLeadAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="leadId" value={leadId} />
      <Field label="Status" htmlFor="lead-status">
        <Select id="lead-status" name="status" defaultValue={status}>
          <option value="novo">Novo</option>
          <option value="aberto">Aberto</option>
          <option value="em_atendimento">Em atendimento</option>
          <option value="ganho">Ganho (negócio fechado)</option>
          <option value="perdido">Perdido</option>
        </Select>
      </Field>
      <Field label="Próxima ação" htmlFor="lead-next">
        <Input id="lead-next" name="nextAction" maxLength={200} defaultValue={nextAction ?? ""} placeholder="Ex.: enviar simulação de financiamento" />
      </Field>
      <Button type="submit" variant="outline" block disabled={pending}>
        Atualizar status
      </Button>
      <FormFeedback state={state} />
    </form>
  );
}

export function ScheduleVisitDialog({ leadId }: { leadId: string }) {
  const [state, action, pending] = useActionState(scheduleVisitAction, {});
  const [today] = useState(() => spDayKey(new Date()));
  return (
    <Modal trigger="Agendar visita" title="Propor visita" triggerVariant="primary" block>
      <>
        <form action={action} className="space-y-4">
          <input type="hidden" name="leadId" value={leadId} />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Data" htmlFor="sv-date">
              <Input id="sv-date" name="date" type="date" min={today} defaultValue={today} required />
            </Field>
            <Field label="Horário" htmlFor="sv-time">
              <Input id="sv-time" name="time" type="time" step={900} defaultValue="10:00" required />
            </Field>
          </div>
          <Field label="Duração" htmlFor="sv-dur">
            <Select id="sv-dur" name="durationMin" defaultValue="30">
              <option value="30">30 min</option>
              <option value="45">45 min</option>
              <option value="60">1 hora</option>
            </Select>
          </Field>
          <p className="text-xs text-muted">A visita fica “a confirmar” e uma mensagem é enviada na conversa.</p>
          <Button type="submit" block disabled={pending}>
            Propor visita
          </Button>
          <FormFeedback state={state} />
        </form>
      </>
    </Modal>
  );
}

export function NewLeadDialog({ properties }: { properties: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(createLeadAction, {});
  const err = (k: string) => state.fieldErrors?.[k]?.[0];
  return (
    <Modal
      trigger={
        <>
          <Plus className="size-5" /> Novo contato
        </>
      }
      title="Novo contato"
      triggerVariant="primary"
    >
      <>
        <form action={action} className="space-y-4">
          <Field label="Nome" htmlFor="nl-name" error={err("name")}>
            <Input id="nl-name" name="name" required maxLength={120} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="E-mail" htmlFor="nl-email" error={err("email")}>
              <Input id="nl-email" name="email" type="email" required />
            </Field>
            <Field label="Telefone" htmlFor="nl-phone">
              <Input id="nl-phone" name="phone" type="tel" maxLength={20} />
            </Field>
          </div>
          <Field label="Imóvel de interesse" htmlFor="nl-prop">
            <Select id="nl-prop" name="propertyId" defaultValue="">
              <option value="">Nenhum específico</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Próxima ação" htmlFor="nl-next">
            <Textarea id="nl-next" name="nextAction" rows={2} maxLength={200} className="min-h-0" />
          </Field>
          <p className="text-xs text-muted">Cadastre só contatos que autorizaram ser atendidos por você (LGPD).</p>
          <Button type="submit" block disabled={pending}>
            Salvar contato
          </Button>
          <FormFeedback state={state} />
        </form>
      </>
    </Modal>
  );
}
