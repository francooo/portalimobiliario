"use client";

import { Loader2 } from "lucide-react";
import { useActionState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { BrokerActionState } from "@/server/broker-actions";
import { FormFeedback } from "./modal";

/**
 * Formulário simples ligado a uma server action (usável a partir de componentes de servidor).
 */
export function ActionForm({
  action,
  submitLabel,
  children,
  className = "space-y-5",
}: {
  action: (prev: BrokerActionState, fd: FormData) => Promise<BrokerActionState>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<BrokerActionState, FormData>(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />} {submitLabel}
        </Button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
