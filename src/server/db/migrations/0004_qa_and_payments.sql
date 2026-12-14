ALTER TABLE "delivery_zones" ADD COLUMN IF NOT EXISTS "area_name" text;
--> statement-breakpoint
ALTER TABLE "delivery_zones" ADD COLUMN IF NOT EXISTS "district" text NOT NULL DEFAULT 'Ramgarh';
--> statement-breakpoint
ALTER TABLE "delivery_zones" ADD COLUMN IF NOT EXISTS "state" text NOT NULL DEFAULT 'Jharkhand';
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "gateway_method" text;
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "utr_reference" text;
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "gateway_fee_paise" integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "settlement_status" text NOT NULL DEFAULT 'unsettled';
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "settlement_reference" text;
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "settled_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "reconciliation_notes" text;
--> statement-breakpoint
ALTER TABLE "seller_submissions" ADD COLUMN IF NOT EXISTS "seller_category" text;
--> statement-breakpoint
ALTER TABLE "seller_submissions" ADD COLUMN IF NOT EXISTS "registration_number" text;
--> statement-breakpoint
ALTER TABLE "seller_submissions" ADD COLUMN IF NOT EXISTS "certification_type" text;
--> statement-breakpoint
ALTER TABLE "seller_submissions" ADD COLUMN IF NOT EXISTS "certification_number" text;
