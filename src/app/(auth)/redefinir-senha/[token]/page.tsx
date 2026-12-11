import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/ui/misc";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Criar nova senha", robots: { index: false } };

async function TokenForm({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ResetForm token={token} />;
}

export default function ResetPasswordPage({ params }: PageProps<"/redefinir-senha/[token]">) {
  return (
    <main className="flex min-h-screen flex-col items-center bg-paper px-6 py-12">
      <Logo />
      <div className="card mt-10 w-full max-w-[540px] p-8 sm:p-10">
        <h1 className="text-center text-[1.75rem] font-bold">Criar nova senha</h1>
        <p className="mt-2 text-center text-muted">Escolha uma senha que você não usa em outros sites.</p>
        <Suspense fallback={<div className="h-64" />}>
          <TokenForm params={params} />
        </Suspense>
      </div>
    </main>
  );
}
