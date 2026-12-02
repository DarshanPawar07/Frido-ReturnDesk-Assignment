CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS requests_customer_name_trgm_idx
ON return_requests
USING GIN (customer_name gin_trgm_ops)
WHERE deleted_at IS NULL;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS requests_customer_email_trgm_idx
ON return_requests
USING GIN (customer_email gin_trgm_ops)
WHERE deleted_at IS NULL;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS requests_order_id_trgm_idx
ON return_requests
USING GIN (order_id gin_trgm_ops)
WHERE deleted_at IS NULL;
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS requests_reference_trgm_idx
ON return_requests
USING GIN (reference gin_trgm_ops)
WHERE deleted_at IS NULL;