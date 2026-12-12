"use client";

import { useActionState, useState } from "react";
import { FormFeedback } from "@/components/broker/modal";
import { Button } from "@/components/ui/button";
import { brokerAdminAction } from "@/server/admin-actions";
import type { BrokerActionState } from "@/server/broker-actions";

/** Ações por corretor: validar/recusar CRECI e bloquear/desbloquear acesso. */
export function BrokerAdminForm({ brokerId, creciStatus, blocked }: { brokerId: string; creciStatus: string; blocked: boolean }) {
  const [reason, setReason] = useState<null | "recusar" | "bloquear">(null);
  const [state, action, pending] = useActionState<BrokerActionState, FormData>(async (prev, fd) => {
    const r = await brokerAdminAction(prev, fd);
    if (r.ok) setReason(null);
    return r;
  }, {});
  return (
    <form action={action} className="flex min-w-56 flex-col items-end gap-2">
      <input type="hidden" name="brokerId" value={brokerId} />
      <div className="flex flex-wrap justify-end gap-2">
        {creciStatus !== "validado" && (
          <Button type="submit" name="op" value="validar" size="sm" variant="success" disabled={pending}>
            Validar CRECI
          </Button>
        )}
        {creciStatus === "pendente" && reason !== "recusar" && (
          <Button type="button" size="sm" variant="outline" onClick={() => setReason("recusar")}>
            Recusar
          </Button>
        )}
        {blocked ? (
          <Button type="submit" name="op" value="desbloquear" size="sm" variant="outline" disabled={pending}>
            Desbloquear
          </Button>
        ) : (
          reason !== "bloquear" && (
            <Button type="button" size="sm" variant="ghost" className="text-danger" onClick={() => setReason("bloquear")}>
              Bloquear
            </Button>
          )
        )}
      </div>
      {reason && (
        <div className="flex w-full flex-col gap-2">
          <label className="sr-only" htmlFor={`r-${brokerId}`}>
            Motivo
          </label>
          <textarea
            id={`r-${brokerId}`}
            name="reason"
            rows={2}
            maxLength={500}
            autoFocus
            placeholder={reason === "recusar" ? "Motivo da recusa (enviado ao corretor)" : "Motivo do bloqueio (os anúncios são suspensos)"}
            className="w-full rounded-lg border border-hairline p-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setReason(null)}>
              Cancelar
            </Button>
            <Button type="submit" name="op" value={reason} size="sm" variant="outline" className="border-danger text-danger" disabled={pending}>
              {reason === "recusar" ? "Confirmar recusa" : "Confirmar bloqueio"}
            </Button>
          </div>
        </div>
      )}
      <FormFeedback state={state} />
    </form>
  );
}
