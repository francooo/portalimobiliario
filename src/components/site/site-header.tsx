import Link from "next/link";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";

export const PUBLIC_NAV = [
  { href: "/comprar", label: "Comprar" },
  { href: "/alugar", label: "Alugar" },
  { href: "/lancamentos", label: "Lançamentos" },
  { href: "/vitrines", label: "Vitrines" },
  { href: "/proprietarios/avaliar-imovel", label: "Para proprietários" },
];

/**
 * Cabeçalho do portal público (telas 01–04, 11, 14–16).
 * `account` é o slot do lado direito (Entrar / avatar), resolvido por sessão
 * dentro de <Suspense> pela página/layout.
 */
export function SiteHeader({ account }: { account?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center gap-8 px-6">
        <Logo />
        <nav aria-label="Principal" className="hidden items-center gap-6 lg:flex">
          {PUBLIC_NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm font-medium text-ink hover:text-amber-dark">
              {n.label}
            </Link>
          ))}
        </nav>
        <form action="/busca" className="relative hidden max-w-md flex-1 md:block">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            name="q"
            placeholder="Busque por bairro, cidade ou código"
            aria-label="Buscar imóveis"
            className="h-11 w-full rounded-lg border border-hairline bg-white pr-3 pl-10 text-sm placeholder:text-muted focus:border-amber focus:outline-none"
          />
        </form>
        <div className="ml-auto flex items-center gap-4">
          {account ?? <DefaultAccount />}
          <ButtonLink href="/cadastro" size="md">
            Anunciar imóvel
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}

export function DefaultAccount() {
  return (
    <Link href="/entrar" className="text-sm font-semibold text-ink hover:text-amber-dark">
      Entrar
    </Link>
  );
}
