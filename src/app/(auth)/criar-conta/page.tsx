import type { Metadata } from "next";
import { Logo } from "@/components/ui/misc";
import { ClientSignupForm } from "./client-form";

export const metadata: Metadata = { title: "Criar conta" };

export default function ClientSignupPage() {
  return (
    <main className="flex min-h-screen flex-col items-center bg-paper px-6 py-12">
      <Logo />
      <div className="card mt-10 w-full max-w-[540px] p-8 sm:p-10">
        <h1 className="text-[1.75rem] font-bold tracking-tight">Crie sua conta grátis</h1>
        <p className="mt-1 text-muted">Salve buscas, receba alertas de imóveis novos e acompanhe suas visitas.</p>
        <ClientSignupForm />
      </div>
    </main>
  );
}
