import type { Metadata } from "next";
import { Check } from "lucide-react";
import { Suspense } from "react";
import { Logo } from "@/components/ui/misc";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

const BENEFITS = [
  "Publique seus imóveis em minutos",
  "Acompanhe visitas e contatos em tempo real",
  "Gerencie sua vitrine e suas regiões de atendimento",
];

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Painel de marca */}
      <section className="relative hidden overflow-hidden bg-amber px-14 py-12 lg:flex lg:flex-col">
        <div aria-hidden className="absolute -right-24 top-24 size-[420px] rotate-45 rounded-[80px] border border-white/30" />
        <div aria-hidden className="absolute -right-10 bottom-[-120px] size-[360px] rotate-45 rounded-[80px] border border-white/25" />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative my-auto max-w-xl">
          <h1 className="text-[3.25rem] leading-[1.05] font-extrabold tracking-tight">
            O back office dos corretores que anunciam na AF Soluções Imobiliárias.
          </h1>
          <ul className="mt-10 space-y-5">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-center gap-4 text-lg">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white">
                  <Check className="size-5" strokeWidth={2.5} />
                </span>
                {b}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm">AF Soluções Imobiliárias · Portal de imóveis</p>
      </section>

      {/* Formulário */}
      <section className="flex items-center justify-center bg-paper px-6 py-12">
        <div className="card w-full max-w-[520px] p-8 sm:p-10">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-center text-[1.75rem] font-bold tracking-tight">Acessar sua conta</h2>
          <p className="mt-1 text-center text-muted">Entre com seu e-mail e senha.</p>
          <Suspense fallback={<div className="h-80" />}>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
