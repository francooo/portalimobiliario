import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cache, Suspense } from "react";
import { ArrowRight, MapPinned, Users } from "lucide-react";
import { StateForm, SubmitButton } from "@/components/account/form-kit";
import { MapEmbed } from "@/components/portal/map-embed";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { Breadcrumb } from "@/components/ui/misc";
import { PROPERTY_TYPES, propertyHref, typeLabel } from "@/lib/catalog";
import { CONDITIONS, ownerQuery, parseOwnerInput, type OwnerInput } from "@/lib/owner-estimate";
import { searchHref } from "@/lib/search-url";
import { getSessionUser } from "@/lib/session";
import { formatBRL, formatBRLShort } from "@/lib/utils";
import { getOwnerEstimate, getRegionsForSelect, MIN_SAMPLE } from "@/server/tools";
import { requestOwnerContactAction } from "@/server/tools-actions";

export const metadata: Metadata = {
  title: "Quanto vale meu imóvel? Estimativa para proprietários",
  description: "Descubra uma faixa inicial de valor a partir de anúncios da região e fale com um corretor que atende seu bairro.",
};

/** Resultado e comparáveis usam a mesma consulta: uma vez por requisição. */
const estimate = cache((key: string) => getOwnerEstimate(JSON.parse(key) as OwnerInput));

type SP = PageProps<"/proprietarios/avaliar-imovel">["searchParams"];

/* ---------- Etapa 1: dados do imóvel (GET: o resultado fica na URL, sem dados pessoais) ---------- */
async function PropertyForm({ searchParams }: { searchParams: SP }) {
  const [sp, regions] = await Promise.all([searchParams, getRegionsForSelect()]);
  const i = parseOwnerInput(sp);
  const v = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  return (
    <form action="/proprietarios/avaliar-imovel#resultado" className="card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Conte um pouco sobre o imóvel</h2>
          <p className="text-sm text-muted">As informações ajudam a aproximar a estimativa.</p>
        </div>
        <Badge tone="neutral" pill>Etapa 1 de 2</Badge>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Tipo de imóvel" htmlFor="tipo">
          <Select id="tipo" name="tipo" defaultValue={i?.type ?? (v("tipo") || "apartamento")} required>
            {PROPERTY_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        </Field>
        <Field label="Finalidade" htmlFor="finalidade">
          <Select id="finalidade" name="finalidade" defaultValue={i?.purpose ?? (v("finalidade") || "venda")} required>
            <option value="venda">Venda</option>
            <option value="aluguel">Aluguel</option>
          </Select>
        </Field>
        <Field label="Bairro" htmlFor="bairro" className="sm:col-span-2">
          <Select id="bairro" name="bairro" defaultValue={i?.region ?? v("bairro")} required>
            <option value="" disabled>Selecione o bairro</option>
            {regions.map((r) => <option key={r.slug} value={r.slug}>{r.neighborhood}, {r.city} - {r.uf}</option>)}
          </Select>
        </Field>
        <Field label="Área útil (m²)" htmlFor="area">
          <Input id="area" name="area" type="number" min={10} max={100000} defaultValue={i?.area ?? v("area")} required placeholder="Ex.: 82" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Quartos" htmlFor="quartos">
            <Select id="quartos" name="quartos" defaultValue={String(i?.bedrooms ?? 2)}>
              {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 5 ? "5+" : n}</option>)}
            </Select>
          </Field>
          <Field label="Vagas" htmlFor="vagas">
            <Select id="vagas" name="vagas" defaultValue={String(i?.parking ?? 1)}>
              {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 4 ? "4+" : n}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Estado de conservação" htmlFor="estado">
          <Select id="estado" name="estado" defaultValue={i?.condition ?? "bom"}>
            {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </Field>
        <Field label="Condomínio mensal (R$)" htmlFor="cond" hint="Opcional">
          <Input id="cond" name="cond" type="number" min={0} defaultValue={i?.condoFee ?? v("cond")} placeholder="Ex.: 1180" />
        </Field>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs text-muted">Não pedimos o endereço nesta etapa. Nada aqui é publicado.</p>
        <Button type="submit">
          Ver estimativa <ArrowRight className="size-4" />
        </Button>
      </div>
    </form>
  );
}

/* ---------- Resultado + etapa 2 (contato) ---------- */
async function Result({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const input = parseOwnerInput(sp);
  if (!input) return <HowItWorks />;
  const [est, user] = await Promise.all([estimate(JSON.stringify(input)), getSessionUser()]);
  if (!est) return <HowItWorks />;
  const unit = input.purpose === "aluguel" ? "/mês" : "";
  const pos = est.range && est.range.max > est.range.min ? ((est.range.ref - est.range.min) / (est.range.max - est.range.min)) * 100 : 50;

  return (
    <div className="space-y-6">
      <section id="resultado" className="card scroll-mt-24 border-amber/40 bg-gradient-to-br from-cream/70 to-white p-6" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="cream" pill>Estimativa inicial</Badge>
          <span className="text-sm text-muted">{input.purpose === "venda" ? "Venda" : "Aluguel"} · {est.region.neighborhood}</span>
        </div>
        {est.range ? (
          <>
            <p className="mt-4 text-sm text-muted">Faixa inicial sugerida</p>
            <p className="text-3xl font-bold tracking-tight">
              {formatBRLShort(est.range.min)} – {formatBRLShort(est.range.max)}
              {unit && <span className="text-base font-medium text-muted">{unit}</span>}
            </p>
            <div className="relative mt-5 h-2 rounded-full bg-gradient-to-r from-amber/40 via-amber to-amber/40" aria-hidden>
              <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-amber-dark shadow" style={{ left: `${pos}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>{formatBRLShort(est.range.min)}</span>
              <span>{formatBRLShort(est.range.ref)}</span>
              <span>{formatBRLShort(est.range.max)}</span>
            </div>
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Valor de referência</dt><dd className="font-bold">{formatBRL(est.range.ref)}{unit}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Área considerada</dt><dd className="font-bold">{input.area} m²</dd></div>
              <div className="flex justify-between">
                <dt className="text-muted">Referências {est.scope === "bairro" ? "no bairro" : `em ${est.region.name.split(", ")[1]}`}</dt>
                <dd className="font-bold">{est.sampleSize} anúncios</dd>
              </div>
            </dl>
            {est.scope === "cidade" && (
              <p className="mt-3 text-xs text-amber-dark">Poucos anúncios parecidos em {est.region.neighborhood}: usamos referências da cidade, o que deixa a faixa menos precisa.</p>
            )}
          </>
        ) : (
          <div className="mt-4">
            <p className="text-xl font-bold">Ainda não há referências suficientes</p>
            <p className="mt-1 text-sm text-muted">
              Encontramos {est.sampleSize} {est.sampleSize === 1 ? "anúncio parecido" : "anúncios parecidos"} (mínimo de {MIN_SAMPLE}). Para não arriscar um número, um corretor que conhece {est.region.neighborhood} faz essa avaliação com você.
            </p>
          </div>
        )}
        <ButtonLink href="#contato" block className="mt-5">Quero conversar com um corretor</ButtonLink>
        <p className="mt-3 text-xs text-muted">
          Baseada em preços anunciados de imóveis parecidos, não em vendas fechadas. É uma referência inicial e não substitui avaliação profissional ou laudo; o estado de conservação e os detalhes do imóvel são considerados pelo corretor.
        </p>
      </section>

      <section className="card p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Localização informada</h2>
          <span className="text-sm text-muted">{est.region.neighborhood}, {est.region.uf}</span>
        </div>
        <div className="mt-4 overflow-hidden rounded-xl">
          {est.region.lat && est.region.lng ? (
            <MapEmbed lat={est.region.lat} lng={est.region.lng} marker={false} title={`Mapa de ${est.region.neighborhood}`} />
          ) : (
            <div className="grid h-40 place-items-center bg-paper text-sm text-muted"><MapPinned className="size-6" /></div>
          )}
        </div>
        <p className="mt-2 text-xs text-muted">Região de referência (centro do bairro, não o endereço do imóvel).</p>
      </section>

      <section id="contato" className="card scroll-mt-24 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Fale com um corretor da região</h2>
            <p className="text-sm text-muted">
              {est.brokersInRegion > 0
                ? `${est.brokersInRegion} ${est.brokersInRegion === 1 ? "corretor verificado atende" : "corretores verificados atendem"} ${est.region.neighborhood}.`
                : "Nossa equipe indica um corretor que atenda a região."}
            </p>
          </div>
          <Badge tone="neutral" pill>Etapa 2 de 2</Badge>
        </div>
        <StateForm action={requestOwnerContactAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="query" value={ownerQuery(input)} />
          <Field label="Nome" htmlFor="name">
            <Input id="name" name="name" required minLength={3} maxLength={80} autoComplete="name" defaultValue={user?.name ?? ""} />
          </Field>
          <Field label="Telefone / WhatsApp" htmlFor="phone">
            <Input id="phone" name="phone" required inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" />
          </Field>
          <Field label="E-mail" htmlFor="email">
            <Input id="email" name="email" type="email" required autoComplete="email" defaultValue={user?.email ?? ""} />
          </Field>
          <Field label="CEP do imóvel" htmlFor="cep" hint="Opcional. Só o corretor vê.">
            <Input id="cep" name="cep" inputMode="numeric" placeholder="00000-000" maxLength={9} autoComplete="postal-code" />
          </Field>
          <div className="sm:col-span-2">
            <Checkbox name="consent" required label="Autorizo a AF e o corretor indicado a entrarem em contato sobre este imóvel." />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <p className="flex items-center gap-1.5 text-xs text-muted"><Users className="size-4" /> Seus dados vão só para o corretor indicado.</p>
            <SubmitButton>Pedir contato</SubmitButton>
          </div>
        </StateForm>
      </section>
    </div>
  );
}

async function Comparables({ searchParams }: { searchParams: SP }) {
  const input = parseOwnerInput(await searchParams);
  if (!input) return null;
  const est = await estimate(JSON.stringify(input));
  if (!est || !est.comparables.length) return null;
  const href = searchHref({ purpose: input.purpose, types: [input.type], region: est.scope === "bairro" ? est.region.slug : undefined, comod: [] });
  return (
    <section className="card p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Imóveis semelhantes {est.scope === "bairro" ? "na região" : "na cidade"}</h2>
          <p className="text-sm text-muted">Anúncios ativos usados como referência.</p>
        </div>
        <Link href={href} className="shrink-0 text-sm font-semibold text-amber-dark hover:underline">Ver busca completa →</Link>
      </div>
      <ul className="mt-4 divide-y divide-line">
        {est.comparables.map((c) => (
          <li key={c.id}>
            <Link href={propertyHref(c)} className="flex items-center gap-4 py-3 hover:bg-paper/60">
              <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-paper">
                {c.cover && <Image src={c.cover} alt={c.title} fill sizes="80px" className="object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {typeLabel(c.type)} · {c.bedrooms} quartos · {c.parking} {c.parking === 1 ? "vaga" : "vagas"}
                </span>
                <span className="block text-xs text-muted">{c.neighborhood} · {c.usefulArea} m² · anúncio ativo</span>
              </span>
              <span className="shrink-0 text-sm font-bold">{formatBRLShort(c.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="resultado" className="card scroll-mt-24 p-6">
      <Badge tone="cream" pill>Como funciona</Badge>
      <h2 className="mt-3 text-lg font-bold">Uma faixa de valor a partir do mercado da região</h2>
      <ol className="mt-4 space-y-3 text-sm">
        <li><strong>1.</strong> Você informa tipo, bairro e área do imóvel.</li>
        <li><strong>2.</strong> Comparamos com anúncios ativos parecidos e calculamos o preço por m² do bairro.</li>
        <li><strong>3.</strong> Mostramos uma faixa inicial e quantos anúncios embasam o número.</li>
        <li><strong>4.</strong> Se quiser, um corretor que atende a região refina a avaliação com você.</li>
      </ol>
      <p className="mt-4 rounded-lg bg-paper p-3 text-xs text-muted">É uma referência inicial, não substitui avaliação profissional ou laudo. Com menos de {MIN_SAMPLE} anúncios parecidos, não mostramos faixa.</p>
    </section>
  );
}

export default function Page(props: PageProps<"/proprietarios/avaliar-imovel">) {
  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8">
      <Breadcrumb items={[{ label: "Para proprietários" }, { label: "Estimativa de valor" }]} />
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="cream" pill>Estimativa inicial</Badge>
          <h1 className="mt-2 text-[1.75rem] font-bold tracking-tight md:text-[2rem]">Descubra uma faixa de valor para seu imóvel</h1>
          <p className="mt-1 text-muted">Compare referências da região e receba orientação de um profissional.</p>
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_minmax(0,0.85fr)]">
        <div className="space-y-6">
          <Suspense fallback={<div className="card h-[520px] animate-pulse" />}>
            <PropertyForm searchParams={props.searchParams} />
          </Suspense>
          <Suspense fallback={null}>
            <Comparables searchParams={props.searchParams} />
          </Suspense>
        </div>
        <Suspense fallback={<div className="card h-[420px] animate-pulse" />}>
          <Result searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

