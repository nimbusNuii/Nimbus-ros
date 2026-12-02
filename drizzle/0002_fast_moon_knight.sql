CREATE TABLE `operation_guards` (
	`id` text PRIMARY KEY NOT NULL,
	`value` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shop_members` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`shop` text NOT NULL,
	`email` text NOT NULL,
	`role` text NOT NULL,
	`created_at` text NOT NULL
);
