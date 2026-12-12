import { relations } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ============ Enums ============ */
export const roleEnum = pgEnum("role", ["interessado", "corretor", "admin"]);
export const userStatusEnum = pgEnum("user_status", ["ativo", "bloqueado"]);
export const creciStatusEnum = pgEnum("creci_status", ["pendente", "validado", "recusado"]);
export const purposeEnum = pgEnum("purpose", ["venda", "aluguel"]);
export const propertyTypeEnum = pgEnum("property_type", [
  "apartamento",
  "casa",
  "casa_condominio",
  "cobertura",
  "studio",
  "comercial",
  "terreno",
]);
export const propertyStatusEnum = pgEnum("property_status", [
  "rascunho",
  "em_analise",
  "publicado",
  "recusado",
  "correcao",
  "suspenso",
  "vendido",
]);
export const leadStatusEnum = pgEnum("lead_status", ["novo", "aberto", "em_atendimento", "ganho", "perdido"]);
export const visitStatusEnum = pgEnum("visit_status", [
  "solicitacao",
  "a_confirmar",
  "confirmada",
  "cancelada",
  "realizada",
]);
export const alertFrequencyEnum = pgEnum("alert_frequency", ["imediata", "diaria", "semanal", "pausada"]);
export const applicationStatusEnum = pgEnum("application_status", [
  "rascunho",
  "em_analise",
  "aprovada",
  "recusada",
  "cancelada",
]);
export const documentStatusEnum = pgEnum("document_status", ["pendente", "recebido", "recusado"]);
export const moderationActionEnum = pgEnum("moderation_action", ["aprovar", "recusar", "correcao", "suspender"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ============ Arquivos (armazenados no próprio Postgres) ============ */
/** bytea trafega como texto hex ("\\x…") no driver HTTP do Neon. */
const bytea = customType<{ data: Buffer; driverData: string }>({
  dataType: () => "bytea",
  toDriver: (v) => `\\x${v.toString("hex")}`,
  fromDriver: (v: unknown) => {
    if (typeof v === "string") return Buffer.from(v.startsWith("\\x") ? v.slice(2) : v, "hex");
    return Buffer.from(v as Uint8Array);
  },
});

/* ============ Usuários e Auth.js ============ */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  image: text("image"),
  passwordHash: text("password_hash"),
  phone: text("phone"),
  role: roleEnum("role").notNull().default("interessado"),
  status: userStatusEnum("status").notNull().default("ativo"),
  failedLogins: integer("failed_logins").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  ...timestamps,
});

// Tabelas exigidas pelo adapter Drizzle do Auth.js (login social futuro)
export const accounts = pgTable(
  "accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("prt_user_idx").on(t.userId, t.createdAt)],
);

/**
 * Fotos, logos e documentos. visibility "public" é servida em /api/media/[id];
 * "private" (documentos de locação) só por rota com checagem de acesso.
 */
export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    kind: text("kind").notNull(), // foto | logo | avatar | documento
    visibility: text("visibility").notNull().default("public"),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    width: integer("width"),
    height: integer("height"),
    sha256: text("sha256").notNull(),
    fileName: text("file_name"),
    data: bytea("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_owner_idx").on(t.ownerId, t.createdAt)],
);

/* ============ Corretores e regiões ============ */
export const brokers = pgTable("brokers", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  displayName: text("display_name").notNull(), // nome da vitrine (imobiliária ou corretor)
  agency: text("agency"),
  creci: text("creci").notNull(),
  creciUf: text("creci_uf").notNull(),
  creciStatus: creciStatusEnum("creci_status").notNull().default("pendente"),
  whatsapp: text("whatsapp"),
  bio: text("bio"),
  logoUrl: text("logo_url"),
  avatarUrl: text("avatar_url"),
  verified: boolean("verified").notNull().default(false),
  ratingAvg: real("rating_avg").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0),
  responseTimeMin: integer("response_time_min"),
  yearsInMarket: integer("years_in_market"),
  plan: text("plan").notNull().default("gratuito"),
  ...timestamps,
});

export const regions = pgTable(
  "regions",
  {
    id: serial("id").primaryKey(),
    neighborhood: text("neighborhood").notNull(),
    city: text("city").notNull(),
    uf: text("uf").notNull(),
    slug: text("slug").notNull().unique(),
    lat: real("lat"),
    lng: real("lng"),
  },
  (t) => [uniqueIndex("regions_unique").on(t.neighborhood, t.city, t.uf)],
);

export const brokerRegions = pgTable(
  "broker_regions",
  {
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "cascade" }),
    regionId: integer("region_id")
      .notNull()
      .references(() => regions.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.brokerId, t.regionId] })],
);

/* ============ Imóveis ============ */
export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: serial("code").notNull().unique(), // #4821
    slug: text("slug").notNull(),
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "cascade" }),
    purpose: purposeEnum("purpose").notNull(),
    type: propertyTypeEnum("type").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    usefulArea: integer("useful_area"),
    totalArea: integer("total_area"),
    bedrooms: integer("bedrooms").notNull().default(0),
    suites: integer("suites").notNull().default(0),
    bathrooms: integer("bathrooms").notNull().default(0),
    parking: integer("parking").notNull().default(0),
    floor: integer("floor"),
    yearBuilt: integer("year_built"),
    price: numeric("price", { precision: 14, scale: 2, mode: "number" }).notNull(),
    condoFee: numeric("condo_fee", { precision: 12, scale: 2, mode: "number" }),
    iptu: numeric("iptu", { precision: 12, scale: 2, mode: "number" }), // mensal
    acceptsFinancing: boolean("accepts_financing").notNull().default(false),
    acceptsExchange: boolean("accepts_exchange").notNull().default(false),
    street: text("street"),
    number: text("number"),
    cep: text("cep"),
    regionId: integer("region_id").references(() => regions.id),
    neighborhood: text("neighborhood").notNull(),
    city: text("city").notNull(),
    uf: text("uf").notNull(),
    lat: real("lat"),
    lng: real("lng"),
    showExactAddress: boolean("show_exact_address").notNull().default(false),
    featured: boolean("featured").notNull().default(false), // destaque na vitrine (plano)
    isLaunch: boolean("is_launch").notNull().default(false),
    videoUrl: text("video_url"),
    tourUrl: text("tour_url"),
    status: propertyStatusEnum("status").notNull().default("rascunho"),
    qualityPct: integer("quality_pct").notNull().default(0),
    rejectionReason: text("rejection_reason"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    viewsTotal: integer("views_total").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index("prop_search_idx").on(t.status, t.purpose, t.type, t.city, t.neighborhood),
    index("prop_price_idx").on(t.price),
    index("prop_broker_idx").on(t.brokerId, t.status),
  ],
);

export const propertyPhotos = pgTable(
  "property_photos",
  {
    id: serial("id").primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    mediaId: uuid("media_id").references(() => media.id, { onDelete: "set null" }),
    width: integer("width"),
    height: integer("height"),
    alt: text("alt"),
    position: integer("position").notNull().default(0), // 0 = capa
  },
  (t) => [index("photos_prop_idx").on(t.propertyId, t.position)],
);

export const amenities = pgTable("amenities", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  label: text("label").notNull(),
});

export const propertyAmenities = pgTable(
  "property_amenities",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    amenityId: integer("amenity_id")
      .notNull()
      .references(() => amenities.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.propertyId, t.amenityId] })],
);

export const propertyViewsDaily = pgTable(
  "property_views_daily",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    views: integer("views").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.propertyId, t.day] })],
);

export const moderationEvents = pgTable("moderation_events", {
  id: serial("id").primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  adminId: uuid("admin_id").references(() => users.id),
  action: moderationActionEnum("action").notNull(),
  reason: text("reason"),
  checklist: jsonb("checklist").$type<Record<string, boolean>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  reporterEmail: text("reporter_email"),
  reason: text("reason").notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const featuredWeekly = pgTable("featured_weekly", {
  propertyId: uuid("property_id")
    .primaryKey()
    .references(() => properties.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ============ Interessado ============ */
export const favorites = pgTable(
  "favorites",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.propertyId] })],
);

/** Filtros de uma busca salva (mesmos nomes da URL da busca; ver src/lib/saved-search.ts). */
export type SavedFilters = {
  purpose?: "venda" | "aluguel";
  types?: string[];
  region?: string; // slug do bairro
  regionName?: string; // "Pinheiros, São Paulo" (só para exibição)
  q?: string;
  min?: number;
  max?: number;
  quartos?: number;
  vagas?: number;
  area?: number;
  comod?: string[];
  launch?: boolean;
};

export const savedSearches = pgTable("saved_searches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  filters: jsonb("filters").$type<SavedFilters>().notNull(),
  frequency: alertFrequencyEnum("frequency").notNull().default("imediata"),
  lastAlertAt: timestamp("last_alert_at", { withTimezone: true }),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  ...timestamps,
}, (t) => [index("saved_searches_user_idx").on(t.userId)]);

export const notificationPrefs = pgTable("notification_prefs", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  email: boolean("email").notNull().default(true),
  portal: boolean("portal").notNull().default(true),
  defaultFrequency: alertFrequencyEnum("default_frequency").notNull().default("imediata"),
});

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notif_user_idx").on(t.userId, t.createdAt)],
);

/* ============ Leads, mensagens e visitas ============ */
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    source: text("source").notNull().default("formulario_anuncio"),
    status: leadStatusEnum("status").notNull().default("novo"),
    nextAction: text("next_action"),
    firstResponseAt: timestamp("first_response_at", { withTimezone: true }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [index("leads_broker_idx").on(t.brokerId, t.lastMessageAt)],
);

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    fromBroker: boolean("from_broker").notNull(),
    body: text("body").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("msg_lead_idx").on(t.leadId, t.createdAt)],
);

export const visits = pgTable(
  "visits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    brokerId: uuid("broker_id")
      .notNull()
      .references(() => brokers.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    phone: text("phone"),
    email: text("email"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMin: integer("duration_min").notNull().default(30),
    status: visitStatusEnum("status").notNull().default("solicitacao"),
    source: text("source").notNull().default("AF Soluções Imobiliárias"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("visits_broker_idx").on(t.brokerId, t.startsAt)],
);

export const brokerAvailability = pgTable("broker_availability", {
  id: serial("id").primaryKey(),
  brokerId: uuid("broker_id")
    .notNull()
    .references(() => brokers.id, { onDelete: "cascade" }),
  weekday: integer("weekday").notNull(), // 0 = domingo
  startTime: text("start_time").notNull(), // "09:00"
  endTime: text("end_time").notNull(),
});

export const brokerBlocks = pgTable("broker_blocks", {
  id: serial("id").primaryKey(),
  brokerId: uuid("broker_id")
    .notNull()
    .references(() => brokers.id, { onDelete: "cascade" }),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  reason: text("reason"),
});

/* ============ Locação ============ */
export const rentalApplications = pgTable("rental_applications", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  step: integer("step").notNull().default(1),
  status: applicationStatusEnum("status").notNull().default("rascunho"),
  fullName: text("full_name"),
  cpf: text("cpf"),
  phone: text("phone"),
  income: numeric("income", { precision: 12, scale: 2, mode: "number" }),
  occupation: text("occupation"),
  proposedRent: numeric("proposed_rent", { precision: 12, scale: 2, mode: "number" }),
  moveInDate: date("move_in_date", { mode: "string" }),
  message: text("message"),
  decisionReason: text("decision_reason"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  decidedAt: timestamp("decided_at", { withTimezone: true }), // base do prazo de retenção dos documentos
  documentsPurgedAt: timestamp("documents_purged_at", { withTimezone: true }),
  ...timestamps,
}, (t) => [index("rental_app_user_idx").on(t.userId), index("rental_app_property_idx").on(t.propertyId)]);

export const rentalDocuments = pgTable("rental_documents", {
  id: serial("id").primaryKey(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => rentalApplications.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // identidade | renda | endereco
  fileName: text("file_name"),
  blobPath: text("blob_path"), // legado; usar mediaId
  mediaId: uuid("media_id").references(() => media.id, { onDelete: "set null" }), // privado: nunca expor URL direta
  status: documentStatusEnum("status").notNull().default("pendente"),
  note: text("note"), // motivo quando o anunciante pede outro arquivo
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }),
}, (t) => [uniqueIndex("rental_doc_kind_uq").on(t.applicationId, t.kind)]);

/* ============ Planejador de custos ============ */
export const costRules = pgTable("cost_rules", {
  id: serial("id").primaryKey(),
  city: text("city").notNull(),
  uf: text("uf").notNull(),
  itbiPct: real("itbi_pct").notNull(),
  registryPct: real("registry_pct").notNull(), // estimativa de registro em % do valor
  deedPct: real("deed_pct").notNull(), // escritura
  certificatesFee: numeric("certificates_fee", { precision: 12, scale: 2, mode: "number" }).notNull().default(0), // certidões e despachante (R$)
  bankFee: numeric("bank_fee", { precision: 12, scale: 2, mode: "number" }).notNull().default(0), // avaliação/tarifas do banco quando financiado (R$)
  source: text("source"),
  validatedAt: date("validated_at", { mode: "string" }), // null = não validado pela AF
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [uniqueIndex("cost_rules_city_uq").on(t.city, t.uf)]);

export const ownerEstimates = pgTable("owner_estimates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  email: text("email"),
  phone: text("phone"),
  input: jsonb("input").notNull(),
  rangeMin: numeric("range_min", { precision: 14, scale: 2, mode: "number" }),
  rangeMax: numeric("range_max", { precision: 14, scale: 2, mode: "number" }),
  sampleSize: integer("sample_size").notNull().default(0),
  wantsContact: boolean("wants_contact").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ============ Relações ============ */
export const usersRelations = relations(users, ({ one, many }) => ({
  broker: one(brokers, { fields: [users.id], references: [brokers.userId] }),
  favorites: many(favorites),
  savedSearches: many(savedSearches),
}));

export const brokersRelations = relations(brokers, ({ one, many }) => ({
  user: one(users, { fields: [brokers.userId], references: [users.id] }),
  properties: many(properties),
  regions: many(brokerRegions),
  leads: many(leads),
  visits: many(visits),
}));

export const brokerRegionsRelations = relations(brokerRegions, ({ one }) => ({
  broker: one(brokers, { fields: [brokerRegions.brokerId], references: [brokers.id] }),
  region: one(regions, { fields: [brokerRegions.regionId], references: [regions.id] }),
}));

export const propertiesRelations = relations(properties, ({ one, many }) => ({
  broker: one(brokers, { fields: [properties.brokerId], references: [brokers.id] }),
  region: one(regions, { fields: [properties.regionId], references: [regions.id] }),
  photos: many(propertyPhotos),
  amenities: many(propertyAmenities),
  moderation: many(moderationEvents),
}));

export const propertyPhotosRelations = relations(propertyPhotos, ({ one }) => ({
  property: one(properties, { fields: [propertyPhotos.propertyId], references: [properties.id] }),
}));

export const propertyAmenitiesRelations = relations(propertyAmenities, ({ one }) => ({
  property: one(properties, { fields: [propertyAmenities.propertyId], references: [properties.id] }),
  amenity: one(amenities, { fields: [propertyAmenities.amenityId], references: [amenities.id] }),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  broker: one(brokers, { fields: [leads.brokerId], references: [brokers.id] }),
  property: one(properties, { fields: [leads.propertyId], references: [properties.id] }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  lead: one(leads, { fields: [messages.leadId], references: [leads.id] }),
}));

export const visitsRelations = relations(visits, ({ one }) => ({
  broker: one(brokers, { fields: [visits.brokerId], references: [brokers.id] }),
  property: one(properties, { fields: [visits.propertyId], references: [properties.id] }),
  lead: one(leads, { fields: [visits.leadId], references: [leads.id] }),
}));

export const rentalApplicationsRelations = relations(rentalApplications, ({ one, many }) => ({
  property: one(properties, { fields: [rentalApplications.propertyId], references: [properties.id] }),
  user: one(users, { fields: [rentalApplications.userId], references: [users.id] }),
  documents: many(rentalDocuments),
}));

export const rentalDocumentsRelations = relations(rentalDocuments, ({ one }) => ({
  application: one(rentalApplications, {
    fields: [rentalDocuments.applicationId],
    references: [rentalApplications.id],
  }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, { fields: [favorites.userId], references: [users.id] }),
  property: one(properties, { fields: [favorites.propertyId], references: [properties.id] }),
}));

export const savedSearchesRelations = relations(savedSearches, ({ one }) => ({
  user: one(users, { fields: [savedSearches.userId], references: [users.id] }),
}));

