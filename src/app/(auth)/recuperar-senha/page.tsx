import type { Metadata } from "next";
import { Info } from "lucide-react";
import { Logo } from "@/components/ui/misc";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen flex-col items-center bg-paper px-6 py-12">
      <Logo />
      <div className="card mt-10 w-full max-w-[540px] p-8 text-center sm:p-10">
        <ForgotForm />
      </div>
      <div className="mt-6 flex w-full max-w-[540px] items-center gap-3 rounded-xl bg-cream px-5 py-4 text-sm">
        <Info className="size-5 shrink-0 text-amber-dark" />
        O link expira em 30 minutos. Verifique também sua caixa de spam.
      </div>
      <p className="mt-6 text-sm text-muted">
        Precisa de ajuda?{" "}
        <a href="mailto:suporte@afsolucoes.com.br" className="font-semibold text-amber-dark">
          Fale com o suporte
        </a>
      </p>
    </main>
  );
}
