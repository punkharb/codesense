CREATE TABLE `battles` (
	`id` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`problem_id` text NOT NULL,
	`problem_source` text NOT NULL,
	`language` text NOT NULL,
	`difficulty` text NOT NULL,
	`per_player_budget_ms` integer NOT NULL,
	`host_session_id` text NOT NULL,
	`host_display_name` text,
	`host_joined_at` text NOT NULL,
	`host_started_at` text,
	`host_submitted_at` text,
	`host_submission_id` text,
	`opponent_session_id` text,
	`opponent_display_name` text,
	`opponent_joined_at` text,
	`opponent_started_at` text,
	`opponent_submitted_at` text,
	`opponent_submission_id` text,
	`winner_session_id` text,
	`host_score` integer,
	`opponent_score` integer,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `battle_host_idx` ON `battles` (`host_session_id`);--> statement-breakpoint
CREATE INDEX `battle_opponent_idx` ON `battles` (`opponent_session_id`);--> statement-breakpoint
CREATE INDEX `battle_status_idx` ON `battles` (`status`);--> statement-breakpoint
CREATE TABLE `generated_problems` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`difficulty` text NOT NULL,
	`theme` text,
	`language` text NOT NULL,
	`title` text NOT NULL,
	`function_name` text NOT NULL,
	`description` text NOT NULL,
	`examples` text NOT NULL,
	`starter_code` text NOT NULL,
	`test_cases` text NOT NULL,
	`rubric` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `gp_session_idx` ON `generated_problems` (`session_id`);--> statement-breakpoint
CREATE TABLE `submissions` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`problem_id` text NOT NULL,
	`problem_source` text NOT NULL,
	`problem_title` text NOT NULL,
	`code` text NOT NULL,
	`language` text NOT NULL,
	`server_results` text NOT NULL,
	`quality_score` integer NOT NULL,
	`quality_breakdown` text NOT NULL,
	`rubric_matches` text NOT NULL,
	`feedback` text NOT NULL,
	`suggestions` text NOT NULL,
	`duration_ms` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sub_session_idx` ON `submissions` (`session_id`);