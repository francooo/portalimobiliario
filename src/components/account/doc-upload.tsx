"use client";

import { Loader2, Plus, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { cn } from "@/lib/utils";

const MAX = 4 * 1024 * 1024;
const ACCEPT = "application/pdf,image/jpeg,image/png";

/**
 * Envio de um documento da candidatura. O arquivo vai direto para a rota
 * privada; a página é recarregada para mostrar o novo status.
 */
export function DocUpload({
  applicationId,
  kind,
  label,
  variant = "button",
}: {
  applicationId: string;
  kind: string;
  label: string;
  variant?: "button" | "dropzone";
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();
  const [over, setOver] = useState(false);

  async function send(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (file.size > MAX) return setError("Arquivo acima de 4 MB.");
    if (!ACCEPT.split(",").includes(file.type)) return setError("Use PDF, JPG ou PNG.");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("kind", kind);
      fd.set("file", file);
      const res = await fetch(`/api/locacao/${applicationId}/documentos`, { method: "POST", body: fd });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? "Não foi possível enviar. Tente de novo.");
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const field = (
    <input
      ref={input}
      id={id}
      type="file"
      accept={ACCEPT}
      className="sr-only"
      onChange={(e) => send(e.target.files?.[0])}
      disabled={busy}
    />
  );

  if (variant === "dropzone") {
    return (
      <div>
        <label
          htmlFor={id}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            send(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed border-amber bg-cream/40 px-4 py-4 text-center text-sm transition-colors hover:bg-cream focus-within:ring-2 focus-within:ring-amber/50",
            over && "bg-cream",
          )}
        >
          {field}
          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-dark">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Adicionar {label.toLowerCase()}
          </span>
          <span className="text-xs text-muted">Arraste o arquivo aqui ou selecione no dispositivo · PDF, JPG ou PNG até 4 MB</span>
        </label>
        {error && <p className="mt-1.5 text-xs font-medium text-danger" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="text-right">
      <label
        htmlFor={id}
        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[var(--radius-btn)] border border-line bg-white px-3 text-sm font-semibold hover:bg-paper focus-within:ring-2 focus-within:ring-amber/50"
      >
        {field}
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} {busy ? "Enviando…" : "Enviar arquivo"}
      </label>
      {error && <p className="mt-1 text-xs font-medium text-danger" role="alert">{error}</p>}
    </div>
  );
}
