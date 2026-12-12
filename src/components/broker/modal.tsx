"use client";

import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Diálogo nativo com botão de abertura. */
export function Modal({
  trigger,
  title,
  children,
  triggerVariant = "outline",
  triggerClassName,
  block,
}: {
  trigger: ReactNode;
  title: string;
  children: ReactNode;
  triggerVariant?: "primary" | "outline" | "secondary" | "ghost" | "link";
  triggerClassName?: string;
  block?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <Button type="button" variant={triggerVariant} block={block} className={triggerClassName} onClick={() => ref.current?.showModal()}>
        {trigger}
      </Button>
      <dialog ref={ref} className="m-auto w-[min(520px,94vw)] rounded-2xl p-0 backdrop:bg-black/50" aria-label={title}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={close} className="grid size-9 place-items-center rounded-full hover:bg-paper" aria-label="Fechar">
            <X className="size-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </dialog>
    </>
  );
}

export function FormFeedback({
  state,
}: {
  state: { error?: string; message?: string; fieldErrors?: Record<string, string[] | undefined> };
}) {
  const fields = Object.values(state.fieldErrors ?? {}).flatMap((m) => m ?? []);
  if (!state.error && !state.message && !fields.length) return null;
  const bad = Boolean(state.error || fields.length);
  return (
    <div role="status" className={bad ? "rounded-lg bg-danger-bg p-3 text-sm text-danger" : "rounded-lg bg-success-bg p-3 text-sm text-success"}>
      {state.error ?? state.message}
      {fields.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {fields.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
