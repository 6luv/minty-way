CREATE SCHEMA "chain";
--> statement-breakpoint
CREATE TABLE "chain"."launchpads" (
	"token_address" char(42) PRIMARY KEY NOT NULL,
	"address" char(42) NOT NULL,
	"description" text NOT NULL,
	"image_url" text,
	"token_pool" numeric(78, 0) NOT NULL,
	"target_amount_wei" numeric(78, 0) NOT NULL,
	"winning_tickets" integer NOT NULL,
	"subscriber_count" integer DEFAULT 0 NOT NULL,
	"subscription_start_at" timestamp with time zone NOT NULL,
	"subscription_end_at" timestamp with time zone NOT NULL,
	"ticket_start_at" timestamp with time zone NOT NULL,
	"ticket_end_at" timestamp with time zone NOT NULL,
	"lottery_start_at" timestamp with time zone NOT NULL,
	"lottery_end_at" timestamp with time zone NOT NULL,
	"redemption_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"synced_block" bigint NOT NULL,
	CONSTRAINT "launchpads_address_unique" UNIQUE("address")
);
--> statement-breakpoint
CREATE TABLE "chain"."social_links" (
	"token_address" char(42) NOT NULL,
	"type" "link_type" NOT NULL,
	"url" text NOT NULL,
	CONSTRAINT "social_links_token_address_type_pk" PRIMARY KEY("token_address","type"),
	CONSTRAINT "social_links_url_https" CHECK ("chain"."social_links"."url" LIKE 'https://%')
);
--> statement-breakpoint
CREATE TABLE "chain"."token_holders" (
	"token_address" char(42) NOT NULL,
	"holder_address" char(42) NOT NULL,
	"balance" numeric(78, 0) NOT NULL,
	"synced_block" bigint NOT NULL,
	CONSTRAINT "token_holders_token_address_holder_address_pk" PRIMARY KEY("token_address","holder_address")
);
--> statement-breakpoint
CREATE TABLE "chain"."tokens" (
	"address" char(42) PRIMARY KEY NOT NULL,
	"name" varchar(100) NOT NULL,
	"symbol" varchar(20) NOT NULL,
	"image_url" text,
	"decimals" smallint DEFAULT 18 NOT NULL,
	"total_supply" numeric(78, 0) NOT NULL,
	"kind" "token_kind" NOT NULL,
	"owner_address" char(42) NOT NULL,
	"is_mintable" boolean DEFAULT false NOT NULL,
	"is_burnable" boolean DEFAULT false NOT NULL,
	"is_freezable" boolean DEFAULT false NOT NULL,
	"is_blacklistable" boolean DEFAULT false NOT NULL,
	"is_recoverable" boolean DEFAULT false NOT NULL,
	"is_owner_changeable" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"synced_block" bigint NOT NULL,
	"is_hidden" boolean DEFAULT false NOT NULL,
	CONSTRAINT "tokens_address_format" CHECK ("chain"."tokens"."address" ~ '^0x[0-9a-f]{40}$')
);
--> statement-breakpoint
ALTER TABLE "chain"."launchpads" ADD CONSTRAINT "launchpads_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "chain"."tokens"("address") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chain"."social_links" ADD CONSTRAINT "social_links_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "chain"."tokens"("address") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chain"."token_holders" ADD CONSTRAINT "token_holders_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "chain"."tokens"("address") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- 로컬과 테스트의 DB에는 이 계정이 없다.
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'minty_api_app') THEN
    GRANT USAGE ON SCHEMA "chain" TO "minty_api_app";
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "chain" TO "minty_api_app";
  END IF;
END $$;
