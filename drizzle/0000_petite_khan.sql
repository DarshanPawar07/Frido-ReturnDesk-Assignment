CREATE TYPE "public"."return_reason" AS ENUM('DAMAGED', 'WRONG_ITEM', 'SIZE_ISSUE', 'NOT_AS_DESCRIBED', 'CHANGED_MIND');--> statement-breakpoint
CREATE TYPE "public"."return_resolution" AS ENUM('REFUND', 'REPLACEMENT', 'STORE_CREDIT');--> statement-breakpoint
CREATE TYPE "public"."request_status" AS ENUM('OPEN', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED');--> statement-breakpoint
CREATE TABLE "request_notes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "request_notes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"request_id" uuid NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "non_empty_note" CHECK (length(trim("request_notes"."content")) > 0)
);
--> statement-breakpoint
CREATE TABLE "return_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" varchar(30) NOT NULL,
	"customer_name" varchar(150) NOT NULL,
	"customer_email" varchar(254) NOT NULL,
	"customer_phone" varchar(30),
	"order_id" varchar(100) NOT NULL,
	"item_name" varchar(200) NOT NULL,
	"quantity" integer NOT NULL,
	"reason" "return_reason" NOT NULL,
	"status" "request_status" DEFAULT 'OPEN' NOT NULL,
	"resolution" "return_resolution",
	"refund_amount" numeric(12, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "return_requests_reference_unique" UNIQUE("reference"),
	CONSTRAINT "positive_quantity" CHECK ("return_requests"."quantity" > 0),
	CONSTRAINT "valid_resolution" CHECK ((
        "return_requests"."status" IN ('APPROVED', 'COMPLETED')
        AND "return_requests"."resolution" IS NOT NULL
      ) OR (
        "return_requests"."status" IN (
          'OPEN', 'IN_REVIEW', 'REJECTED'
        )
        AND "return_requests"."resolution" IS NULL
      )),
	CONSTRAINT "valid_refund_amount" CHECK ((
        "return_requests"."resolution" IS NOT DISTINCT FROM 'REFUND'
        AND "return_requests"."refund_amount" IS NOT NULL
        AND "return_requests"."refund_amount" > 0
      ) OR (
        "return_requests"."resolution" IS DISTINCT FROM 'REFUND'
        AND "return_requests"."refund_amount" IS NULL
      )),
	CONSTRAINT "valid_soft_delete" CHECK ("return_requests"."deleted_at" IS NULL
      OR "return_requests"."status" IN ('OPEN', 'REJECTED'))
);
--> statement-breakpoint
ALTER TABLE "request_notes" ADD CONSTRAINT "request_notes_request_id_return_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."return_requests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notes_request_created_idx" ON "request_notes" USING btree ("request_id","created_at","id");--> statement-breakpoint
CREATE INDEX "requests_status_idx" ON "return_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "requests_reason_idx" ON "return_requests" USING btree ("reason");--> statement-breakpoint
CREATE INDEX "requests_created_at_idx" ON "return_requests" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_live_request" ON "return_requests" USING btree (lower(trim("order_id")),lower(trim("item_name"))) WHERE "return_requests"."deleted_at" IS NULL
        AND "return_requests"."status" IN (
          'OPEN', 'IN_REVIEW', 'APPROVED'
        );