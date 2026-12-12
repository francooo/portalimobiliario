ALTER TABLE "cost_rules" ADD COLUMN "certificates_fee" numeric(12, 2) DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "cost_rules" ADD COLUMN "bank_fee" numeric(12, 2) DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "cost_rules" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "cost_rules_city_uq" ON "cost_rules" USING btree ("city","uf");--> statement-breakpoint
-- valores de EXEMPLO (não validados) para a linha de desenvolvimento
UPDATE "cost_rules" SET "certificates_fee" = 3500, "bank_fee" = 3000 WHERE "validated_at" IS NULL AND "certificates_fee" = 0;
