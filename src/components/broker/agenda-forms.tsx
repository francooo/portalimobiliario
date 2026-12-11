"use client";

import { Plus } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { spDayKey } from "@/lib/dates";
import { addBlockAction, saveAvailabilityAction, visitAction } from "@/server/broker-actions";
import { FormFeedback, Modal } from "./modal";

const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function VisitActions({ visitId, status, past }: { visitId: string; status: string; past: boolean }) {
  const [state, action, pending] = useActionState(visitAction, {});
  const canConfirm = (status === "solicitacao" || status === "a_confirmar") && !past;
  const canCancel = status !== "cancelada" && status !== "realizada" && !past;
  const canDone = status === "confirmada" && past;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="visitId" value={visitId} />
      {canConfirm && (
        <Button type="submit" name="op" value="confirmar" block disabled={pending}>
          Confirmar visita
        </Button>
      )}
      {canDone && (
        <Button type="submit" name="op" value="realizada" block variant="success" disabled={pending}>
          Marcar como realizada
        </Button>
      )}
      {canCancel && (
        <Button
          type="submit"
          name="op"
          value="cancelar"
          block
          variant="ghost"
          className="text-danger"
          disabled={pending}
          onClick={(e) => {
            if (!window.confirm("Cancelar esta visita? O cliente será avisado.")) e.preventDefault();
          }}
        >
          Cancelar visita
        </Button>
      )}
      <FormFeedback state={state} />
    </form>
  );
}

export function AvailabilityDialog({ rows }: { rows: { weekday: number; startTime: string; endTime: string }[] }) {
  const [state, action, pending] = useActionState(saveAvailabilityAction, {});
  const byDay = new Map(rows.map((r) => [r.weekday, r]));
  return (
    <Modal trigger="Disponibilidade" title="Disponibilidade semanal">
      <>
        <form action={action} className="space-y-3">
          <p className="text-sm text-muted">Horários em que você aceita visitas (horário de Brasília).</p>
          {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
            const r = byDay.get(wd);
            return (
              <div key={wd} className="grid grid-cols-[1fr_auto_auto] items-center gap-3">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input type="checkbox" name={`on_${wd}`} defaultChecked={!!r} className="size-5 accent-amber" />
                  {WEEKDAYS[wd]}
                </label>
                <input type="time" name={`start_${wd}`} defaultValue={r?.startTime ?? "09:00"} aria-label={`Início ${WEEKDAYS[wd]}`} className="h-10 rounded-lg border border-hairline px-2 text-sm" />
                <input type="time" name={`end_${wd}`} defaultValue={r?.endTime ?? "18:00"} aria-label={`Fim ${WEEKDAYS[wd]}`} className="h-10 rounded-lg border border-hairline px-2 text-sm" />
              </div>
            );
          })}
          <Button type="submit" block disabled={pending}>
            Salvar disponibilidade
          </Button>
          <FormFeedback state={state} />
        </form>
      </>
    </Modal>
  );
}

export function BlockDialog() {
  const [state, action, pending] = useActionState(addBlockAction, {});
  const [today] = useState(() => spDayKey(new Date()));
  const err = (k: string) => state.fieldErrors?.[k]?.[0];
  return (
    <Modal
      trigger={
        <>
          <Plus className="size-5" /> Bloquear horário
        </>
      }
      title="Bloquear horário"
      triggerVariant="primary"
    >
      <>
        <form action={action} className="space-y-4">
          <Field label="Data" htmlFor="bl-date" error={err("date")}>
            <Input id="bl-date" name="date" type="date" min={today} defaultValue={today} required />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Das" htmlFor="bl-start" error={err("start")}>
              <Input id="bl-start" name="start" type="time" defaultValue="12:00" required />
            </Field>
            <Field label="Até" htmlFor="bl-end" error={err("end")}>
              <Input id="bl-end" name="end" type="time" defaultValue="13:00" required />
            </Field>
          </div>
          <Field label="Motivo (opcional, só você vê)" htmlFor="bl-reason">
            <Input id="bl-reason" name="reason" maxLength={120} />
          </Field>
          <p className="text-xs text-muted">Clientes não conseguem pedir visita em horários bloqueados.</p>
          <Button type="submit" block disabled={pending}>
            Bloquear
          </Button>
          <FormFeedback state={state} />
        </form>
      </>
    </Modal>
  );
}
