import { operations, change, today, type Lesson } from "../app/learning.ts";
import type { Work } from "../app/model.ts";
import { z } from "zod";
import {
  directions,
  type Campus,
  type Draft,
  type Profile,
  type RequestItem,
  type Room,
} from "../app/campus.ts";

type Arg = string | number | null;
export interface Store {
  all<T>(sql: string, ...args: Arg[]): Promise<T[]>;
  write(sql: string, ...args: Arg[]): Promise<number>;
}
export class Problem extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
const title = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .regex(/^[\p{L}\p{M}0-9 .’'№()–-]+$/u);
const name = title.regex(/\p{L}/u);
const id = z.string().uuid();
const rev = z.number().int().min(1);
const command = z.discriminatedUnion("action", [
  ...operations,
  z
    .object({
      action: z.literal("register"),
      name,
      direction: z.enum(directions),
    })
    .strict(),
  z
    .object({
      action: z.literal("edit"),
      name,
      direction: z.enum(directions),
      version: rev,
    })
    .strict(),
  z.object({ action: z.literal("request") }).strict(),
  z
    .object({
      action: z.literal("decide"),
      id,
      seq: rev,
      state: z.enum(["approved", "declined", "revoked"]),
    })
    .strict(),
  z.object({ action: z.literal("create"), label: title }).strict(),
  z.object({ action: z.literal("invite"), id, enabled: z.boolean() }).strict(),
  z
    .object({
      action: z.literal("join"),
      code: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-F0-9]{16}$/),
    })
    .strict(),
  z
    .object({
      action: z.literal("draft"),
      task: z.number().int().min(0).max(7),
      version: z.number().int().min(0),
      answer: z.string().max(5000),
    })
    .strict(),
]);
const accessFor = (field: string) =>
  "COALESCE((SELECT state FROM access_events e WHERE e.uid=" +
  field +
  " ORDER BY seq DESC LIMIT 1),'none')";
const profileSql =
  "SELECT p.id,p.name,p.direction,p.version," +
  accessFor("p.uid") +
  " AS access FROM profiles p WHERE p.uid=?";
function forbid(): never {
  throw new Problem("Для этого действия недостаточно прав.", 403);
}
const newCode = () =>
  crypto.randomUUID().replaceAll("-", "").slice(-16).toUpperCase();
export async function campus(
  store: Store,
  identity: { uid: string; admin: boolean } | null,
  body?: unknown,
): Promise<Campus> {
  if (!identity?.uid)
    throw new Problem("Войдите в аккаунт, чтобы открыть личный кабинет.", 401);
  const { uid, admin } = identity;
  const load = async () => {
    const [p] = await store.all<
      Pick<Profile, "id" | "name" | "direction" | "version" | "access">
    >(profileSql, uid);
    if (!p) return null;
    return {
      ...p,
      role: admin
        ? ("admin" as const)
        : p.access === "approved"
          ? ("teacher" as const)
          : ("student" as const),
    };
  };
  let me = await load();
  const now = Date.now();
  if (body !== undefined) {
    const valid = command.safeParse(body);
    if (!valid.success)
      throw new Problem(
        "Проверьте поля. Для имени или группы используйте от 2 до 64 символов, для приглашения — 16 символов.",
      );
    const op = valid.data;
    let changes = 0;
    if (op.action === "register") {
      if (me) throw new Problem("Профиль уже создан. Обновите страницу.", 409);
      changes = await store.write(
        "INSERT INTO profiles(uid,id,name,direction,created) VALUES(?,?,?,?,?) ON CONFLICT(uid) DO NOTHING",
        uid,
        crypto.randomUUID(),
        op.name,
        op.direction,
        now,
      );
    } else {
      if (!me) throw new Problem("Сначала создайте профиль.", 403);
      switch (op.action) {
        case "assign": {
          if (me.role === "student") forbid();
          if (op.due < today())
            throw new Problem("Срок уже истёк по московскому времени.");
          changes = await store.write(
            "INSERT INTO classwork(id,room,student,topic,due,created) SELECT lower(hex(randomblob(16))),r.id,m.student,?,?,? FROM rooms r JOIN members m ON r.id=m.room WHERE r.id=? AND r.teacher=? AND (?=1 OR " +
              accessFor("r.teacher") +
              "='approved')",
            JSON.stringify(op.topic),
            op.due,
            now,
            op.room,
            uid,
            +admin,
          );
          if (!changes)
            throw new Problem("Выберите свою группу с участниками.", 403);
          break;
        }
        case "submit":
        case "saveAnswer":
        case "review":
        case "feature": {
          const review = op.action === "review";
          if (review === (me.role === "student")) forbid();
          const scope = review
            ? "room IN (SELECT id FROM rooms r WHERE r.teacher=? AND (?=1 OR " +
              accessFor("r.teacher") +
              "='approved'))"
            : "student=?";
          const args = review ? [uid, +admin] : [uid];
          const [row] = await store.all<{ work: string; version: number }>(
            "SELECT work,version FROM classwork WHERE id=? AND " + scope,
            op.id,
            ...args,
          );
          if (!row) forbid();
          if (row.version !== op.version)
            throw new Problem(
              "Работа изменилась. Скопируйте ответ и обновите кабинет.",
              409,
            );
          const w = JSON.parse(row.work) as Work;
          const result = change(w, op, new Date(now).toISOString());
          if (w === result)
            throw new Problem(
              "Проверьте статус работы и комментарий к доработке.",
              409,
            );
          changes = await store.write(
            "UPDATE classwork SET work=?,version=version+1 WHERE id=? AND version=? AND " +
              scope,
            JSON.stringify(result),
            op.id,
            op.version,
            ...args,
          );
          break;
        }
        case "edit":
          changes = await store.write(
            "UPDATE profiles SET name=?,direction=?,version=version+1 WHERE uid=? AND version=?",
            op.name,
            op.direction,
            uid,
            op.version,
          );
          break;
        case "request":
          if (me.role !== "student") forbid();
          changes = await store.write(
            "INSERT INTO access_events(uid,actor,state,changed) SELECT uid,uid,'pending',? FROM profiles p WHERE uid=? AND " +
              accessFor("p.uid") +
              " IN ('none','revoked','declined')",
            now,
            uid,
          );
          break;
        case "decide":
          if (!admin || op.id === me.id) forbid();
          changes = await store.write(
            "INSERT INTO access_events(uid,actor,state,changed) SELECT p.uid,?,?,? FROM profiles p JOIN access_events a ON p.uid=a.uid WHERE p.id=? AND a.seq=? AND a.state=? AND a.seq=(SELECT max(seq) FROM access_events b WHERE b.uid=p.uid)",
            uid,
            op.state,
            now,
            op.id,
            op.seq,
            op.state === "revoked" ? "approved" : "pending",
          );
          break;
        case "create":
          if (me.role === "student") forbid();
          changes = await store.write(
            "INSERT INTO rooms(id,teacher,label,code,expires,created) SELECT ?,uid,?,?,?,? FROM profiles p WHERE uid=? AND (?=1 OR " +
              accessFor("p.uid") +
              "='approved') AND (SELECT count(*) FROM rooms WHERE teacher=?)<50 ON CONFLICT(teacher,label) DO NOTHING",
            crypto.randomUUID(),
            op.label,
            newCode(),
            now + 604800000,
            now,
            uid,
            +admin,
            uid,
          );
          if (!changes)
            throw new Problem(
              "Группа с таким названием уже есть или достигнут лимит в 50 групп.",
              409,
            );
          break;
        case "invite":
          if (me.role === "student") forbid();
          changes = await store.write(
            "UPDATE rooms SET code=?, expires=? WHERE id=? AND teacher=? AND (?=1 OR " +
              accessFor("rooms.teacher") +
              "='approved')",
            op.enabled ? newCode() : null,
            op.enabled ? now + 604800000 : 0,
            op.id,
            uid,
            +admin,
          );
          if (!changes) forbid();
          break;
        case "join":
          if (me.role !== "student") forbid();
          changes = await store.write(
            "INSERT INTO members(room,student,joined) SELECT id,?,? FROM rooms WHERE code=? AND expires>? AND teacher<>? AND NOT EXISTS(SELECT 1 FROM access_events a WHERE a.uid=rooms.teacher AND a.state='revoked' AND a.changed>=rooms.expires-604800000) ON CONFLICT(room,student) DO NOTHING",
            uid,
            now,
            op.code,
            now,
            uid,
          );
          if (!changes)
            throw new Problem(
              "Приглашение недействительно, истекло или вы уже в группе.",
              409,
            );
          break;
        case "draft":
          changes =
            op.version === 0
              ? await store.write(
                  "INSERT INTO practice(uid,task,answer,version,updated) VALUES(?,?,?,1,?) ON CONFLICT(uid,task) DO NOTHING",
                  uid,
                  op.task,
                  op.answer,
                  now,
                )
              : await store.write(
                  "UPDATE practice SET answer=?,version=version+1,updated=? WHERE uid=? AND task=? AND version=?",
                  op.answer,
                  now,
                  uid,
                  op.task,
                  op.version,
                );
          break;
      }
    }
    if (!changes)
      throw new Problem(
        "Данные уже изменились. Скопируйте свой текст и обновите страницу.",
        409,
      );
    me = await load();
  }
  const out: Campus = {
    me,
    admin,
    rooms: [],
    lessons: [],
    drafts: [],
    requests: [],
  };
  if (!me) return out;
  const student = me.role === "student";
  const lessons = await store.all<
    Omit<Lesson, "topic" | "work"> & { topic: string; work: string }
  >(
    "SELECT w.id,w.room,p.id AS student,p.name,r.label,w.topic,w.due,w.created,w.work,w.version FROM classwork w JOIN rooms r ON r.id=w.room JOIN profiles p ON p.uid=w.student WHERE " +
      (student ? "w.student=?" : "r.teacher=?") +
      " ORDER BY w.created DESC,p.name",
    uid,
  );
  out.lessons = lessons.map((row) => {
    const w = JSON.parse(row.work) as Work;
    return {
      ...row,
      topic: JSON.parse(row.topic),
      work: student ? w : { attempts: w.attempts, draft: "", star: false },
    };
  });
  out.drafts = await store.all<Draft>(
    "SELECT task,answer,version,updated FROM practice WHERE uid=? ORDER BY updated DESC",
    uid,
  );
  if (me.role === "student") {
    out.rooms = await store.all<Room>(
      "SELECT r.id,r.label,p.name AS teacher FROM rooms r JOIN members m ON m.room=r.id JOIN profiles p ON p.uid=r.teacher WHERE m.student=? ORDER BY m.joined DESC",
      uid,
    );
  } else {
    out.rooms = await store.all<Room>(
      "SELECT id,label,CASE WHEN NOT EXISTS(SELECT 1 FROM access_events a WHERE a.uid=rooms.teacher AND a.state='revoked' AND a.changed>=rooms.expires-604800000) THEN code ELSE NULL END AS code,expires FROM rooms WHERE teacher=? ORDER BY created DESC",
      uid,
    );
    const students = await store.all<{
      room: string;
      name: string;
      id: string;
    }>(
      "SELECT m.room,p.name,p.id FROM members m JOIN rooms r ON r.id=m.room JOIN profiles p ON m.student=p.uid WHERE r.teacher=? ORDER BY p.name",
      uid,
    );
    for (const room of out.rooms) {
      room.teacher = me.name;
      room.students = students
        .filter((s) => s.room === room.id)
        .map(({ name, id }) => ({ name, id }));
    }
  }
  if (admin)
    out.requests = await store.all<RequestItem>(
      "SELECT p.name,p.direction,p.id,e.seq,e.state FROM profiles p JOIN access_events e ON p.uid=e.uid WHERE e.seq=(SELECT max(seq) FROM access_events a WHERE a.uid=p.uid) AND e.state IN ('pending','approved') ORDER BY e.seq DESC",
    );
  return out;
}
export function identify(
  user: { userId: string; email: string } | null,
  owner?: string,
) {
  return user
    ? {
        uid: user.userId,
        admin:
          !!owner &&
          user.email.trim().toLowerCase() === owner.trim().toLowerCase(),
      }
    : null;
}
export function checkWrite(req: Request) {
  if (
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("x-profistart") !== "1" ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    forbid();
}
