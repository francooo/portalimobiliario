"use client";

import { ArrowRight, CheckCircle2, Circle, FileText, Info, Loader2 } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Radio, Select, Textarea } from "@/components/ui/form";
import { Progress, Stepper } from "@/components/ui/misc";
import { PROPERTY_TYPES, typeLabel } from "@/lib/catalog";
import { MIN_QUALITY, computeQuality } from "@/lib/quality";
import { cn, formatBRL } from "@/lib/utils";
import { saveListingAction, type BrokerActionState } from "@/server/broker-actions";
import { PhotoUploader, type PhotoItem } from "./photo-uploader";

export type WizardRegion = { id: number; label: string; mine: boolean };
export type WizardAmenity = { slug: string; label: string };

export type WizardValues = {
  id: string | null;
  status: string | null;
  purpose: "venda" | "aluguel";
  type: string;
  title: string;
  description: string;
  usefulArea: string;
  totalArea: string;
  bedrooms: string;
  suites: string;
  bathrooms: string;
  parking: string;
  floor: string;
  yearBuilt: string;
  price: string;
  condoFee: string;
  iptu: string;
  acceptsFinancing: boolean;
  acceptsExchange: boolean;
  isLaunch: boolean;
  featured: boolean;
  cep: string;
  street: string;
  number: string;
  regionId: string;
  showExactAddress: boolean;
  videoUrl: string;
  tourUrl: string;
  amenities: string[];
  photos: PhotoItem[];
};

const STEPS = ["Dados do imóvel", "Fotos e mídia", "Preço e condições", "Revisão e publicação"];
const FIELD_STEP: Record<string, number> = {
  purpose: 0, type: 0, title: 0, description: 0, usefulArea: 0, totalArea: 0, bedrooms: 0, suites: 0, bathrooms: 0,
  parking: 0, floor: 0, yearBuilt: 0, cep: 0, street: 0, number: 0, regionId: 0, amenities: 0,
  photos: 1, videoUrl: 1, tourUrl: 1, price: 2, condoFee: 2, iptu: 2,
};
const num = (v: string) => (v.trim() === "" ? null : Number(v));

export function ListingWizard({
  initial,
  regions,
  amenities,
}: {
  initial: WizardValues;
  regions: WizardRegion[];
  amenities: WizardAmenity[];
}) {
  const [v, setV] = useState(initial);
  const [step, setStep] = useState(0);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState<BrokerActionState, FormData>(async (prev, fd) => {
    const r = await saveListingAction(prev, fd);
    if (r.ok) {
      setDirty(false);
      if (r.status) setV((p) => ({ ...p, status: r.status! }));
    }
    const first = Object.keys(r.fieldErrors ?? {})[0];
    if (first && FIELD_STEP[first] !== undefined) setStep(FIELD_STEP[first]!);
    return r;
  }, {});

  const set = <K extends keyof WizardValues>(k: K, val: WizardValues[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setDirty(true);
  };
  const setPhotos = (fn: (p: PhotoItem[]) => PhotoItem[]) => {
    setV((p) => ({ ...p, photos: fn(p.photos) }));
    setDirty(true);
  };

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const readyPhotos = v.photos.filter((p) => !p.uploading && !p.error);
  const uploading = v.photos.some((p) => p.uploading);
  const quality = computeQuality({
    ...v,
    usefulArea: num(v.usefulArea),
    bedrooms: num(v.bedrooms),
    bathrooms: num(v.bathrooms),
    parking: num(v.parking),
    price: num(v.price),
    condoFee: num(v.condoFee),
    iptu: num(v.iptu),
    photos: readyPhotos,
    amenityCount: v.amenities.length,
  });

  const payload = JSON.stringify({
    ...v,
    status: undefined,
    regionId: v.regionId || 0,
    photos: readyPhotos.map((p) => ({ mediaId: p.mediaId, url: p.url, alt: p.alt })),
  });

  const errors: Record<string, string | undefined> = {
    ...localErrors,
    ...Object.fromEntries(Object.entries(state.fieldErrors ?? {}).map(([k, m]) => [k, m?.[0]])),
  };

  const validateStep = (i: number) => {
    const e: Record<string, string> = {};
    if (i === 0) {
      if (v.title.trim().length < 5) e.title = "Dê um título com pelo menos 5 caracteres";
      if (!v.regionId) e.regionId = "Escolha o bairro";
    }
    if (i === 2 && !(Number(v.price) > 0)) e.price = "Informe o preço";
    setLocalErrors(e);
    return Object.keys(e).length === 0;
  };
  const next = () => {
    if (validateStep(step)) setStep((s) => Math.min(3, s + 1));
  };

  const published = v.status === "publicado";
  const mineRegions = regions.filter((r) => r.mine);
  const otherRegions = regions.filter((r) => !r.mine);
  const noCondo = v.type === "casa" || v.type === "terreno";
  const region = regions.find((r) => String(r.id) === v.regionId);

  return (
    <form action={action} noValidate>
      <input type="hidden" name="payload" value={payload} />
      <div className="mb-8 overflow-x-auto pb-1">
        <Stepper steps={STEPS} current={step + 1} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="card p-6 sm:p-8">
          {/* ---------- Etapa 1 ---------- */}
          <section hidden={step !== 0} aria-label={STEPS[0]} className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">Dados do imóvel</h2>
              <p className="text-sm text-muted">Informações que aparecem no anúncio e nos filtros da busca.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Finalidade">
                <div className="flex gap-2">
                  {(["venda", "aluguel"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => set("purpose", p)}
                      aria-pressed={v.purpose === p}
                      className={cn("h-11 flex-1 rounded-lg border text-sm font-semibold", v.purpose === p ? "border-amber bg-cream" : "border-hairline")}
                    >
                      {p === "venda" ? "Venda" : "Aluguel"}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Tipo de imóvel" htmlFor="type">
                <Select id="type" value={v.type} onChange={(e) => set("type", e.target.value)}>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Título do anúncio" htmlFor="title" error={errors.title} hint={`${v.title.length}/120 · Ex.: Apartamento 3 quartos com varanda gourmet`}>
              <Input id="title" maxLength={120} value={v.title} onChange={(e) => set("title", e.target.value)} aria-invalid={!!errors.title} />
            </Field>
            <Field label="Descrição" htmlFor="description" hint={`${v.description.trim().length} caracteres · 200 ou mais deixam o anúncio completo`}>
              <Textarea id="description" rows={6} maxLength={5000} value={v.description} onChange={(e) => set("description", e.target.value)} />
            </Field>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {(
                [
                  ["usefulArea", "Área útil (m²)"],
                  ["totalArea", "Área total (m²)"],
                  ["bedrooms", "Quartos"],
                  ["suites", "Suítes"],
                  ["bathrooms", "Banheiros"],
                  ["parking", "Vagas"],
                  ["floor", "Andar"],
                  ["yearBuilt", "Ano de construção"],
                ] as const
              ).map(([k, label]) => (
                <Field key={k} label={label} htmlFor={k} error={errors[k]}>
                  <Input id={k} type="number" inputMode="numeric" min={k === "floor" ? -5 : 0} value={v[k]} onChange={(e) => set(k, e.target.value)} />
                </Field>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-[1fr_2fr_1fr]">
              <Field label="CEP" htmlFor="cep">
                <Input id="cep" inputMode="numeric" maxLength={9} placeholder="00000-000" value={v.cep} onChange={(e) => set("cep", e.target.value)} />
              </Field>
              <Field label="Rua" htmlFor="street">
                <Input id="street" value={v.street} onChange={(e) => set("street", e.target.value)} />
              </Field>
              <Field label="Número" htmlFor="number">
                <Input id="number" value={v.number} onChange={(e) => set("number", e.target.value)} />
              </Field>
            </div>
            <Field label="Bairro" htmlFor="regionId" error={errors.regionId} hint="Não achou o bairro? Adicione em Regiões atendidas.">
              <Select id="regionId" value={v.regionId} onChange={(e) => set("regionId", e.target.value)} aria-invalid={!!errors.regionId}>
                <option value="">Selecione</option>
                {mineRegions.length > 0 && (
                  <optgroup label="Suas regiões">
                    {mineRegions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Outras regiões">
                  {otherRegions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </optgroup>
              </Select>
            </Field>
            <Checkbox
              label="Mostrar o endereço exato no anúncio (sem marcar, aparece só o bairro)"
              checked={v.showExactAddress}
              onChange={(e) => set("showExactAddress", e.target.checked)}
            />

            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Comodidades</legend>
              <div className="flex flex-wrap gap-2">
                {amenities.map((a) => {
                  const on = v.amenities.includes(a.slug);
                  return (
                    <button
                      key={a.slug}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set("amenities", on ? v.amenities.filter((x) => x !== a.slug) : [...v.amenities, a.slug])}
                      className={cn("h-9 rounded-full border px-3.5 text-sm", on ? "border-amber bg-cream font-semibold" : "border-hairline hover:bg-paper")}
                    >
                      {a.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </section>

          {/* ---------- Etapa 2 ---------- */}
          <section hidden={step !== 1} aria-label={STEPS[1]} className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">Fotos do imóvel</h2>
              <p className="text-sm text-muted">A primeira foto será a capa do anúncio. Arraste para reordenar ou use os botões sobre a foto.</p>
            </div>
            <PhotoUploader photos={v.photos} onChange={setPhotos} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Vídeo (YouTube ou Vimeo)" htmlFor="videoUrl" error={errors.videoUrl}>
                <Input id="videoUrl" type="url" placeholder="https://" value={v.videoUrl} onChange={(e) => set("videoUrl", e.target.value)} />
              </Field>
              <Field label="Tour 360°" htmlFor="tourUrl" error={errors.tourUrl}>
                <Input id="tourUrl" type="url" placeholder="https://" value={v.tourUrl} onChange={(e) => set("tourUrl", e.target.value)} />
              </Field>
            </div>
          </section>

          {/* ---------- Etapa 3 ---------- */}
          <section hidden={step !== 2} aria-label={STEPS[2]} className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">Preço e condições</h2>
              <p className="text-sm text-muted">Valores mensais para condomínio e IPTU.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={v.purpose === "aluguel" ? "Aluguel (R$/mês)" : "Preço de venda (R$)"} htmlFor="price" error={errors.price} hint={Number(v.price) > 0 ? formatBRL(Number(v.price)) : undefined}>
                <Input id="price" type="number" inputMode="numeric" min={0} step={1000} value={v.price} onChange={(e) => set("price", e.target.value)} aria-invalid={!!errors.price} />
              </Field>
              {!noCondo && (
                <Field label="Condomínio (R$/mês)" htmlFor="condoFee">
                  <Input id="condoFee" type="number" inputMode="numeric" min={0} value={v.condoFee} onChange={(e) => set("condoFee", e.target.value)} />
                </Field>
              )}
              <Field label="IPTU (R$/mês)" htmlFor="iptu">
                <Input id="iptu" type="number" inputMode="numeric" min={0} value={v.iptu} onChange={(e) => set("iptu", e.target.value)} />
              </Field>
            </div>
            <div className="flex flex-col gap-3">
              {v.purpose === "venda" && (
                <>
                  <Checkbox label="Aceita financiamento" checked={v.acceptsFinancing} onChange={(e) => set("acceptsFinancing", e.target.checked)} />
                  <Checkbox label="Aceita permuta" checked={v.acceptsExchange} onChange={(e) => set("acceptsExchange", e.target.checked)} />
                </>
              )}
              <Checkbox label="É lançamento (aparece em /lançamentos)" checked={v.isLaunch} onChange={(e) => set("isLaunch", e.target.checked)} />
            </div>
          </section>

          {/* ---------- Etapa 4 ---------- */}
          <section hidden={step !== 3} aria-label={STEPS[3]} className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">Revisão e publicação</h2>
              <p className="text-sm text-muted">
                {published
                  ? "Mudanças só de preço e condições valem na hora. Outras mudanças passam por nova análise."
                  : "O anúncio passa pela moderação da equipe AF antes de ir ao ar."}
              </p>
            </div>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Finalidade", v.purpose === "venda" ? "Venda" : "Aluguel"],
                ["Tipo", typeLabel(v.type)],
                ["Título", v.title || "—"],
                ["Bairro", region?.label ?? "—"],
                ["Preço", Number(v.price) > 0 ? formatBRL(Number(v.price)) : "—"],
                ["Fotos", `${readyPhotos.length}`],
                ["Quartos / banheiros / vagas", `${v.bedrooms || 0} / ${v.bathrooms || 0} / ${v.parking || 0}`],
                ["Visibilidade", v.featured ? "Destaque" : "Padrão"],
              ].map(([k, val]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-semibold">{val}</dd>
                </div>
              ))}
            </dl>
            {quality.pct < MIN_QUALITY && (
              <p className="rounded-lg bg-cream p-3 text-sm">
                A qualidade está em <b>{quality.pct}%</b>. Para enviar à análise, chegue a {MIN_QUALITY}% com os itens ao lado.
              </p>
            )}
          </section>

          {(state.error || state.message) && (
            <p role="status" className={cn("mt-6 rounded-lg p-3 text-sm", state.error ? "bg-danger-bg text-danger" : "bg-success-bg text-success")}>
              {state.error ?? state.message}
            </p>
          )}
        </div>

        {/* ---------- Coluna lateral ---------- */}
        <aside className="space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-bold">Qualidade do anúncio</h2>
            <p className={cn("mt-2 text-4xl font-bold", quality.pct >= MIN_QUALITY ? "text-amber-dark" : "text-muted")}>{quality.pct}%</p>
            <Progress value={quality.pct} className="mt-3" />
            <ul className="mt-5 space-y-2.5">
              {quality.items.map((it) => (
                <li key={it.key} className="flex items-center gap-2.5 text-sm">
                  {it.done ? <CheckCircle2 className="size-5 shrink-0 text-success" /> : <Circle className="size-5 shrink-0 text-line" />}
                  <span className={it.done ? "" : "text-muted"}>{it.label}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex gap-2 border-t border-line pt-4 text-xs text-muted">
              <Info className="size-4 shrink-0" /> Mínimo de {MIN_QUALITY}% e 3 fotos para enviar à análise.
            </p>
          </div>

          <fieldset className="card space-y-4 p-6">
            <legend className="sr-only">Visibilidade na vitrine</legend>
            <h2 className="text-lg font-bold">Visibilidade na vitrine</h2>
            <Radio
              name="visibility"
              checked={!v.featured}
              onChange={() => set("featured", false)}
              label={
                <>
                  <span className="block font-semibold">Padrão</span>
                  <span className="text-muted">Seu anúncio aparece na vitrine normalmente.</span>
                </>
              }
            />
            <Radio
              name="visibility"
              checked={v.featured}
              onChange={() => set("featured", true)}
              label={
                <>
                  <span className="flex items-center gap-2 font-semibold">
                    Destaque <Badge tone="amber">Novo</Badge>
                  </span>
                  <span className="text-muted">Mais visibilidade para o seu imóvel. Sujeito à curadoria da equipe AF.</span>
                </>
              }
            />
          </fieldset>
        </aside>
      </div>

      {/* ---------- Barra de ações ---------- */}
      <div className="sticky bottom-0 z-20 -mx-6 mt-8 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-6 py-4 backdrop-blur lg:-mx-8 lg:px-8">
        {!published && (
          <Button type="submit" name="intent" value="draft" variant="outline" disabled={pending || uploading}>
            <FileText className="size-5" /> {!v.status || v.status === "rascunho" ? "Salvar rascunho" : "Salvar sem enviar"}
          </Button>
        )}
        {uploading && (
          <span className="inline-flex items-center gap-2 text-sm text-muted">
            <Loader2 className="size-4 animate-spin" /> Enviando fotos…
          </span>
        )}
        <div className="ml-auto flex gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
              Voltar
            </Button>
          )}
          {step < 3 ? (
            <Button type="button" onClick={next}>
              Continuar para {STEPS[step + 1]!.toLowerCase()} <ArrowRight className="size-5" />
            </Button>
          ) : (
            <Button type="submit" name="intent" value="submit" disabled={pending || uploading}>
              {pending ? <Loader2 className="size-5 animate-spin" /> : null}
              {published ? "Salvar alterações" : v.status === "em_analise" ? "Salvar e manter em análise" : "Enviar para análise"}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
