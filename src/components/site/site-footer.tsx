import Link from "next/link";
import { Logo } from "@/components/ui/misc";

const COLS = [
  {
    title: "Imóveis",
    links: [
      ["Comprar", "/comprar"],
      ["Alugar", "/alugar"],
      ["Lançamentos", "/lancamentos"],
      ["Vitrines", "/vitrines"],
    ],
  },
  {
    title: "Ferramentas",
    links: [
      ["Planejador de custos", "/comprar/planejador-de-custos"],
      ["Avaliar meu imóvel", "/proprietarios/avaliar-imovel"],
      ["Buscas salvas", "/minha-conta/buscas-salvas"],
    ],
  },
  {
    title: "Corretores",
    links: [
      ["Anunciar imóvel", "/cadastro"],
      ["Entrar no painel", "/entrar"],
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="container-site grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo dark />
          <p className="mt-3 max-w-xs text-sm text-white/70">O lugar certo para o seu próximo capítulo.</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <p className="text-sm font-semibold">{c.title}</p>
            <ul className="mt-3 space-y-2">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-white/70 hover:text-amber">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-white/60">
          <span>© 2026 AF Soluções Imobiliárias. Todos os direitos reservados.</span>
          <span className="flex gap-4">
            <Link href="/termos" className="hover:text-white">Termos de uso</Link>
            <Link href="/privacidade" className="hover:text-white">Política de privacidade</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
