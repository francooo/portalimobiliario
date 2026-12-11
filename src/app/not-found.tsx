import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/misc";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <Logo />
      <span className="mt-4 grid size-20 place-items-center rounded-full bg-cream text-amber-dark">
        <SearchX className="size-9" strokeWidth={1.5} />
      </span>
      <h1 className="text-[1.75rem] font-bold tracking-tight">Não encontramos esta página</h1>
      <p className="max-w-md text-muted">
        O imóvel pode ter sido vendido, alugado ou retirado do ar, ou o endereço foi digitado errado.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/comprar">Buscar imóveis</ButtonLink>
        <ButtonLink href="/" variant="outline">
          Voltar para o início
        </ButtonLink>
      </div>
    </main>
  );
}
