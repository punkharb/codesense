CREATE TABLE `achievements` (
	`user_id` text NOT NULL,
	`code` text NOT NULL,
	`earned_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `code`)
);
--> statement-breakpoint
CREATE INDEX `achievements_user_idx` ON `achievements` (`user_id`);--> statement-breakpoint
CREATE TABLE `auth_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`user_agent` text,
	`ip_hash` text,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`revoked_at` text
);
--> statement-breakpoint
CREATE INDEX `auth_sessions_user_idx` ON `auth_sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `daily_problems` (
	`date` text PRIMARY KEY NOT NULL,
	`problem_id` text NOT NULL,
	`problem_source` text NOT NULL,
	`language` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `magic_link_tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` text NOT NULL,
	`used_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `magic_link_token_idx` ON `magic_link_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `magic_link_user_idx` ON `magic_link_tokens` (`user_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`display_name` text,
	`slug` text NOT NULL,
	`plan` text DEFAULT 'free' NOT NULL,
	`elo_rating` integer DEFAULT 1200 NOT NULL,
	`peak_elo` integer DEFAULT 1200 NOT NULL,
	`email_verified_at` text,
	`email_digest_opt_in` integer DEFAULT false NOT NULL,
	`stripe_customer_id` text,
	`stripe_subscription_id` text,
	`subscription_status` text,
	`current_period_end` text,
	`trial_ends_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `users_email_idx` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `users_slug_idx` ON `users` (`slug`);--> statement-breakpoint
ALTER TABLE `battles` ADD `host_user_id` text;--> statement-breakpoint
ALTER TABLE `battles` ADD `opponent_user_id` text;--> statement-breakpoint
CREATE INDEX `battle_host_user_idx` ON `battles` (`host_user_id`);--> statement-breakpoint
CREATE INDEX `battle_opp_user_idx` ON `battles` (`opponent_user_id`);--> statement-breakpoint
ALTER TABLE `generated_problems` ADD `user_id` text;--> statement-breakpoint
CREATE INDEX `gp_user_idx` ON `generated_problems` (`user_id`);--> statement-breakpoint
ALTER TABLE `submissions` ADD `user_id` text;--> statement-breakpoint
ALTER TABLE `submissions` ADD `share_opt_in` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX `sub_user_idx` ON `submissions` (`user_id`);--> statement-breakpoint
CREATE INDEX `sub_user_created_idx` ON `submissions` (`user_id`,`created_at`);