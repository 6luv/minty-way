CREATE TYPE "public"."demo_phase" AS ENUM('subscription', 'ticket', 'ended');--> statement-breakpoint
CREATE TYPE "public"."link_type" AS ENUM('website', 'whitepaper', 'github', 'x', 'telegram', 'discord');--> statement-breakpoint
CREATE TYPE "public"."token_kind" AS ENUM('meme', 'basic', 'pro');--> statement-breakpoint
CREATE TABLE "launchpads" (
	"token_address" char(42) PRIMARY KEY NOT NULL,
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
	"demo_phase" "demo_phase",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "launchpads_token_pool_positive" CHECK ("launchpads"."token_pool" > 0),
	CONSTRAINT "launchpads_target_amount_positive" CHECK ("launchpads"."target_amount_wei" > 0),
	CONSTRAINT "launchpads_winning_tickets_positive" CHECK ("launchpads"."winning_tickets" > 0),
	CONSTRAINT "launchpads_subscriber_count_range" CHECK ("launchpads"."subscriber_count" >= 0),
	CONSTRAINT "launchpads_ticket_price_whole" CHECK ("launchpads"."target_amount_wei" % NULLIF("launchpads"."winning_tickets", 0) = 0),
	CONSTRAINT "launchpads_schedule_order" CHECK ("launchpads"."subscription_start_at" < "launchpads"."subscription_end_at"
        AND "launchpads"."subscription_end_at" <= "launchpads"."ticket_start_at"
        AND "launchpads"."ticket_start_at" < "launchpads"."ticket_end_at"
        AND "launchpads"."ticket_end_at" <= "launchpads"."lottery_start_at"
        AND "launchpads"."lottery_start_at" < "launchpads"."lottery_end_at"
        AND "launchpads"."lottery_end_at" <= "launchpads"."redemption_at")
);
--> statement-breakpoint
CREATE TABLE "social_links" (
	"token_address" char(42) NOT NULL,
	"type" "link_type" NOT NULL,
	"url" text NOT NULL,
	CONSTRAINT "social_links_token_address_type_pk" PRIMARY KEY("token_address","type"),
	CONSTRAINT "social_links_url_https" CHECK ("social_links"."url" LIKE 'https://%')
);
--> statement-breakpoint
CREATE TABLE "token_holders" (
	"token_address" char(42) NOT NULL,
	"holder_address" char(42) NOT NULL,
	"balance" numeric(78, 0) NOT NULL,
	CONSTRAINT "token_holders_token_address_holder_address_pk" PRIMARY KEY("token_address","holder_address"),
	CONSTRAINT "token_holders_address_format" CHECK ("token_holders"."holder_address" ~ '^0x[0-9a-f]{40}$'),
	CONSTRAINT "token_holders_balance_positive" CHECK ("token_holders"."balance" > 0)
);
--> statement-breakpoint
CREATE TABLE "tokens" (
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
	CONSTRAINT "tokens_address_format" CHECK ("tokens"."address" ~ '^0x[0-9a-f]{40}$'),
	CONSTRAINT "tokens_owner_address_format" CHECK ("tokens"."owner_address" ~ '^0x[0-9a-f]{40}$'),
	CONSTRAINT "tokens_decimals_range" CHECK ("tokens"."decimals" BETWEEN 0 AND 18),
	CONSTRAINT "tokens_total_supply_positive" CHECK ("tokens"."total_supply" > 0)
);
--> statement-breakpoint
ALTER TABLE "launchpads" ADD CONSTRAINT "launchpads_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "public"."tokens"("address") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_links" ADD CONSTRAINT "social_links_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "public"."tokens"("address") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "token_holders" ADD CONSTRAINT "token_holders_token_address_tokens_address_fk" FOREIGN KEY ("token_address") REFERENCES "public"."tokens"("address") ON DELETE cascade ON UPDATE no action;