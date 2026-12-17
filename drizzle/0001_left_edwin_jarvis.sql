CREATE TABLE "user_account" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" varchar(160) NOT NULL,
	"display_name" varchar(80) NOT NULL,
	"default_area" varchar(80) DEFAULT 'Indiranagar, Bengaluru' NOT NULL,
	"default_budget_paise" integer DEFAULT 60000 NOT NULL,
	"dietary_preferences" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_account_email_unique" UNIQUE("email")
);
