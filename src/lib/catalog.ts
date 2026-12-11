/** Vocabulário do catálogo compartilhado entre servidor e cliente. */

export const PROPERTY_TYPES = [
  { value: "apartamento", label: "Apartamento", plural: "apartamentos", pluralLabel: "Apartamentos" },
  { value: "casa", label: "Casa", plural: "casas", pluralLabel: "Casas" },
  { value: "casa_condominio", label: "Casa em condomínio", plural: "casas-em-condominio", pluralLabel: "Casas em condomínio" },
  { value: "cobertura", label: "Cobertura", plural: "coberturas", pluralLabel: "Coberturas" },
  { value: "studio", label: "Studio", plural: "studios", pluralLabel: "Studios" },
  { value: "comercial", label: "Comercial", plural: "comerciais", pluralLabel: "Imóveis comerciais" },
  { value: "terreno", label: "Terreno", plural: "terrenos", pluralLabel: "Terrenos" },
] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number]["value"];
export type Purpose = "venda" | "aluguel";

export const typeLabel = (t: string) => PROPERTY_TYPES.find((x) => x.value === t)?.label ?? t;
export const typeFromPlural = (p: string) => PROPERTY_TYPES.find((x) => x.plural === p)?.value;
export const typePlural = (t: string) => PROPERTY_TYPES.find((x) => x.value === t)?.plural ?? t;

export const PURPOSE_PATH: Record<Purpose, string> = { venda: "/comprar", aluguel: "/alugar" };

export const SORTS = [
  { value: "relevantes", label: "Mais relevantes" },
  { value: "recentes", label: "Mais recentes" },
  { value: "menor-preco", label: "Menor preço" },
  { value: "maior-preco", label: "Maior preço" },
  { value: "maior-area", label: "Maior área" },
] as const;
export type Sort = (typeof SORTS)[number]["value"];

/** Vitrines temáticas da home (tela 01). */
export const THEMES = [
  { slug: "lancamentos", title: "Lançamentos", subtitle: "Os melhores projetos", href: "/lancamentos", icon: "building" },
  { slug: "alto-padrao", title: "Alto padrão", subtitle: "Viva o extraordinário", href: "/comprar?min=1500000", icon: "crown" },
  { slug: "compactos", title: "Compactos", subtitle: "Praticidade no seu dia a dia", href: "/comprar/studios", icon: "building2" },
  { slug: "casas-em-condominio", title: "Casas em condomínio", subtitle: "Mais segurança para a família", href: "/comprar/casas-em-condominio", icon: "home" },
  { slug: "comercial", title: "Comercial", subtitle: "Seu negócio aqui", href: "/comprar/comerciais", icon: "store" },
  { slug: "para-alugar", title: "Para alugar", subtitle: "Encontre seu próximo lar", href: "/alugar", icon: "key" },
] as const;

/** Código público do imóvel no padrão dos mockups (#4821 / AF-2841). */
export const propertyHref = (p: { slug: string; code: number }) => `/imovel/${p.slug}-${p.code}`;
export const parseCodeFromSlug = (s: string) => {
  const m = s.match(/-(\d+)$/) ?? s.match(/^(\d+)$/);
  return m ? Number(m[1]) : null;
};

export const NEW_DAYS = 14;
