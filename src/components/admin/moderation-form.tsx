"use client";

import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useActionState, useState } from "react";
import { FormFeedback } from "@/components/broker/modal";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import { moderateAction } from "@/server/admin-actions";
import type { BrokerActionState } from "@/server/broker-actions";

type Check = { key: string; label: string; ok: boolean; warn: boolean };

/** Checklist + decisão (tela 10). Toda recusa/correção/suspensão exige motivo, enviado ao corretor. */
export function ModerationForm({
  id,
  status,
  checklist,
  blockers,
  startWithReason,
}: {
  id: string;
  status: string;
  checklist: Check[];
  blockers: string[];
  startWithReason?: boolean;
}) {
  const [showReason, setShowReason] = useState(Boolean(startWithReason));
  const [state, action, pending] = useActionState<BrokerActionState, FormData>(async (prev, fd) => {
    const marks = Object.fromEntries(checklist.map((c) => [c.key, fd.get(`check_${c.key}`) === "on"]));
    fd.set("checklist", JSON.stringify(marks));
    const r = await moderateAction(prev, fd);
    if (r.fieldErrors?.reason) setShowReason(true);
    return r;
  }, {});

  const canApprove = ["em_analise", "correcao", "recusado", "suspenso"].includes(status);
  const canReject = status === "em_analise";
  const canFix = status === "em_analise" || status === "publicado";
  const canSuspend = status === "publicado";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <fieldset>
        <legend className="mb-2 text-base font-bold">Checklist de aprovação</legend>
        <ul className="space-y-2">
          {checklist.map((c) => (
            <li key={c.key}>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                <input type="checkbox" name={`check_${c.key}`} defaultChecked={c.ok} className="mt-0.5 size-4 accent-amber" />
                {c.ok ? (
                  <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
                ) : c.warn ? (
                  <AlertTriangle className="size-5 shrink-0 text-amber-dark" aria-hidden />
                ) : (
                  <XCircle className="size-5 shrink-0 text-danger" aria-hidden />
                )}
                <span className={c.ok ? "" : c.warn ? "text-amber-dark" : "text-danger"}>{c.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      {blockers.length > 0 && (
        <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">Não pode ser aprovado agora: {blockers.join("; ")}.</p>
      )}

      {showReason ? (
        <Field label="Motivo (enviado ao corretor)" htmlFor="mod-reason" error={state.fieldErrors?.reason}>
          <Textarea id="mod-reason" name="reason" rows={3} maxLength={1000} autoFocus placeholder="Ex.: as fotos 3 e 4 não são deste imóvel; envie fotos atuais da cozinha." />
        </Field>
      ) : null}

      <div className="space-y-2">
        {canApprove && (
          <Button type="submit" name="op" value="aprovar" block disabled={pending || blockers.length > 0}>
            Aprovar anúncio
          </Button>
        )}
        {showReason ? (
          <div className="grid grid-cols-2 gap-2">
            {canFix && (
              <Button type="submit" name="op" value="correcao" variant="outline" disabled={pending}>
                Solicitar correção
              </Button>
            )}
            {canReject && (
              <Button type="submit" name="op" value="recusar" variant="outline" className="border-danger text-danger" disabled={pending}>
                Recusar
              </Button>
            )}
            {canSuspend && (
              <Button type="submit" name="op" value="suspender" variant="outline" className="border-danger text-danger" disabled={pending}>
                Suspender
              </Button>
            )}
          </div>
        ) : (
          (canFix || canReject || canSuspend) && (
            <Button type="button" variant="outline" block onClick={() => setShowReason(true)}>
              {canReject ? "Solicitar correção ou recusar" : canSuspend ? "Solicitar correção ou suspender" : "Solicitar correção"}
            </Button>
          )
        )}
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
