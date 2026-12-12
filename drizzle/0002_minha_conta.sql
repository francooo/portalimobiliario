ALTER TABLE "rental_applications" ADD COLUMN "decided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "rental_applications" ADD COLUMN "documents_purged_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "rental_documents" ADD COLUMN "note" text;--> statement-breakpoint
CREATE INDEX "rental_app_user_idx" ON "rental_applications" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "rental_app_property_idx" ON "rental_applications" USING btree ("property_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rental_doc_kind_uq" ON "rental_documents" USING btree ("application_id","kind");--> statement-breakpoint
CREATE INDEX "saved_searches_user_idx" ON "saved_searches" USING btree ("user_id");