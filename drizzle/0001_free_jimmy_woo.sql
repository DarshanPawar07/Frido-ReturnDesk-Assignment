CREATE SEQUENCE "public"."return_reference_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
ALTER TABLE "return_requests" DROP CONSTRAINT "valid_refund_amount";--> statement-breakpoint
DROP INDEX "requests_status_idx";--> statement-breakpoint
DROP INDEX "requests_reason_idx";--> statement-breakpoint
DROP INDEX "requests_created_at_idx";--> statement-breakpoint
DROP INDEX "unique_live_request";--> statement-breakpoint
ALTER TABLE "return_requests" ALTER COLUMN "reference" SET DATA TYPE varchar(40);--> statement-breakpoint
ALTER TABLE "return_requests" ALTER COLUMN "reference" SET DEFAULT 'RD-' ||
        to_char(now() AT TIME ZONE 'UTC', 'YYYY') ||
        '-' ||
        to_char(
          nextval('return_reference_seq'),
          'FM9999999999999900000'
        );--> statement-breakpoint
ALTER TABLE "return_requests" ADD COLUMN "item_id" varchar(100) NOT NULL;--> statement-breakpoint
CREATE INDEX "requests_customer_name_idx" ON "return_requests" USING btree ("customer_name","id") WHERE "return_requests"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "requests_order_id_idx" ON "return_requests" USING btree ("order_id") WHERE "return_requests"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "requests_status_idx" ON "return_requests" USING btree ("status","created_at","id") WHERE "return_requests"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "requests_reason_idx" ON "return_requests" USING btree ("reason","created_at","id") WHERE "return_requests"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "requests_created_at_idx" ON "return_requests" USING btree ("created_at","id") WHERE "return_requests"."deleted_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "unique_live_request" ON "return_requests" USING btree ("order_id","item_id") WHERE "return_requests"."status" NOT IN (
          'REJECTED', 'COMPLETED'
        )
        AND "return_requests"."deleted_at" IS NULL;--> statement-breakpoint
ALTER TABLE "return_requests" ADD CONSTRAINT "non_empty_request_fields" CHECK (
        length(trim("return_requests"."customer_name")) > 0
        AND length(trim("return_requests"."customer_email")) > 0
        AND length(trim("return_requests"."order_id")) > 0
        AND length(trim("return_requests"."item_id")) > 0
        AND length(trim("return_requests"."item_name")) > 0
      );--> statement-breakpoint
ALTER TABLE "return_requests" ADD CONSTRAINT "normalized_request_identifiers" CHECK (
        "return_requests"."order_id" = upper(trim("return_requests"."order_id"))
        AND "return_requests"."item_id" = upper(trim("return_requests"."item_id"))
      );--> statement-breakpoint
ALTER TABLE "return_requests" ADD CONSTRAINT "valid_refund_amount" CHECK ((
        "return_requests"."resolution" IS NOT DISTINCT FROM 'REFUND'
        AND "return_requests"."refund_amount" IS NOT NULL
        AND "return_requests"."refund_amount" > 0
        AND "return_requests"."refund_amount" <> 'NaN'::numeric
      ) OR (
        "return_requests"."resolution" IS DISTINCT FROM 'REFUND'
        AND "return_requests"."refund_amount" IS NULL
      ));