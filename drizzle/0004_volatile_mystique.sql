CREATE TABLE `item_components` (
	`shop` text NOT NULL,
	`kind` text NOT NULL,
	`parent` text NOT NULL,
	`position` integer NOT NULL,
	`item` text NOT NULL,
	`qty` integer NOT NULL,
	PRIMARY KEY(`shop`, `kind`, `parent`, `position`)
);
--> statement-breakpoint
CREATE TABLE `customers` (
	`shop` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`note` text NOT NULL,
	`active` integer NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`shop`, `id`)
);
--> statement-breakpoint
CREATE INDEX `customers_shop_name` ON `customers` (`shop`,`name`);--> statement-breakpoint
CREATE TABLE `inventory_items` (
	`shop` text NOT NULL,
	`id` text NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`unit` text NOT NULL,
	`kind` text NOT NULL,
	`stock` integer NOT NULL,
	`cost` integer NOT NULL,
	`low` integer NOT NULL,
	PRIMARY KEY(`shop`, `id`)
);
--> statement-breakpoint
CREATE TABLE `ledger_events` (
	`shop` text NOT NULL,
	`id` text NOT NULL,
	`position` integer NOT NULL,
	`at` text NOT NULL,
	`type` text NOT NULL,
	`note` text NOT NULL,
	`income` integer NOT NULL,
	`expense` integer NOT NULL,
	`cogs` integer NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`shop`, `id`)
);
--> statement-breakpoint
CREATE INDEX `ledger_shop_date` ON `ledger_events` (`shop`,`at`);--> statement-breakpoint
CREATE INDEX `ledger_shop_type` ON `ledger_events` (`shop`,`type`);--> statement-breakpoint
CREATE TABLE `ledger_lines` (
	`shop` text NOT NULL,
	`event` text NOT NULL,
	`position` integer NOT NULL,
	`menu` text NOT NULL,
	`qty` integer NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`shop`, `event`, `position`)
);
--> statement-breakpoint
CREATE TABLE `legacy_store_snapshots` (
	`shop` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`body` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `print_jobs` (
	`shop` text NOT NULL,
	`id` text NOT NULL,
	`order_id` text NOT NULL,
	`kind` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`shop`, `id`)
);
--> statement-breakpoint
CREATE INDEX `prints_shop_status` ON `print_jobs` (`shop`,`status`);--> statement-breakpoint
CREATE TABLE `purchase_units` (
	`shop` text NOT NULL,
	`item` text NOT NULL,
	`name` text NOT NULL,
	`factor` integer NOT NULL,
	PRIMARY KEY(`shop`, `item`, `name`)
);
--> statement-breakpoint
CREATE TABLE `production_recipes` (
	`shop` text NOT NULL,
	`id` text NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`output` text NOT NULL,
	`output_qty` integer NOT NULL,
	PRIMARY KEY(`shop`, `id`)
);
--> statement-breakpoint
CREATE TABLE `sale_menus` (
	`shop` text NOT NULL,
	`id` text NOT NULL,
	`position` integer NOT NULL,
	`name` text NOT NULL,
	`price` integer NOT NULL,
	PRIMARY KEY(`shop`, `id`)
);
--> statement-breakpoint
CREATE TABLE `sales_orders` (
	`shop` text NOT NULL,
	`id` text NOT NULL,
	`number` text NOT NULL,
	`created_at` text NOT NULL,
	`customer` text,
	`status` text NOT NULL,
	`kitchen_status` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`shop`, `id`)
);
--> statement-breakpoint
CREATE INDEX `orders_shop_customer` ON `sales_orders` (`shop`,`customer`);--> statement-breakpoint
CREATE INDEX `orders_shop_kitchen` ON `sales_orders` (`shop`,`kitchen_status`);--> statement-breakpoint
CREATE TABLE `stock_moves` (
	`shop` text NOT NULL,
	`event` text NOT NULL,
	`position` integer NOT NULL,
	`item` text NOT NULL,
	`qty` integer NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`shop`, `event`, `position`)
);
--> statement-breakpoint
CREATE INDEX `moves_shop_item` ON `stock_moves` (`shop`,`item`);