CREATE TABLE "provider_connection" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"encrypted_payload" "bytea" NOT NULL,
	"iv" "bytea" NOT NULL,
	"auth_tag" "bytea" NOT NULL,
	"key_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_connection_user_provider_unique" UNIQUE("user_id","provider"),
	CONSTRAINT "provider_connection_provider_check" CHECK ("provider_connection"."provider" = 'SWIGGY'),
	CONSTRAINT "provider_connection_iv_len_check" CHECK (octet_length("provider_connection"."iv") = 12),
	CONSTRAINT "provider_connection_auth_tag_len_check" CHECK (octet_length("provider_connection"."auth_tag") = 16)
);
--> statement-breakpoint
ALTER TABLE "provider_connection" ADD CONSTRAINT "provider_connection_user_id_user_account_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "provider_connection_user_idx" ON "provider_connection" USING btree ("user_id","provider");