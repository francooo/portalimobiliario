"use client";

import Link from "next/link";
import { MailCheck, MailQuestion } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { requestPasswordResetAction, type FormState } from "@/server/auth-actions";

export function ForgotForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordResetAction, {});

  if (state.success) {
    return (
      <div role="status">
        <span className="mx-auto grid size-24 place-items-center rounded-full bg-cream text-amber-dark">
          <MailCheck className="size-11" strokeWidth={1.5} />
        </span>
        <h1 className="mt-6 text-[1.75rem] font-bold">Verifique seu e-mail</h1>
        <p className="mt-2 text-muted">{state.success}</p>
        <form action={action} className="mt-6">
          <Button type="submit" variant="outline" block disabled={pending}>
            Reenviar link
          </Button>
        </form>
        <Link href="/entrar" className="mt-5 inline-block text-sm font-semibold text-amber-dark underline">
          Voltar para o login
        </Link>
      </div>
    );
  }

  return (
    <form action={action}>
      <span className="mx-auto grid size-24 place-items-center rounded-full bg-cream text-amber-dark">
        <MailQuestion className="size-11" strokeWidth={1.5} />
      </span>
      <h1 className="mt-6 text-[1.75rem] font-bold">Recuperar senha</h1>
      <p className="mt-2 text-muted">
        Informe o e-mail cadastrado.
        <br />
        Enviaremos um link para você criar uma nova senha.
      </p>
      <div className="mt-7 text-left">
        <Field label="E-mail cadastrado" htmlFor="email" error={state.fieldErrors?.email}>
          <Input id="email" name="email" type="email" required autoComplete="email" placeholder="corretor@imobiliaria.com.br" />
        </Field>
      </div>
      <Button type="submit" size="lg" block className="mt-5" disabled={pending}>
        {pending ? "Enviando…" : "Enviar link de recuperação"}
      </Button>
      <Link href="/entrar" className="mt-5 inline-block text-sm font-semibold text-amber-dark underline">
        Voltar para o login
      </Link>
    </form>
  );
}
