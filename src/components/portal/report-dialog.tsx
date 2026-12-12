"use client";

import { Flag } from "lucide-react";
import { useActionState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { reportPropertyAction, type ActionState } from "@/server/public-actions";

const REASONS = ["Imóvel já vendido ou alugado", "Preço ou dados incorretos", "Fotos que não são do imóvel", "Possível golpe", "Conteúdo impróprio", "Outro"];

export function ReportDialog({ propertyId }: { propertyId: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<ActionState, FormData>(reportPropertyAction, {});
  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <Flag className="size-4" /> Denunciar este anúncio
      </button>
      <dialog ref={ref} className="m-auto w-[min(480px,94vw)] rounded-2xl p-0 backdrop:bg-black/50" aria-label="Denunciar anúncio">
        <div className="p-6">
          <h2 className="text-lg font-bold">Denunciar anúncio</h2>
          {state.ok ? (
            <>
              <p className="mt-3 text-sm">Obrigado. A equipe AF vai analisar este anúncio.</p>
              <Button type="button" className="mt-5" block onClick={() => ref.current?.close()}>
                Fechar
              </Button>
            </>
          ) : (
            <form action={action} className="mt-4 space-y-4">
              <input type="hidden" name="propertyId" value={propertyId} />
              <Field label="Motivo" htmlFor="rp-reason" error={state.fieldErrors?.reason}>
                <Select id="rp-reason" name="reason" required defaultValue="">
                  <option value="" disabled>
                    Selecione
                  </option>
                  {REASONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Detalhes (opcional)" htmlFor="rp-details">
                <Textarea id="rp-details" name="details" rows={3} maxLength={500} className="min-h-0" />
              </Field>
              <Field label="Seu e-mail (opcional)" htmlFor="rp-email" error={state.fieldErrors?.email} hint="Só para retorno da equipe, se necessário.">
                <Input id="rp-email" name="email" type="email" />
              </Field>
              {state.error && <p className="text-sm text-danger">{state.error}</p>}
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => ref.current?.close()}>
                  Cancelar
                </Button>
                <Button type="submit" block disabled={pending}>
                  Enviar denúncia
                </Button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
