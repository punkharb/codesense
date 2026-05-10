CREATE TABLE `ai_usage_log` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`session_id` text,
	`action` text NOT NULL,
	`provider` text NOT NULL,
	`model` text,
	`prompt_tokens` integer,
	`completion_tokens` integer,
	`cost_usd` text,
	`latency_ms` integer NOT NULL,
	`success` integer DEFAULT true NOT NULL,
	`request_id` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_usage_user_idx` ON `ai_usage_log` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ai_usage_session_idx` ON `ai_usage_log` (`session_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ai_usage_action_idx` ON `ai_usage_log` (`action`,`created_at`);--> statement-breakpoint
CREATE TABLE `referrals` (
	`id` text PRIMARY KEY NOT NULL,
	`inviter_user_id` text NOT NULL,
	`invited_user_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	`completed_at` text
);
--> statement-breakpoint
CREATE INDEX `ref_inviter_idx` ON `referrals` (`inviter_user_id`);--> statement-breakpoint
CREATE INDEX `ref_invited_idx` ON `referrals` (`invited_user_id`);--> statement-breakpoint
CREATE TABLE `stripe_events` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`received_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `battles` ADD `host_elo_delta` integer;--> statement-breakpoint
ALTER TABLE `battles` ADD `opponent_elo_delta` integer;