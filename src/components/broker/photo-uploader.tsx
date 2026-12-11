"use client";

import { ArrowLeft, ArrowRight, CloudUpload, Loader2, Star, X } from "lucide-react";
import { useRef, useState } from "react";
import { MAX_PHOTOS, MIN_PHOTO_PX } from "@/lib/quality";
import { cn } from "@/lib/utils";

export type PhotoItem = {
  key: string;
  mediaId: string | null;
  url: string;
  width: number | null;
  height: number | null;
  alt: string | null;
  uploading?: boolean;
  error?: string;
};

const MAX_SIDE = 1920;

/** Reduz para no máximo 1920px e converte para WebP (JPEG se o navegador não gerar WebP). */
async function compress(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const width = Math.round(bmp.width * scale);
  const height = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const toBlob = (type: string, q: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
  let blob = await toBlob("image/webp", 0.82);
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg", 0.85);
  if (!blob) throw new Error("Não foi possível processar a imagem.");
  return { blob, width, height };
}

export async function uploadImage(file: File, kind: "foto" | "logo") {
  const { blob, width, height } = await compress(file);
  const fd = new FormData();
  fd.set("file", new File([blob], file.name.replace(/\.\w+$/, "") + (blob.type === "image/webp" ? ".webp" : ".jpg"), { type: blob.type }));
  fd.set("kind", kind);
  fd.set("width", String(width));
  fd.set("height", String(height));
  const res = await fetch("/api/media", { method: "POST", body: fd });
  const json = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: string };
  if (!res.ok || !json.id) throw new Error(json.error ?? "Falha no envio.");
  return { id: json.id, url: json.url!, width, height };
}

export function PhotoUploader({ photos, onChange }: { photos: PhotoItem[]; onChange: (fn: (prev: PhotoItem[]) => PhotoItem[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    const room = MAX_PHOTOS - photos.length;
    if (list.length > room) setNotice(`Limite de ${MAX_PHOTOS} fotos: ${list.length - Math.max(room, 0)} não foram adicionadas.`);
    else setNotice(null);
    for (const file of list.slice(0, Math.max(room, 0))) {
      const key = crypto.randomUUID();
      const preview = URL.createObjectURL(file);
      onChange((p) => [...p, { key, mediaId: null, url: preview, width: null, height: null, alt: null, uploading: true }]);
      uploadImage(file, "foto")
        .then((r) => onChange((p) => p.map((x) => (x.key === key ? { ...x, mediaId: r.id, url: r.url, width: r.width, height: r.height, uploading: false } : x))))
        .catch((e: Error) => onChange((p) => p.map((x) => (x.key === key ? { ...x, uploading: false, error: e.message } : x))))
        .finally(() => URL.revokeObjectURL(preview));
    }
  };

  const move = (key: string, to: number) =>
    onChange((p) => {
      const from = p.findIndex((x) => x.key === key);
      if (from < 0 || to < 0 || to >= p.length) return p;
      const next = [...p];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it!);
      return next;
    });

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          if (dragKey) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          if (dragKey) return;
          e.preventDefault();
          setOver(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          over ? "border-amber bg-cream" : "border-hairline hover:bg-paper",
        )}
      >
        <CloudUpload className="size-10 text-muted" strokeWidth={1.4} />
        <span className="font-semibold">Arraste as fotos aqui ou clique para enviar</span>
        <span className="text-sm text-muted">
          JPG, PNG ou WebP · até {MAX_PHOTOS} fotos · ideal {MIN_PHOTO_PX}px ou mais
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {notice && <p className="mt-2 text-sm text-amber-dark">{notice}</p>}

      {photos.length > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3">
          {photos.map((ph, i) => {
            const small = ph.width !== null && Math.max(ph.width, ph.height ?? 0) < MIN_PHOTO_PX;
            return (
              <li
                key={ph.key}
                draggable={!ph.uploading}
                onDragStart={() => setDragKey(ph.key)}
                onDragEnd={() => setDragKey(null)}
                onDragOver={(e) => dragKey && e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragKey) move(dragKey, i);
                  setDragKey(null);
                }}
                className={cn("group relative aspect-[4/3] overflow-hidden rounded-xl bg-paper", dragKey === ph.key && "opacity-50")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:) e mídia própria */}
                <img src={ph.url} alt={ph.alt ?? `Foto ${i + 1}`} className="size-full object-cover" />
                {i === 0 && <span className="absolute top-2 left-2 rounded-md bg-amber px-2 py-0.5 text-xs font-bold">Capa</span>}
                {ph.uploading && (
                  <span className="absolute inset-0 grid place-items-center bg-white/60">
                    <Loader2 className="size-6 animate-spin" aria-label="Enviando" />
                  </span>
                )}
                {ph.error && (
                  <span className="absolute inset-x-0 bottom-0 bg-danger px-2 py-1 text-xs font-medium text-white">{ph.error}</span>
                )}
                {small && !ph.error && (
                  <span className="absolute inset-x-0 bottom-0 bg-ink/75 px-2 py-1 text-xs text-white">Abaixo de {MIN_PHOTO_PX}px</span>
                )}
                <button
                  type="button"
                  onClick={() => onChange((p) => p.filter((x) => x.key !== ph.key))}
                  className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-white shadow"
                  aria-label={`Remover foto ${i + 1}`}
                >
                  <X className="size-4" />
                </button>
                <div className="absolute right-2 bottom-2 flex gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                  {i > 0 && (
                    <>
                      <button type="button" onClick={() => move(ph.key, 0)} className="grid size-8 place-items-center rounded-full bg-white shadow" aria-label={`Usar foto ${i + 1} como capa`}>
                        <Star className="size-4" />
                      </button>
                      <button type="button" onClick={() => move(ph.key, i - 1)} className="grid size-8 place-items-center rounded-full bg-white shadow" aria-label={`Mover foto ${i + 1} para trás`}>
                        <ArrowLeft className="size-4" />
                      </button>
                    </>
                  )}
                  {i < photos.length - 1 && (
                    <button type="button" onClick={() => move(ph.key, i + 1)} className="grid size-8 place-items-center rounded-full bg-white shadow" aria-label={`Mover foto ${i + 1} para frente`}>
                      <ArrowRight className="size-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
