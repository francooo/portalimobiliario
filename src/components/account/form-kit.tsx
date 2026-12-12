"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { FormFeedback } from "@/components/broker/modal";
import { Button } from "@/components/ui/button";
import type { AccountActionState } from "@/server/account-actions";

type Action = (prev: AccountActionState, fd: FormData) => Promise<AccountActionState>;

/**
 * Formulário ligado a uma server action, usável a partir de páginas de servidor.
 * Os botões vêm nos filhos (use <SubmitButton>, que mostra o carregamento).
 */
export function StateForm({
  action,
  children,
  className = "space-y-5",
  hideSuccess,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  hideSuccess?: boolean;
}) {
  const [state, formAction] = useActionState<AccountActionState, FormData>(action, {});
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const lastSent = useRef<FormData | null>(null);
  // O React limpa o formulário após a action; em caso de erro, devolve o que foi digitado.
  useEffect(() => {
    const form = formRef.current;
    const sent = lastSent.current;
    if (!form || !sent || !(state.error || state.fieldErrors)) return;
    for (const el of Array.from(form.elements)) {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) || !el.name) continue;
      if (el instanceof HTMLInputElement && ["hidden", "file", "password", "submit"].includes(el.type)) continue;
      const v = sent.get(el.name);
      if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = v === "on";
      else if (typeof v === "string") el.value = v;
    }
  }, [state]);
  useEffect(() => {
    if (state.needLogin) router.push(`/entrar?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }, [state.needLogin, router]);
  return (
    <form
      ref={formRef}
      action={(fd) => {
        lastSent.current = fd;
        formAction(fd);
      }}
      className={className}
    >
      {children}
      {!(hideSuccess && state.ok) && <FormFeedback state={state} />}
    </form>
  );
}

export function SubmitButton({ children, ...props }: ComponentProps<typeof Button>) {
  const { pending, data } = useFormStatus();
  // com vários botões, só o clicado mostra o carregamento
  const mine = !props.name || data?.get(props.name) === props.value;
  return (
    <Button type="submit" disabled={pending} {...props}>
      {pending && mine && <Loader2 className="size-4 animate-spin" />} {children}
    </Button>
  );
}

/** Interruptor acessível (checkbox estilizado), envia "on" quando ligado. */
export function Switch({ name, defaultChecked, label }: { name: string; defaultChecked?: boolean; label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2 text-sm">
      <span>{label}</span>
      <span className="relative inline-flex">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-amber peer-focus-visible:ring-2 peer-focus-visible:ring-amber/50" />
        <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
