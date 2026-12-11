"use client";

import { Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { uploadImage } from "./photo-uploader";

/** Envia o logo para /api/media e guarda o id num campo oculto do formulário. */
export function LogoField({ current }: { current: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(current);
  const [mediaId, setMediaId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remove, setRemove] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <span className="grid size-20 place-items-center overflow-hidden rounded-xl border border-line bg-paper">
        {preview && !remove ? (
          // eslint-disable-next-line @next/next/no-img-element -- mídia própria
          <img src={preview} alt="Logo atual" className="size-full object-contain" />
        ) : (
          <span className="text-xs text-muted">Sem logo</span>
        )}
      </span>
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-hairline px-4 text-sm font-semibold hover:bg-paper"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Enviar logo
        </button>
        {preview && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="removeLogo" checked={remove} onChange={(e) => setRemove(e.target.checked)} className="size-4 accent-amber" />
            Remover logo
          </label>
        )}
        {error && <p className="text-xs text-danger">{error}</p>}
        <p className="text-xs text-muted">JPG, PNG ou WebP, quadrado de preferência.</p>
      </div>
      <input type="hidden" name="logoMediaId" value={mediaId} />
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBusy(true);
          setError(null);
          try {
            const r = await uploadImage(f, "logo");
            setMediaId(r.id);
            setPreview(r.url);
            setRemove(false);
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
