import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
  {
    variants: {
      tone: {
        amber: "bg-amber text-ink",
        cream: "bg-cream text-amber-dark",
        success: "bg-success-bg text-success",
        neutral: "bg-neutral-bg text-muted",
        info: "bg-info-bg text-info",
        danger: "bg-danger-bg text-danger",
        white: "bg-white text-ink shadow-sm",
      },
      pill: { true: "rounded-full" },
    },
    defaultVariants: { tone: "cream" },
  },
);

export function Badge({
  className,
  tone,
  pill,
  ...props
}: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone, pill }), className)} {...props} />;
}

/** Mapeia status de domínio para o badge do design system. */
const STATUS: Record<string, { label: string; tone: VariantProps<typeof badgeVariants>["tone"] }> = {
  // anúncios
  rascunho: { label: "Rascunho", tone: "neutral" },
  em_analise: { label: "Em análise", tone: "cream" },
  publicado: { label: "Publicado", tone: "success" },
  recusado: { label: "Recusado", tone: "danger" },
  correcao: { label: "Correção solicitada", tone: "cream" },
  suspenso: { label: "Suspenso", tone: "neutral" },
  vendido: { label: "Vendido", tone: "neutral" },
  // visitas
  solicitacao: { label: "Solicitação", tone: "info" },
  a_confirmar: { label: "A confirmar", tone: "cream" },
  confirmada: { label: "Confirmada", tone: "success" },
  cancelada: { label: "Cancelada", tone: "neutral" },
  realizada: { label: "Realizada", tone: "success" },
  // leads
  novo: { label: "Novo", tone: "cream" },
  aberto: { label: "Aberto", tone: "info" },
  em_atendimento: { label: "Em atendimento", tone: "info" },
  ganho: { label: "Ganho", tone: "success" },
  perdido: { label: "Perdido", tone: "neutral" },
  // candidaturas de locação (prefixo evita conflito com anúncios)
  app_rascunho: { label: "Rascunho", tone: "neutral" },
  app_em_analise: { label: "Em análise", tone: "info" },
  app_aprovada: { label: "Aprovada", tone: "success" },
  app_recusada: { label: "Recusada", tone: "danger" },
  app_cancelada: { label: "Cancelada", tone: "neutral" },
  // documentos
  recebido: { label: "Recebido", tone: "success" },
  pendente: { label: "Pendente", tone: "cream" },
  doc_recusado: { label: "Envie outro", tone: "danger" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? { label: status, tone: "neutral" as const };
  return (
    <Badge tone={s.tone} pill className={className}>
      {s.label}
    </Badge>
  );
}
