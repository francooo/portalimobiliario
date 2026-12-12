import type { Metadata } from "next";
import { Suspense } from "react";
import { CostPlanner, type PlannerInitial } from "@/components/tools/cost-planner";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumb } from "@/components/ui/misc";
import { FIRST_HOME_REGISTRY_DISCOUNT } from "@/lib/costs";
import { getCostRules } from "@/server/tools";

export const metadata: Metadata = {
  title: "Planejador de custos de compra",
  description: "Estime ITBI, escritura, registro e outras despesas além do valor do imóvel.",
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Planner({ searchParams }: { searchParams: PageProps<"/comprar/planejador-de-custos">["searchParams"] }) {
  const [rules, sp] = await Promise.all([getCostRules(), searchParams]);
  if (!rules.length) {
    return <p className="card p-6 text-sm text-muted">Ainda não há taxas cadastradas. Fale com um corretor para estimar os custos da compra.</p>;
  }
  const value = Number(one(sp.valor));
  const city = one(sp.cidade) ?? "";
  // aceita o id da regra ou "Cidade-UF" (link vindo do anúncio)
  const byName = rules.find((r) => `${r.city}-${r.uf}`.toLowerCase() === city.toLowerCase());
  const initial: PlannerInitial = {
    value: Number.isFinite(value) && value > 0 && value < 1e10 ? Math.round(value) : 890_000,
    ruleId: rules.find((r) => String(r.id) === city)?.id ?? byName?.id ?? rules[0]!.id,
    mode: one(sp.tipo) === "financiado" ? "financiado" : "avista",
    firstHome: one(sp.primeiro) === "1",
    includeCosts: one(sp.custos) !== "0",
  };
  return <CostPlanner rules={rules} initial={initial} />;
}

const GUIDE = [
  ["ITBI", "Imposto municipal sobre a transmissão do imóvel. A alíquota e a base de cálculo (valor de compra ou valor venal de referência, o que for maior) mudam de cidade para cidade."],
  ["Escritura pública", "Lavrada em tabelionato de notas nas compras à vista. No financiamento bancário, o próprio contrato do banco tem força de escritura."],
  ["Registro do imóvel", `Feito no cartório de registro de imóveis; é o que transfere a propriedade. Na primeira aquisição residencial financiada pelo SFH, a lei prevê redução de ${FIRST_HOME_REGISTRY_DISCOUNT * 100}% nos emolumentos.`],
  ["Avaliação e certidões", "Certidões do imóvel e dos vendedores, despachante e taxas avulsas. No financiamento, o banco também cobra avaliação do imóvel e tarifas de contratação."],
] as const;

export default function Page(props: PageProps<"/comprar/planejador-de-custos">) {
  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8">
      <Breadcrumb items={[{ label: "Comprar", href: "/comprar" }, { label: "Planejador de custos" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="cream" pill>Ferramenta gratuita</Badge>
          <h1 className="mt-2 text-[1.75rem] font-bold tracking-tight md:text-[2rem]">Quanto custa comprar este imóvel?</h1>
          <p className="mt-1 text-muted">Planeje os principais custos além do valor de compra.</p>
        </div>
        <ButtonLink href="#como-calculamos" variant="secondary">Como calculamos?</ButtonLink>
      </div>

      <div className="mt-6">
        <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[var(--radius-card)] bg-white" />}>
          <Planner searchParams={props.searchParams} />
        </Suspense>
      </div>

      <section id="como-calculamos" className="card mt-8 scroll-mt-24 p-6">
        <h2 className="text-lg font-bold">Como calculamos</h2>
        <p className="mt-1 text-sm text-muted">
          Aplicamos ao valor de compra as taxas cadastradas para o município escolhido. É uma estimativa para planejamento, não uma cotação: confirme os valores com o
          cartório, a prefeitura e o banco antes de fechar negócio.
        </p>
        <dl className="mt-5 grid gap-5 md:grid-cols-2">
          {GUIDE.map(([t, d]) => (
            <div key={t} className="rounded-xl border border-line p-4">
              <dt className="font-semibold">{t}</dt>
              <dd className="mt-1 text-sm text-muted">{d}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
