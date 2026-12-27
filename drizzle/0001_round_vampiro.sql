CREATE TABLE `classwork` (
	`id` text PRIMARY KEY NOT NULL,
	`room` text NOT NULL,
	`student` text NOT NULL,
	`topic` text NOT NULL,
	`due` text NOT NULL,
	`created` integer NOT NULL,
	`work` text DEFAULT '{"draft":"","attempts":[],"star":false}' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`room`) REFERENCES `rooms`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`student`) REFERENCES `profiles`(`uid`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `work_student` ON `classwork` (`student`);--> statement-breakpoint
CREATE INDEX `work_room` ON `classwork` (`room`);