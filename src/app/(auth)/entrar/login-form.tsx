"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, FormMessage, Input } from "@/components/ui/form";
import { loginAction, type FormState } from "@/server/auth-actions";

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {});
  const reset = params.get("senha") === "redefinida";

  return (
    <form action={action} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={params.get("next") ?? ""} />
      {reset && <FormMessage tone="success">Senha redefinida. Entre com a nova senha.</FormMessage>}
      <FormMessage>{state.error}</FormMessage>

      <Field label="E-mail" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="corretor@imobiliaria.com.br" />
      </Field>
      <Field label="Senha" htmlFor="password">
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>

      <div className="flex items-center justify-between">
        <Checkbox name="remember" label="Lembrar de mim" defaultChecked />
        <Link href="/recuperar-senha" className="text-sm font-semibold text-amber-dark hover:underline">
          Esqueci minha senha
        </Link>
      </div>

      <Button type="submit" size="lg" block disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>

      <div className="space-y-1 pt-2 text-center text-sm">
        <p>
          Corretor, primeiro acesso?{" "}
          <Link href="/cadastro" className="font-semibold text-amber-dark hover:underline">
            Solicitar cadastro
          </Link>
        </p>
        <p>
          Procurando imóvel?{" "}
          <Link href="/criar-conta" className="font-semibold text-amber-dark hover:underline">
            Criar conta grátis
          </Link>
        </p>
      </div>
      <p className="pt-2 text-center text-xs text-muted">Acesso ao back office restrito a corretores e imobiliárias cadastrados.</p>
    </form>
  );
}
