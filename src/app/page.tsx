import Link from "next/link";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

// Home provisória — substituída pela tela 01 na fase 3 (portal público).
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="container-site flex-1 py-20">
        <p className="kicker">Em construção</p>
        <h1 className="mt-2 text-[2.75rem] leading-tight font-bold tracking-tight">Encontre o lugar certo para viver</h1>
        <p className="mt-3 text-muted">
          Fundação do projeto pronta. Veja os componentes em{" "}
          <Link href="/design-system" className="font-semibold text-amber-dark underline">
            /design-system
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
