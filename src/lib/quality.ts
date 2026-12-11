/**
 * Qualidade do anúncio (tela 09). Mesma regra no navegador (medidor ao vivo)
 * e no servidor (gravada em properties.quality_pct e checada no envio).
 */
export const MIN_QUALITY = 60;
export const MIN_PHOTO_PX = 1200;
export const MAX_PHOTOS = 30;

export type QualityInput = {
  title?: string | null;
  description?: string | null;
  photos: { width?: number | null; height?: number | null }[];
  usefulArea?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  parking?: number | null;
  street?: string | null;
  cep?: string | null;
  price?: number | null;
  condoFee?: number | null;
  iptu?: number | null;
  type?: string | null;
  amenityCount: number;
  videoUrl?: string | null;
  tourUrl?: string | null;
};

export type QualityItem = { key: string; label: string; weight: number; done: boolean };

const filled = (v: unknown) => v !== null && v !== undefined && v !== "";

export function computeQuality(d: QualityInput) {
  const noCondo = d.type === "casa" || d.type === "terreno";
  const big = d.photos.length > 0 && d.photos.every((p) => Math.max(p.width ?? 0, p.height ?? 0) >= MIN_PHOTO_PX);
  const items: QualityItem[] = [
    { key: "title", label: "Título claro (20+ caracteres)", weight: 10, done: (d.title?.trim().length ?? 0) >= 20 },
    { key: "description", label: "Descrição completa (200+ caracteres)", weight: 15, done: (d.description?.trim().length ?? 0) >= 200 },
    { key: "photos5", label: "Pelo menos 5 fotos", weight: 20, done: d.photos.length >= 5 },
    { key: "photos10", label: "10 fotos ou mais", weight: 10, done: d.photos.length >= 10 },
    { key: "photoSize", label: `Fotos com ${MIN_PHOTO_PX}px ou mais`, weight: 5, done: big },
    {
      key: "specs",
      label: "Área, quartos, banheiros e vagas",
      weight: 10,
      done: (d.usefulArea ?? 0) > 0 && filled(d.bedrooms) && (d.bathrooms ?? 0) > 0 && filled(d.parking),
    },
    { key: "address", label: "Endereço e CEP", weight: 10, done: filled(d.street) && (d.cep?.replace(/\D/g, "").length ?? 0) === 8 },
    {
      key: "costs",
      label: noCondo ? "Preço e IPTU" : "Preço, condomínio e IPTU",
      weight: 10,
      done: (d.price ?? 0) > 0 && filled(d.iptu) && (noCondo || filled(d.condoFee)),
    },
    { key: "amenities", label: "3 ou mais comodidades", weight: 5, done: d.amenityCount >= 3 },
    { key: "media", label: "Vídeo ou tour 360°", weight: 5, done: filled(d.videoUrl) || filled(d.tourUrl) },
  ];
  const pct = items.reduce((acc, i) => acc + (i.done ? i.weight : 0), 0);
  return { pct, items };
}
