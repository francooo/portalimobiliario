/**
 * Mapa via OpenStreetMap embed: sem chave de API e sem JS no cliente.
 * Na busca ("Ver no mapa") usamos os limites dos resultados com `boundsOf`.
 */
export function MapEmbed({
  lat,
  lng,
  zoom = 0.012,
  marker = true,
  title,
  className = "h-72",
  bounds,
}: {
  lat: number;
  lng: number;
  zoom?: number;
  marker?: boolean;
  title: string;
  className?: string;
  bounds?: { minLat: number; maxLat: number; minLng: number; maxLng: number };
}) {
  const b = bounds ?? { minLat: lat - zoom, maxLat: lat + zoom, minLng: lng - zoom * 1.6, maxLng: lng + zoom * 1.6 };
  const bbox = [b.minLng, b.minLat, b.maxLng, b.maxLat].map((n) => n.toFixed(5)).join(",");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik${marker ? `&marker=${lat},${lng}` : ""}`;
  return (
    <iframe
      title={title}
      src={src}
      loading="lazy"
      className={`w-full rounded-[var(--radius-card)] border border-line ${className}`}
      referrerPolicy="no-referrer"
    />
  );
}

export function boundsOf(points: { lat: number | null; lng: number | null }[], pad = 0.01) {
  const pts = points.filter((p): p is { lat: number; lng: number } => p.lat != null && p.lng != null);
  if (!pts.length) return null;
  return {
    minLat: Math.min(...pts.map((p) => p.lat)) - pad,
    maxLat: Math.max(...pts.map((p) => p.lat)) + pad,
    minLng: Math.min(...pts.map((p) => p.lng)) - pad,
    maxLng: Math.max(...pts.map((p) => p.lng)) + pad,
    center: { lat: pts.reduce((a, p) => a + p.lat, 0) / pts.length, lng: pts.reduce((a, p) => a + p.lng, 0) / pts.length },
  };
}
