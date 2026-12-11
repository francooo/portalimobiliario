import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { THEMES } from "@/lib/catalog";

export const metadata: Metadata = { title: "Vitrines" };

export default function VitrinesPage() {
  return (
    <main className="container-site py-12">
      <p className="kicker">Vitrines temáticas</p>
      <h1 className="mt-1 text-[2rem] font-bold tracking-tight">Escolha por estilo de vida</h1>
      <p className="mt-1 text-muted">Seleções curadas pela AF como alternativa à busca por filtros.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {THEMES.map((t) => (
          <Link key={t.slug} href={t.href} className="card flex items-center justify-between p-6 transition hover:border-amber">
            <span>
              <span className="block text-lg font-semibold">{t.title}</span>
              <span className="block text-sm text-muted">{t.subtitle}</span>
            </span>
            <ChevronRight className="size-5 text-amber-dark" />
          </Link>
        ))}
      </div>
    </main>
  );
}
