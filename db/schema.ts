import {
  sqliteTable,
  text,
  integer,
  index,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/sqlite-core";

export const profiles = sqliteTable("profiles", {
  uid: text("uid").primaryKey(),
  id: text("id").notNull().unique(),
  name: text("name").notNull(),
  direction: text("direction").notNull(),
  version: integer("version").notNull().default(1),
  created: integer("created").notNull(),
});
export const access = sqliteTable(
  "access_events",
  {
    seq: integer("seq").primaryKey({ autoIncrement: true }),
    uid: text("uid")
      .notNull()
      .references(() => profiles.uid),
    actor: text("actor")
      .notNull()
      .references(() => profiles.uid),
    state: text("state").notNull(),
    changed: integer("changed").notNull(),
  },
  (t) => [index("access_user_seq").on(t.uid, t.seq)],
);
export const rooms = sqliteTable(
  "rooms",
  {
    id: text("id").primaryKey(),
    teacher: text("teacher")
      .notNull()
      .references(() => profiles.uid),
    label: text("label").notNull(),
    code: text("code").unique(),
    expires: integer("expires").notNull(),
    created: integer("created").notNull(),
  },
  (t) => [uniqueIndex("teacher_room").on(t.teacher, t.label)],
);
export const members = sqliteTable(
  "members",
  {
    room: text("room")
      .notNull()
      .references(() => rooms.id),
    student: text("student")
      .notNull()
      .references(() => profiles.uid),
    joined: integer("joined").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.room, t.student] }),
    index("student_rooms").on(t.student),
  ],
);
export const practice = sqliteTable(
  "practice",
  {
    uid: text("uid")
      .notNull()
      .references(() => profiles.uid),
    task: integer("task").notNull(),
    answer: text("answer").notNull(),
    version: integer("version").notNull(),
    updated: integer("updated").notNull(),
  },
  (t) => [primaryKey({ columns: [t.uid, t.task] })],
);

export const classwork = sqliteTable(
  "classwork",
  {
    id: text("id").primaryKey(),
    room: text("room")
      .notNull()
      .references(() => rooms.id),
    student: text("student")
      .notNull()
      .references(() => profiles.uid),
    topic: text("topic").notNull(),
    due: text("due").notNull(),
    created: integer("created").notNull(),
    work: text("work")
      .notNull()
      .default('{"draft":"","attempts":[],"star":false}'),
    version: integer("version").notNull().default(1),
  },
  (t) => [index("work_student").on(t.student), index("work_room").on(t.room)],
);
