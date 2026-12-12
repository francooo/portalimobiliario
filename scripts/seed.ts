/**
 * Dados de DEMONSTRAÇÃO (fictícios) para o portal AF.
 * Nomes, imóveis, valores e métricas são ilustrativos, como nos mockups.
 * Regras de custo NÃO são validadas: validated_at = null até a AF revisar.
 *
 * Uso: preencha SEED_PASSWORD no .env.local e rode `npm run db:seed`.
 * A senha nunca fica no código: é lida do ambiente.
 */
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/neon-http";
import * as s from "../src/db/schema";

const url = process.env.DATABASE_URL;
// O seed cria contas DEMO com senha compartilhada: nunca rodar contra produção sem querer.
if ((process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production") && process.env.ALLOW_SEED !== "1") {
  throw new Error("Seed bloqueado em produção. Use ALLOW_SEED=1 só se tiver certeza.");
}

const password = process.env.SEED_PASSWORD;
if (!url) throw new Error("DATABASE_URL não definida");
if (!password || password.length < 8) throw new Error("Defina SEED_PASSWORD (mín. 8 caracteres) no .env.local");
// Dono do sistema (perfil admin). Vem do ambiente para não versionar dado pessoal.
const ownerEmail = (process.env.SEED_ADMIN_EMAIL || "admin@af.demo").trim().toLowerCase();

const db = drizzle(neon(url), { schema: s });

const slugify = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const PHOTOS = ["/img/referencia/imovel-1.jpg", "/img/referencia/imovel-2.jpg", "/img/referencia/imovel-3.jpg", "/img/referencia/imovel-4.jpg"];

const REGIONS: [string, number, number][] = [
  ["Pinheiros", -23.5667, -46.6919],
  ["Vila Madalena", -23.5535, -46.6911],
  ["Jardins", -23.5673, -46.6634],
  ["Itaim Bibi", -23.5846, -46.6790],
  ["Perdizes", -23.5362, -46.6773],
  ["Moema", -23.6003, -46.6628],
  ["Alto de Pinheiros", -23.5520, -46.7130],
  ["Vila Mariana", -23.5891, -46.6345],
];

const AMENITIES = [
  ["piscina", "Piscina"],
  ["academia", "Academia"],
  ["varanda", "Varanda"],
  ["varanda-gourmet", "Varanda gourmet"],
  ["portaria-24h", "Portaria 24h"],
  ["elevador", "Elevador"],
  ["pet-friendly", "Pet friendly"],
  ["churrasqueira", "Churrasqueira"],
  ["mobiliado", "Mobiliado"],
];

async function main() {
  const existing = await db.select({ id: s.users.id }).from(s.users).limit(1);
  if (existing.length) {
    console.log("Banco já tem usuários — seed ignorado (rode só em banco vazio).");
    return;
  }

  const hash = await bcrypt.hash(password!, 12);

  console.log("Regiões e comodidades…");
  const regions = await db
    .insert(s.regions)
    .values(REGIONS.map(([n, lat, lng]) => ({ neighborhood: n, city: "São Paulo", uf: "SP", slug: slugify(`${n}-sao-paulo-sp`), lat, lng })))
    .returning();
  const regionBy = Object.fromEntries(regions.map((r) => [r.neighborhood, r]));
  const amenities = await db.insert(s.amenities).values(AMENITIES.map(([slug, label]) => ({ slug, label }))).returning();

  console.log("Usuários…");
  const [admin, marina, ana, ricardo, camila] = await db
    .insert(s.users)
    .values([
      { name: "Administrador", email: ownerEmail, passwordHash: hash, role: "admin", emailVerified: new Date() },
      { name: "Marina Prado", email: "marina@aurora.demo", passwordHash: hash, role: "corretor", phone: "(11) 98888-0000", emailVerified: new Date() },
      { name: "Ana Costa", email: "ana@horizonte.demo", passwordHash: hash, role: "corretor", phone: "(11) 97777-0000", emailVerified: new Date() },
      { name: "Ricardo Mendes", email: "ricardo@mendes.demo", passwordHash: hash, role: "corretor", phone: "(11) 96666-0000" },
      { name: "Camila Souza", email: "camila@cliente.demo", passwordHash: hash, role: "interessado", phone: "(11) 98765-4321", emailVerified: new Date() },
    ])
    .returning();

  const [bAurora, bHorizonte, bMendes] = await db
    .insert(s.brokers)
    .values([
      {
        userId: marina!.id, slug: "aurora-imoveis", displayName: "Aurora Imóveis", agency: "Aurora Imóveis",
        creci: "12.345", creciUf: "SP", creciStatus: "validado", verified: true, whatsapp: "5511988880000",
        ratingAvg: 4.8, ratingCount: 128, responseTimeMin: 120, yearsInMarket: 12, plan: "profissional",
        bio: "Imobiliária boutique especializada na Zona Oeste de São Paulo.",
      },
      {
        userId: ana!.id, slug: "imobiliaria-horizonte", displayName: "Imobiliária Horizonte", agency: "Imobiliária Horizonte",
        creci: "23.456", creciUf: "SP", creciStatus: "validado", verified: true, whatsapp: "5511977770000",
        ratingAvg: 4.6, ratingCount: 54, responseTimeMin: 60, yearsInMarket: 7,
      },
      {
        userId: ricardo!.id, slug: "ricardo-mendes", displayName: "Ricardo Mendes", creci: "654.321", creciUf: "SP",
        creciStatus: "pendente", whatsapp: "5511966660000",
      },
    ])
    .returning();

  await db.insert(s.brokerRegions).values([
    ...["Pinheiros", "Vila Madalena", "Jardins", "Itaim Bibi", "Perdizes"].map((n) => ({ brokerId: bAurora!.id, regionId: regionBy[n]!.id })),
    ...["Moema", "Vila Mariana", "Itaim Bibi"].map((n) => ({ brokerId: bHorizonte!.id, regionId: regionBy[n]!.id })),
    { brokerId: bMendes!.id, regionId: regionBy["Alto de Pinheiros"]!.id },
  ]);

  console.log("Imóveis…");
  type P = Omit<typeof s.properties.$inferInsert, "slug" | "city" | "uf">;
  const now = Date.now();
  const days = (n: number) => new Date(now - n * 86400000);
  const base: P[] = [
    { brokerId: bAurora!.id, purpose: "venda", type: "apartamento", title: "Apartamento 3 quartos à venda em Vila Madalena", neighborhood: "Vila Madalena", street: "Rua Harmonia", usefulArea: 82, bedrooms: 3, suites: 1, bathrooms: 2, parking: 2, price: 890000, condoFee: 1180, iptu: 320, acceptsFinancing: true, status: "publicado", featured: true, qualityPct: 92 },
    { brokerId: bAurora!.id, purpose: "venda", type: "apartamento", title: "Apartamento 2 quartos com varanda em Pinheiros", neighborhood: "Pinheiros", street: "Rua dos Pinheiros", usefulArea: 68, bedrooms: 2, bathrooms: 2, parking: 2, price: 720000, condoFee: 950, iptu: 210, acceptsFinancing: true, status: "publicado", featured: true, qualityPct: 88 },
    { brokerId: bAurora!.id, purpose: "venda", type: "apartamento", title: "Apartamento 2 quartos em Pinheiros", neighborhood: "Pinheiros", street: "Rua Fradique Coutinho", usefulArea: 74, bedrooms: 2, bathrooms: 1, parking: 2, price: 850000, condoFee: 1020, iptu: 260, status: "publicado", featured: true, qualityPct: 81 },
    { brokerId: bAurora!.id, purpose: "venda", type: "apartamento", title: "Apartamento 3 quartos perto do metrô", neighborhood: "Vila Madalena", street: "Rua Fidalga", usefulArea: 96, bedrooms: 3, suites: 1, bathrooms: 3, parking: 2, price: 1020000, condoFee: 1300, iptu: 380, status: "publicado", featured: true, qualityPct: 90 },
    { brokerId: bAurora!.id, purpose: "venda", type: "cobertura", title: "Cobertura com vista em Perdizes", neighborhood: "Perdizes", usefulArea: 160, bedrooms: 3, suites: 2, bathrooms: 4, parking: 3, price: 1890000, condoFee: 2100, iptu: 640, status: "publicado", qualityPct: 85 },
    { brokerId: bAurora!.id, purpose: "aluguel", type: "apartamento", title: "Apartamento 2 quartos para alugar em Pinheiros", neighborhood: "Pinheiros", street: "Rua dos Pinheiros", usefulArea: 68, bedrooms: 2, bathrooms: 2, parking: 1, price: 4800, condoFee: 780, iptu: 190, status: "publicado", qualityPct: 87 },
    { brokerId: bAurora!.id, purpose: "aluguel", type: "studio", title: "Studio mobiliado nos Jardins", neighborhood: "Jardins", usefulArea: 32, bedrooms: 1, bathrooms: 1, parking: 0, price: 3200, condoFee: 650, iptu: 90, status: "publicado", qualityPct: 78 },
    { brokerId: bAurora!.id, purpose: "venda", type: "casa_condominio", title: "Casa com piscina no Alto de Pinheiros", neighborhood: "Alto de Pinheiros", usefulArea: 240, bedrooms: 4, suites: 3, bathrooms: 5, parking: 4, price: 1890000, condoFee: 1500, iptu: 900, status: "em_analise", qualityPct: 74, submittedAt: days(1) },
    { brokerId: bAurora!.id, purpose: "venda", type: "studio", title: "Studio moderno em Moema", neighborhood: "Moema", usefulArea: 38, bedrooms: 1, bathrooms: 1, parking: 1, price: 520000, status: "rascunho", qualityPct: 40 },
    { brokerId: bHorizonte!.id, purpose: "venda", type: "apartamento", title: "Apartamento 2 quartos em Moema", neighborhood: "Moema", usefulArea: 70, bedrooms: 2, bathrooms: 2, parking: 1, price: 780000, condoFee: 900, iptu: 240, status: "publicado", qualityPct: 83 },
    { brokerId: bHorizonte!.id, purpose: "venda", type: "apartamento", title: "Apartamento 3 quartos no Itaim Bibi", neighborhood: "Itaim Bibi", usefulArea: 120, bedrooms: 3, suites: 1, bathrooms: 3, parking: 2, price: 1250000, condoFee: 1600, iptu: 450, status: "em_analise", qualityPct: 80, submittedAt: days(2) },
    { brokerId: bHorizonte!.id, purpose: "aluguel", type: "apartamento", title: "Apartamento 2 quartos para alugar em Moema", neighborhood: "Moema", usefulArea: 65, bedrooms: 2, bathrooms: 2, parking: 1, price: 5200, condoFee: 820, iptu: 200, status: "publicado", qualityPct: 79 },
    { brokerId: bHorizonte!.id, purpose: "venda", type: "apartamento", title: "Apartamento duplex na Vila Mariana", neighborhood: "Vila Mariana", usefulArea: 110, bedrooms: 3, suites: 1, bathrooms: 3, parking: 2, price: 2400000, condoFee: 1400, iptu: 520, status: "em_analise", qualityPct: 82, submittedAt: days(3), isLaunch: true },
    { brokerId: bMendes!.id, purpose: "venda", type: "casa", title: "Casa térrea com jardim", neighborhood: "Alto de Pinheiros", usefulArea: 180, bedrooms: 3, bathrooms: 3, parking: 3, price: 1980000, status: "em_analise", qualityPct: 70, submittedAt: days(4) },
  ];

  const inserted = await db
    .insert(s.properties)
    .values(
      base.map((p, i) => {
        const r = regionBy[p.neighborhood!]!;
        return {
          ...p,
          slug: slugify(p.title),
          city: "São Paulo",
          uf: "SP",
          regionId: r.id,
          lat: (r.lat ?? 0) + (i % 3) * 0.002,
          lng: (r.lng ?? 0) - (i % 2) * 0.002,
          description:
            "Imóvel bem iluminado e com ótima planta. Living integrado, cozinha planejada e acabamento de qualidade. Condomínio completo, próximo a comércios, restaurantes e transporte. (Texto de demonstração.)",
          publishedAt: p.status === "publicado" ? days(i + 1) : null,
          viewsTotal: p.status === "publicado" ? 300 + i * 137 : 0,
        };
      }),
    )
    .returning();

  await db.insert(s.propertyPhotos).values(
    inserted.flatMap((p, i) =>
      [0, 1, 2, 3].map((k) => ({ propertyId: p.id, url: PHOTOS[(i + k) % 4]!, alt: `${p.title} — foto ${k + 1}`, position: k })),
    ),
  );

  await db.insert(s.propertyAmenities).values(
    inserted.flatMap((p, i) => amenities.filter((_, k) => (k + i) % 2 === 0).map((a) => ({ propertyId: p.id, amenityId: a.id }))),
  );

  const published = inserted.filter((p) => p.status === "publicado");
  await db.insert(s.featuredWeekly).values(inserted.filter((p) => p.featured).map((p, i) => ({ propertyId: p.id, position: i })));

  // Visualizações dos últimos 30 dias (gráfico do painel)
  const views = published.flatMap((p, i) =>
    Array.from({ length: 30 }, (_, d) => ({
      propertyId: p.id,
      day: new Date(now - (29 - d) * 86400000).toISOString().slice(0, 10),
      views: Math.round(8 + d * 0.9 + ((d * 7 + i * 3) % 11)),
    })),
  );
  await db.insert(s.propertyViewsDaily).values(views);

  console.log("Leads, mensagens e visitas…");
  const vm = inserted[0]!;
  const pin = inserted[1]!;
  const leads = await db
    .insert(s.leads)
    .values([
      { brokerId: bAurora!.id, propertyId: vm.id, userId: camila!.id, name: "Camila Souza", email: "camila@cliente.demo", phone: "(11) 98765-4321", status: "novo", nextAction: "Responder sobre financiamento", lastMessageAt: new Date(now - 2 * 3600000) },
      { brokerId: bAurora!.id, propertyId: inserted[6]!.id, name: "Rafael Lima", email: "rafael@exemplo.demo", phone: "(11) 91234-5678", status: "novo", lastMessageAt: new Date(now - 3 * 3600000) },
      { brokerId: bAurora!.id, propertyId: inserted[7]!.id, name: "Bruno Alves", email: "bruno@exemplo.demo", status: "aberto", firstResponseAt: new Date(now - 4 * 3600000), lastMessageAt: new Date(now - 5 * 3600000) },
      { brokerId: bAurora!.id, propertyId: pin.id, name: "Lucas Martins", email: "lucas@exemplo.demo", status: "em_atendimento", firstResponseAt: days(1), lastMessageAt: days(1) },
    ])
    .returning();

  await db.insert(s.messages).values([
    { leadId: leads[0]!.id, fromBroker: false, body: "Olá! Vi o apartamento de 3 quartos na Vila Madalena. Ainda está disponível?", createdAt: new Date(now - 2.2 * 3600000) },
    { leadId: leads[0]!.id, fromBroker: true, body: "Olá, Camila! Sim, o imóvel está disponível. Posso te passar mais detalhes ou agendar uma visita.", createdAt: new Date(now - 2.1 * 3600000), readAt: new Date() },
    { leadId: leads[0]!.id, fromBroker: false, body: "Tenho interesse. O proprietário aceita financiamento? E qual o valor do condomínio?", createdAt: new Date(now - 2 * 3600000) },
    { leadId: leads[1]!.id, fromBroker: false, body: "Podemos agendar uma visita para sábado?", createdAt: new Date(now - 3 * 3600000) },
    { leadId: leads[2]!.id, fromBroker: false, body: "Tenho interesse no imóvel anunciado.", createdAt: new Date(now - 5 * 3600000), readAt: new Date() },
    { leadId: leads[3]!.id, fromBroker: false, body: "Obrigado pelas informações.", createdAt: days(1), readAt: new Date() },
  ]);

  const at = (dayOffset: number, h: number, m = 0) => {
    const d = new Date(now + dayOffset * 86400000);
    d.setUTCHours(h + 3, m, 0, 0); // horário de Brasília (UTC-3)
    return d;
  };
  await db.insert(s.visits).values([
    { brokerId: bAurora!.id, propertyId: pin.id, name: "Lucas Almeida", phone: "(11) 91111-2222", startsAt: at(1, 9), durationMin: 30, status: "confirmada" },
    { brokerId: bAurora!.id, propertyId: vm.id, leadId: leads[0]!.id, userId: camila!.id, name: "Camila Souza", phone: "(11) 98765-4321", startsAt: at(1, 11, 30), durationMin: 45, status: "a_confirmar" },
    { brokerId: bAurora!.id, propertyId: inserted[6]!.id, leadId: leads[1]!.id, name: "Rafael Lima", phone: "(11) 91234-5678", startsAt: at(1, 14), durationMin: 30, status: "solicitacao" },
    { brokerId: bAurora!.id, propertyId: inserted[3]!.id, name: "Paula Reis", startsAt: at(2, 10), status: "confirmada" },
    { brokerId: bAurora!.id, propertyId: inserted[4]!.id, name: "Diego Nunes", startsAt: at(3, 16), status: "confirmada" },
  ]);
  await db.insert(s.brokerAvailability).values(
    [1, 2, 3, 4, 5, 6].map((weekday) => ({ brokerId: bAurora!.id, weekday, startTime: "09:00", endTime: weekday === 6 ? "13:00" : "18:00" })),
  );

  console.log("Área do interessado…");
  await db.insert(s.favorites).values([{ userId: camila!.id, propertyId: vm.id }, { userId: camila!.id, propertyId: pin.id }]);
  await db.insert(s.notificationPrefs).values({ userId: camila!.id });
  await db.insert(s.savedSearches).values([
    { userId: camila!.id, name: "Apartamentos em Vila Madalena", filters: { purpose: "venda", types: ["apartamento"], region: "vila-madalena", regionName: "Vila Madalena, São Paulo", quartos: 2, min: 700000, max: 1200000 }, frequency: "imediata", lastSeenAt: days(3) },
    { userId: camila!.id, name: "Apartamentos em Pinheiros", filters: { purpose: "venda", types: ["apartamento"], region: "pinheiros", regionName: "Pinheiros, São Paulo", quartos: 2, min: 600000, max: 1000000 }, frequency: "diaria", lastSeenAt: days(7) },
    { userId: camila!.id, name: "Imóveis para alugar em Moema", filters: { purpose: "aluguel", region: "moema", regionName: "Moema, São Paulo", quartos: 2, min: 4000, max: 8000 }, frequency: "pausada" },
  ]);

  const rentProp = inserted[5]!;
  const [app] = await db
    .insert(s.rentalApplications)
    .values({ propertyId: rentProp.id, userId: camila!.id, step: 2, status: "rascunho", fullName: "Camila Souza", phone: "(11) 98765-4321", proposedRent: 4800, message: "Olá! Tenho interesse no imóvel e gostaria de seguir com a candidatura." })
    .returning();
  await db.insert(s.rentalDocuments).values([
    { applicationId: app!.id, kind: "identidade", fileName: "cnh.pdf", status: "recebido", uploadedAt: days(3) },
    { applicationId: app!.id, kind: "renda", fileName: "holerite.pdf", status: "recebido", uploadedAt: days(3) },
    { applicationId: app!.id, kind: "endereco", status: "pendente" },
  ]);

  // Planejador de custos: valores de EXEMPLO, não validados (validated_at null).
  await db.insert(s.costRules).values({
    city: "São Paulo", uf: "SP", itbiPct: 3, registryPct: 0.8, deedPct: 1, certificatesFee: 3500, bankFee: 3000,
    source: "Exemplo para desenvolvimento — substituir pela tabela validada pela AF",
  });

  console.log(`Pronto. ${inserted.length} imóveis, ${published.length} publicados. Admin: ${admin!.email}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
