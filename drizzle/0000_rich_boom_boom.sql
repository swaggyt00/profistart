CREATE TABLE `access_events` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`uid` text NOT NULL,
	`actor` text NOT NULL,
	`state` text NOT NULL,
	`changed` integer NOT NULL,
	FOREIGN KEY (`uid`) REFERENCES `profiles`(`uid`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor`) REFERENCES `profiles`(`uid`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `access_user_seq` ON `access_events` (`uid`,`seq`);--> statement-breakpoint
CREATE TABLE `members` (
	`room` text NOT NULL,
	`student` text NOT NULL,
	`joined` integer NOT NULL,
	PRIMARY KEY(`room`, `student`),
	FOREIGN KEY (`room`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student`) REFERENCES `profiles`(`uid`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `student_rooms` ON `members` (`student`);--> statement-breakpoint
CREATE TABLE `practice` (
	`uid` text NOT NULL,
	`task` integer NOT NULL,
	`answer` text NOT NULL,
	`version` integer NOT NULL,
	`updated` integer NOT NULL,
	PRIMARY KEY(`uid`, `task`),
	FOREIGN KEY (`uid`) REFERENCES `profiles`(`uid`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`uid` text PRIMARY KEY NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL,
	`direction` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_id_unique` ON `profiles` (`id`);--> statement-breakpoint
CREATE TABLE `rooms` (
	`id` text PRIMARY KEY NOT NULL,
	`teacher` text NOT NULL,
	`label` text NOT NULL,
	`code` text,
	`expires` integer NOT NULL,
	`created` integer NOT NULL,
	FOREIGN KEY (`teacher`) REFERENCES `profiles`(`uid`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rooms_code_unique` ON `rooms` (`code`);--> statement-breakpoint
CREATE UNIQUE INDEX `teacher_room` ON `rooms` (`teacher`,`label`);