"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { PasswordInput, PasswordRules } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/form";
import { resetPasswordAction, type FormState } from "@/server/auth-actions";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPasswordAction, {});
  const [pwd, setPwd] = useState("");

  return (
    <form action={action} className="mt-7 space-y-5">
      <input type="hidden" name="token" value={token} />
      <FormMessage>
        {state.error && (
          <>
            {state.error}{" "}
            <Link href="/recuperar-senha" className="underline">
              Solicitar novo link
            </Link>
          </>
        )}
      </FormMessage>
      <Field label="Nova senha" htmlFor="password" error={state.fieldErrors?.password}>
        <PasswordInput id="password" name="password" autoComplete="new-password" required value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <PasswordRules value={pwd} />
      </Field>
      <Field label="Confirmar nova senha" htmlFor="confirm" error={state.fieldErrors?.confirm}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
      </Field>
      <Button type="submit" size="lg" block disabled={pending}>
        {pending ? "Salvando…" : "Salvar nova senha"}
      </Button>
    </form>
  );
}
