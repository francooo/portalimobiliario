import type { Metadata } from "next";
import { Eye, Home, MessageSquare, Users } from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Radio, Select } from "@/components/ui/form";
import { Avatar, Kpi, Pagination, Progress, Stepper } from "@/components/ui/misc";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const COLORS = [
  ["amber", "#F5B301", "Ação, CTA, destaque"],
  ["amber-dark", "#B57F00", "Kicker e links sobre claro"],
  ["cream", "#FFF4D6", "Item ativo, aviso, em análise"],
  ["paper", "#FAF8F2", "Fundo das páginas"],
  ["ink", "#262626", "Texto e sidebar do admin"],
  ["muted", "#6B6B6B", "Texto de apoio"],
  ["hairline", "#E8DFCC", "Bordas de campos"],
  ["success", "#1E7B45", "Publicado, confirmado"],
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-6">
      <h2 className="mb-5 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <>
      <SiteHeader />
      <main className="container-site space-y-6 py-10">
        <div>
          <p className="kicker">Fundamento</p>
          <h1 className="text-[2rem] font-bold tracking-tight">Sistema visual AF</h1>
          <p className="mt-1 text-muted">
            Amarelo âmbar como cor de ação, branco e areia como superfícies, grafite como texto.
          </p>
        </div>

        <Section title="Cores">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {COLORS.map(([name, hex, use]) => (
              <div key={name}>
                <div className="h-16 rounded-xl border border-line" style={{ background: hex }} />
                <p className="mt-2 text-sm font-semibold">{name}</p>
                <p className="text-xs text-muted">
                  {hex} · {use}
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Tipografia — Inter, escala 12 / 14 / 16 / 20 / 32 / 44">
          <div className="space-y-2">
            <p className="text-[2.75rem] leading-tight font-bold">Encontre o lugar certo</p>
            <p className="text-[2rem] font-bold">Destaques da semana</p>
            <p className="text-xl font-semibold">Fale com o corretor</p>
            <p className="max-w-[65ch] text-base">Texto de apoio em grafite, 1,5 de entrelinha, largura máxima de 65 caracteres.</p>
            <p className="text-sm text-muted">Texto secundário 14px</p>
            <p className="text-xs text-muted">Legenda 12px</p>
          </div>
        </Section>

        <Section title="Botões">
          <div className="flex flex-wrap gap-3">
            <Button>Buscar imóveis</Button>
            <Button variant="outline">Agendar visita</Button>
            <Button variant="secondary">Exportar</Button>
            <Button variant="success">Aprovar</Button>
            <Button variant="dark">Escuro</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="link">Ver todos</Button>
            <Button disabled>Desabilitado</Button>
          </div>
        </Section>

        <Section title="Status e selos">
          <div className="flex flex-wrap gap-2">
            {["publicado", "em_analise", "rascunho", "recusado", "confirmada", "a_confirmar", "solicitacao", "novo", "recebido", "pendente"].map((s) => (
              <StatusBadge key={s} status={s} />
            ))}
            <Badge tone="amber">Destaque</Badge>
            <Badge tone="white">Novo</Badge>
          </div>
        </Section>

        <Section title="Formulário">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="E-mail" htmlFor="ds-email" hint="Usamos para enviar a confirmação.">
              <Input id="ds-email" placeholder="corretor@imobiliaria.com.br" />
            </Field>
            <Field label="UF" htmlFor="ds-uf">
              <Select id="ds-uf" defaultValue="SP">
                <option>SP</option>
                <option>RJ</option>
              </Select>
            </Field>
            <Field label="CRECI" htmlFor="ds-creci" error="CRECI obrigatório">
              <Input id="ds-creci" aria-invalid />
            </Field>
            <div className="flex flex-col gap-3 pt-7">
              <Checkbox label="Piscina" defaultChecked />
              <Radio name="ds-vis" label="Destaque" />
            </div>
          </div>
        </Section>

        <Section title="Indicadores">
          <div className="grid gap-4 md:grid-cols-4">
            <Kpi label="Anúncios ativos" value="18" delta="+2" icon={Home} />
            <Kpi label="Visualizações" value="4.820" delta="+12%" icon={Eye} />
            <Kpi label="Contatos recebidos" value="126" delta="+8%" icon={Users} />
            <Kpi label="Taxa de resposta" value="92%" icon={MessageSquare} />
          </div>
        </Section>

        <Section title="Progresso, etapas, avatar e paginação">
          <div className="space-y-6">
            <Progress value={78} />
            <Stepper steps={["Dados do imóvel", "Fotos e mídia", "Preço e condições", "Revisão"]} current={2} />
            <div className="flex items-center gap-3">
              <Avatar name="Marina Prado" />
              <Avatar name="Camila Souza" size={48} />
            </div>
            <Pagination page={1} totalPages={12} hrefFor={(p) => `?p=${p}`} />
          </div>
        </Section>
      </main>
    </>
  );
}
