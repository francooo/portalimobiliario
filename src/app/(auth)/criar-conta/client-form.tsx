"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { PasswordInput, PasswordRules } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input } from "@/components/ui/form";
import { registerClientAction, type FormState } from "@/server/auth-actions";

export function ClientSignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(registerClientAction, {});
  const [pwd, setPwd] = useState("");
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="mt-7 space-y-5">
      <FormMessage>{state.error}</FormMessage>
      <Field label="Nome" htmlFor="name" error={fe.name}>
        <Input id="name" name="name" required autoComplete="name" />
      </Field>
      <Field label="E-mail" htmlFor="email" error={fe.email}>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Senha" htmlFor="password" error={fe.password}>
        <PasswordInput id="password" name="password" required minLength={8} autoComplete="new-password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        <PasswordRules value={pwd} />
      </Field>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="terms" required className="mt-0.5 size-5 accent-amber" />
        <span>
          Aceito os <Link href="/termos" className="font-semibold text-amber-dark underline">termos de uso</Link> e a{" "}
          <Link href="/privacidade" className="font-semibold text-amber-dark underline">política de privacidade</Link>.
        </span>
      </label>
      <Button type="submit" size="lg" block disabled={pending}>
        {pending ? "Criando conta…" : "Criar conta"}
      </Button>
      <p className="text-center text-sm">
        Já tem conta? <Link href="/entrar" className="font-semibold text-amber-dark underline">Entrar</Link>
      </p>
    </form>
  );
}
