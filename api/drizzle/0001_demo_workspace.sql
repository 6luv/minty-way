CREATE SCHEMA "demo";
--> statement-breakpoint
CREATE TABLE "demo"."launchpads" (
	"workspace_id" bigint NOT NULL,
	"token_address" char(42) NOT NULL,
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
	CONSTRAINT "launchpads_workspace_id_token_address_pk" PRIMARY KEY("workspace_id","token_address"),
	CONSTRAINT "launchpads_token_pool_positive" CHECK ("demo"."launchpads"."token_pool" > 0),
	CONSTRAINT "launchpads_target_amount_positive" CHECK ("demo"."launchpads"."target_amount_wei" > 0),
	CONSTRAINT "launchpads_winning_tickets_positive" CHECK ("demo"."launchpads"."winning_tickets" > 0),
	CONSTRAINT "launchpads_subscriber_count_range" CHECK ("demo"."launchpads"."subscriber_count" >= 0),
	CONSTRAINT "launchpads_ticket_price_whole" CHECK ("demo"."launchpads"."target_amount_wei" % NULLIF("demo"."launchpads"."winning_tickets", 0) = 0),
	CONSTRAINT "launchpads_schedule_order" CHECK ("demo"."launchpads"."subscription_start_at" < "demo"."launchpads"."subscription_end_at"
        AND "demo"."launchpads"."subscription_end_at" <= "demo"."launchpads"."ticket_start_at"
        AND "demo"."launchpads"."ticket_start_at" < "demo"."launchpads"."ticket_end_at"
        AND "demo"."launchpads"."ticket_end_at" <= "demo"."launchpads"."lottery_start_at"
        AND "demo"."launchpads"."lottery_start_at" < "demo"."launchpads"."lottery_end_at"
        AND "demo"."launchpads"."lottery_end_at" <= "demo"."launchpads"."redemption_at"),
	CONSTRAINT "launchpads_token_pool_whole" CHECK ("demo"."launchpads"."token_pool" % NULLIF("demo"."launchpads"."winning_tickets", 0) = 0)
);
--> statement-breakpoint
CREATE TABLE "demo"."social_links" (
	"workspace_id" bigint NOT NULL,
	"token_address" char(42) NOT NULL,
	"type" "link_type" NOT NULL,
	"url" text NOT NULL,
	CONSTRAINT "social_links_workspace_id_token_address_type_pk" PRIMARY KEY("workspace_id","token_address","type"),
	CONSTRAINT "social_links_url_https" CHECK ("demo"."social_links"."url" LIKE 'https://%')
);
--> statement-breakpoint
CREATE TABLE "demo"."token_holders" (
	"workspace_id" bigint NOT NULL,
	"token_address" char(42) NOT NULL,
	"holder_address" char(42) NOT NULL,
	"balance" numeric(78, 0) NOT NULL,
	CONSTRAINT "token_holders_workspace_id_token_address_holder_address_pk" PRIMARY KEY("workspace_id","token_address","holder_address"),
	CONSTRAINT "token_holders_address_format" CHECK ("demo"."token_holders"."holder_address" ~ '^0x[0-9a-f]{40}$'),
	CONSTRAINT "token_holders_balance_range" CHECK ("demo"."token_holders"."balance" >= 0)
);
--> statement-breakpoint
CREATE TABLE "demo"."tokens" (
	"workspace_id" bigint NOT NULL,
	"address" char(42) NOT NULL,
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
	CONSTRAINT "tokens_workspace_id_address_pk" PRIMARY KEY("workspace_id","address"),
	CONSTRAINT "tokens_address_format" CHECK ("demo"."tokens"."address" ~ '^0x[0-9a-f]{40}$'),
	CONSTRAINT "tokens_owner_address_format" CHECK ("demo"."tokens"."owner_address" ~ '^0x[0-9a-f]{40}$'),
	CONSTRAINT "tokens_decimals_range" CHECK ("demo"."tokens"."decimals" BETWEEN 0 AND 18),
	CONSTRAINT "tokens_total_supply_positive" CHECK ("demo"."tokens"."total_supply" > 0)
);
--> statement-breakpoint
CREATE TABLE "demo"."participations" (
	"workspace_id" bigint NOT NULL,
	"token_address" char(42) NOT NULL,
	"ticket_count" integer DEFAULT 0 NOT NULL,
	"subscribed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "participations_workspace_id_token_address_pk" PRIMARY KEY("workspace_id","token_address"),
	CONSTRAINT "participations_ticket_count_range" CHECK ("demo"."participations"."ticket_count" BETWEEN 0 AND 30)
);
--> statement-breakpoint
CREATE TABLE "demo"."workspaces" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "demo"."workspaces_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"token_hash" char(64) NOT NULL,
	"points" integer DEFAULT 10000 NOT NULL,
	"action_count" integer DEFAULT 0 NOT NULL,
	"token_count" integer DEFAULT 0 NOT NULL,
	"recipient_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "workspaces_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "workspaces_points_range" CHECK ("demo"."workspaces"."points" >= 0),
	CONSTRAINT "workspaces_action_count_range" CHECK ("demo"."workspaces"."action_count" BETWEEN 0 AND 200),
	CONSTRAINT "workspaces_token_count_range" CHECK ("demo"."workspaces"."token_count" BETWEEN 0 AND 5),
	CONSTRAINT "workspaces_recipient_count_range" CHECK ("demo"."workspaces"."recipient_count" BETWEEN 0 AND 500)
);
--> statement-breakpoint
ALTER TABLE "demo"."launchpads" ADD CONSTRAINT "launchpads_token_fk" FOREIGN KEY ("workspace_id","token_address") REFERENCES "demo"."tokens"("workspace_id","address") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demo"."social_links" ADD CONSTRAINT "social_links_token_fk" FOREIGN KEY ("workspace_id","token_address") REFERENCES "demo"."tokens"("workspace_id","address") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demo"."token_holders" ADD CONSTRAINT "token_holders_token_fk" FOREIGN KEY ("workspace_id","token_address") REFERENCES "demo"."tokens"("workspace_id","address") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demo"."tokens" ADD CONSTRAINT "tokens_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "demo"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demo"."participations" ADD CONSTRAINT "participations_launchpad_fk" FOREIGN KEY ("workspace_id","token_address") REFERENCES "demo"."launchpads"("workspace_id","token_address") ON DELETE cascade ON UPDATE no action;