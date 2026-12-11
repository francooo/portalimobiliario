"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { PasswordInput, PasswordRules } from "@/components/auth/password-input";
import { RegionPicker, type RegionOpt } from "@/components/region-picker";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input, Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { registerBrokerAction, type FormState } from "@/server/auth-actions";

const STEPS = ["Conta", "Perfil profissional", "Regiões atendidas"];
const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

/** Campos de cada etapa — usados para levar o usuário à etapa com erro. */
const STEP_FIELDS = [
  ["name", "email", "password", "confirm"],
  ["creci", "creciUf", "agency", "phone"],
  ["regionIds", "terms"],
];

export function BrokerSignupWizard({ regions }: { regions: RegionOpt[] }) {
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const res = await registerBrokerAction(prev, fd);
    // leva o usuário à etapa do primeiro campo com erro
    const errStep = STEP_FIELDS.findIndex((fields) => fields.some((f) => res.fieldErrors?.[f]));
    if (errStep >= 0) setStep(errStep);
    return res;
  }, {});
  const [pwd, setPwd] = useState("");
  const [localErr, setLocalErr] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const fe = state.fieldErrors ?? {};

  /** Valida os campos nativos da etapa atual antes de avançar (validação na etapa). */
  function next() {
    const form = formRef.current!;
    const fields = STEP_FIELDS[step]!.flatMap((n) => Array.from(form.querySelectorAll<HTMLInputElement>(`[name="${n}"]`)));
    const invalid = fields.find((f) => !f.checkValidity());
    if (invalid) {
      invalid.reportValidity();
      return;
    }
    if (step === 0 && (form.elements.namedItem("confirm") as HTMLInputElement).value !== pwd) {
      setLocalErr("As senhas não conferem.");
      return;
    }
    setLocalErr(null);
    setStep((s) => s + 1);
  }

  return (
    <>
      {/* Barra de etapas sempre visível */}
      <ol className="mt-8 flex w-full max-w-[800px] items-center justify-center gap-3">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-3">
            {i > 0 && <span className={cn("hidden h-px w-16 sm:block", i <= step ? "bg-amber" : "bg-line")} />}
            <span className={cn("flex items-center gap-2.5 pb-2", i === step && "border-b-2 border-amber")}>
              <span className={cn("grid size-8 place-items-center rounded-full text-sm font-bold", i <= step ? "bg-amber" : "bg-neutral-bg text-muted")}>
                {i < step ? "✓" : i + 1}
              </span>
              <span className={cn("text-sm", i === step ? "font-semibold" : "text-muted")}>{s}</span>
            </span>
          </li>
        ))}
      </ol>

      <form ref={formRef} action={action} noValidate={false} className="card mt-6 w-full max-w-[800px] p-8 sm:p-10">
        <FormMessage>{localErr ?? state.error}</FormMessage>

        {/* Etapa 1 — Conta */}
        <fieldset hidden={step !== 0} className="space-y-5">
          <legend className="mb-1 text-[1.75rem] font-bold tracking-tight">Crie sua conta</legend>
          <p className="-mt-3 text-muted">Você usará este e-mail para entrar no back office.</p>
          <Field label="Nome completo" htmlFor="name" error={fe.name}>
            <Input id="name" name="name" required minLength={3} autoComplete="name" />
          </Field>
          <Field label="E-mail" htmlFor="email" error={fe.email}>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </Field>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Senha" htmlFor="password" error={fe.password}>
              <PasswordInput id="password" name="password" required minLength={8} autoComplete="new-password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
              <PasswordRules value={pwd} />
            </Field>
            <Field label="Confirmar senha" htmlFor="confirm">
              <PasswordInput id="confirm" name="confirm" required autoComplete="new-password" />
            </Field>
          </div>
        </fieldset>

        {/* Etapa 2 — Perfil profissional */}
        <fieldset hidden={step !== 1} className="space-y-5">
          <legend className="mb-1 text-[1.75rem] font-bold tracking-tight">Seu perfil profissional</legend>
          <p className="-mt-3 text-muted">Essas informações aparecem na sua vitrine pública.</p>
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="CRECI" htmlFor="creci" error={fe.creci} hint="Validado pela AF antes da publicação do primeiro anúncio.">
              <Input id="creci" name="creci" required={step >= 1} pattern="[0-9.\-A-Za-z]{3,15}" inputMode="numeric" />
            </Field>
            <Field label="UF do CRECI" htmlFor="creciUf" error={fe.creciUf}>
              <Select id="creciUf" name="creciUf" defaultValue="SP" required>
                {UFS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </Select>
            </Field>
            <Field label="Imobiliária (opcional)" htmlFor="agency" error={fe.agency} hint="Será o nome da sua vitrine. Sem imobiliária, usamos seu nome.">
              <Input id="agency" name="agency" />
            </Field>
            <Field label="Telefone / WhatsApp" htmlFor="phone" error={fe.phone}>
              <Input id="phone" name="phone" type="tel" required={step >= 1} minLength={10} placeholder="(11) 98888-0000" autoComplete="tel" />
            </Field>
          </div>
        </fieldset>

        {/* Etapa 3 — Regiões atendidas */}
        <fieldset hidden={step !== 2} className="space-y-5">
          <legend className="mb-1 text-[1.75rem] font-bold tracking-tight">Regiões atendidas</legend>
          <p className="-mt-3 text-muted">Selecione os bairros e cidades onde você atua. Obrigatório para ativar sua vitrine.</p>
          <RegionPicker options={regions} invalid={!!fe.regionIds} />
          <hr className="border-line" />
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="terms" required={step === 2} className="mt-0.5 size-5 accent-amber" />
            <span>
              Aceito os{" "}
              <Link href="/termos" target="_blank" className="font-semibold text-amber-dark underline">
                termos de uso
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" target="_blank" className="font-semibold text-amber-dark underline">
                política de privacidade
              </Link>{" "}
              da AF Soluções Imobiliárias.
            </span>
          </label>
          {fe.terms && <p className="text-xs font-medium text-danger">{fe.terms[0]}</p>}
        </fieldset>

        <div className="mt-8 grid grid-cols-2 gap-4">
          {step > 0 ? (
            <Button type="button" variant="outline" size="lg" onClick={() => setStep((s) => s - 1)}>
              Voltar
            </Button>
          ) : (
            <span />
          )}
          {step < 2 ? (
            <Button type="button" size="lg" onClick={next}>
              Continuar
            </Button>
          ) : (
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Enviando…" : "Concluir cadastro"}
            </Button>
          )}
        </div>
        <p className="mt-5 text-center text-sm">
          Já tem conta?{" "}
          <Link href="/entrar" className="font-semibold text-amber-dark underline">
            Entrar
          </Link>
        </p>
      </form>
    </>
  );
}
