import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import {
  campus,
  identify,
  checkWrite,
  type Store,
  Problem,
} from "../db/service.ts";
const owner = { uid: "owner", admin: true },
  student = { uid: "learner", admin: false },
  t = { uid: "tutor", admin: false },
  other = { uid: "second-student", admin: false };
const profile = { action: "register", name: "Юрий", direction: "Коммерция" };
const denied = (status: number) => (e: unknown) =>
  e instanceof Problem && e.status === status;
async function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const file of readdirSync("drizzle")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    db.exec(readFileSync("drizzle/" + file, "utf8"));
  const store: Store = {
    async all<T>(sql: string, ...args: (string | number | null)[]) {
      return db.prepare(sql).all(...args) as T[];
    },
    async write(sql, ...args) {
      return Number(db.prepare(sql).run(...args).changes);
    },
  };
  const call = (user: typeof t | null, command?: unknown) =>
    campus(store, user, command);
  for (const u of [owner, t, student, other]) await call(u, profile);
  const grant = async () => {
    await call(t, { action: "request" });
    const [{ id, seq }] = (await call(owner)).requests;
    await call(owner, { action: "decide", id, seq, state: "approved" });
  };
  return { db, call, grant };
}
test("Анонимный доступ закрыт. Владелец определяется по серверной настройке", async () => {
  const { call } = await setup();
  assert.equal(identify(null, "a@example.test"), null);
  assert.equal(
    identify({ email: "a@example.test", userId: "id" })?.admin,
    false,
  );
  assert.equal(
    identify({ email: "a@example.test", userId: "id" }, "A@example.test")
      ?.admin,
    true,
  );
  await assert.rejects(call(null), denied(401));
  await assert.rejects(call(null, profile), denied(401));
  assert.equal((await call(owner)).me?.role, "admin");
  assert.equal((await call(student)).me?.role, "student");
});
test("Источник запроса, формат и заголовок приложения", () => {
  const req = (origin: string) =>
    new Request("https://demo.test/api/campus", {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "x-profistart": "1",
      },
    });
  checkWrite(req("https://demo.test"));
  assert.throws(() => checkWrite(req("https://other.test")), denied(403));
  assert.throws(
    () => checkWrite(new Request("https://demo.test/api/campus")),
    denied(403),
  );
});
test("Нельзя назначить себе роль через профиль, прочитать чужой профиль или перезаписать более свежие данные", async () => {
  const { call } = await setup();
  const user = { uid: "new", admin: false };
  assert.equal((await call(user)).me, null);
  await assert.rejects(call(user, { ...profile, role: "admin" }), denied(400));
  await assert.rejects(
    call(user, { ...profile, direction: "wrong" }),
    denied(400),
  );
  await call(user, profile);
  await assert.rejects(call(user, profile), denied(409));
  const edit = { ...profile, action: "edit", name: "Елена", version: 1 };
  await assert.rejects(call(student, { ...edit, uid: t.uid }), denied(400));
  await assert.rejects(
    call(student, { ...edit, role: "teacher" }),
    denied(400),
  );
  assert.equal((await call(student, edit)).me?.name, "Елена");
  assert.equal((await call(t)).me?.name, "Юрий");
  await assert.rejects(call(student, edit), denied(409));
});
test("Заявку видит только администратор. Решение однократно и оставляет историю", async () => {
  const { call, db } = await setup();
  await call(t, { action: "request" });
  const [r] = (await call(owner)).requests;
  const decide = { action: "decide", seq: r.seq, id: r.id, state: "approved" };
  assert.equal((await call(student)).requests.length, 0);
  await assert.rejects(call(t, decide), denied(403));
  await assert.rejects(
    call(t, { action: "create", label: "КМ-21" }),
    denied(403),
  );
  await call(owner, decide);
  await assert.rejects(call(owner, decide), denied(409));
  assert.equal((await call(t)).me?.role, "teacher");
  assert.equal(db.prepare("SELECT * FROM access_events").all().length, 2);
});
test("Участники отделены, повторное вступление закрыто, журнал группы доступен только владельцу", async () => {
  const { call, grant } = await setup();
  await grant();
  const [room] = (await call(t, { action: "create", label: "КМ-21" })).rooms;
  assert.ok(room.code);
  const join = { action: "join", code: room.code };
  const member = await call(student, join);
  assert.equal(member.rooms[0].code, undefined);
  await assert.rejects(call(student, join), denied(409));
  assert.equal((await call(t)).rooms[0].students?.length, 1);
  assert.equal((await call(other)).rooms.length, 0);
  await assert.rejects(
    call(owner, { action: "invite", id: room.id, enabled: false }),
    denied(403),
  );
  await call(t, { action: "invite", id: room.id, enabled: false });
  await assert.rejects(call(other, join), denied(409));
});
test("После истечения приглашения и отзыва роли доступ закрывается", async () => {
  const { call, grant, db } = await setup();
  await grant();
  const [room] = (await call(t, { action: "create", label: "Ф-12" })).rooms;
  db.exec("UPDATE rooms SET expires=0");
  await assert.rejects(
    call(student, { action: "join", code: room.code }),
    denied(409),
  );
  const [fresh] = (
    await call(t, { action: "invite", id: room.id, enabled: true })
  ).rooms;
  const [r] = (await call(owner)).requests;
  await call(owner, {
    action: "decide",
    id: r.id,
    seq: r.seq,
    state: "revoked",
  });
  assert.equal((await call(t)).rooms.length, 0);
  await assert.rejects(
    call(t, { action: "create", label: "Ф-21" }),
    denied(403),
  );
  await assert.rejects(
    call(student, { action: "join", code: fresh.code }),
    denied(409),
  );
});
test("Версии личного ответа и изоляция от преподавателя и администратора", async () => {
  const { call, grant } = await setup();
  await grant();
  const draft = {
    action: "draft",
    task: 1,
    version: 0,
    answer: "Первый ответ",
  };
  await call(student, draft);
  assert.equal((await call(student)).drafts[0].answer, "Первый ответ");
  for (const u of [other, t, owner])
    assert.deepEqual((await call(u)).drafts, []);
  await assert.rejects(call(student, draft), denied(409));
  await assert.rejects(call(other, { ...draft, version: 1 }), denied(409));
  assert.equal(
    (await call(student, { ...draft, version: 1, answer: "Второй ответ" }))
      .drafts[0].version,
    2,
  );
});
test("Повторная выдача роли не оживляет старые приглашения", async () => {
  const { call, grant } = await setup();
  await grant();
  const [room] = (await call(t, { action: "create", label: "Новая группа" }))
    .rooms;
  const [r] = (await call(owner)).requests;
  await call(owner, {
    action: "decide",
    id: r.id,
    seq: r.seq,
    state: "revoked",
  });
  await grant();
  const [after] = (await call(t)).rooms;
  assert.equal(after.code, null);
  await assert.rejects(
    call(student, { action: "join", code: room.code }),
    denied(409),
  );
});
import { catalog, evidence, today } from "../app/learning.ts";
import { status, score } from "../app/model.ts";
async function groupSetup() {
  const ctx = await setup();
  const { call, grant } = ctx;
  await grant();
  const [room] = (await call(t, { action: "create", label: "КМ-21" })).rooms;
  await call(student, { action: "join", code: room.code });
  const assign = {
    action: "assign",
    room: room.id,
    topic: catalog[1],
    due: today(2),
  };
  const [item] = (await call(t, assign)).lessons;
  return { ...ctx, assign, id: item.id };
}
test("Назначение, личный черновик, возврат, две попытки, оценка и закрытое портфолио", async () => {
  const { call, id } = await groupSetup();
  const action = (action: string, version: number) => ({ action, id, version });
  await call(student, { ...action("saveAnswer", 1), text: "Секрет" });
  assert.equal((await call(t)).lessons[0].work.draft, "");
  const send = { ...action("submit", 2), text: "Ответ" };
  await call(student, send);
  await assert.rejects(call(student, send), denied(409));
  const review = {
    ...action("review", 3),
    scores: [4, 3, 3, 2],
    accepted: false,
    comment: "",
  };
  await assert.rejects(call(t, review), denied(409));
  await call(t, { ...review, comment: "Назовите риск" });
  await call(student, { ...send, version: 4, text: "Ответ с риском" });
  const { work } = (await call(t, { ...review, version: 5, accepted: true }))
    .lessons[0];
  assert.equal(status(work), "Проверено");
  assert.equal(work.attempts.length, 2);
  assert.equal(work.attempts[0].review?.comment, "Назовите риск");
  assert.equal(score(work.attempts[1].review!.scores), 77.5);
  const result = await call(student, {
    ...action("feature", 6),
    enabled: true,
  });
  assert.ok(result.lessons[0].work.star);
  assert.equal((await call(t)).lessons[0].work.star, false);
  await assert.rejects(call(student, { ...send, version: 7 }), denied(409));
});
test("Изоляция студента, разрешения автора группы, отзыв доступа и целостность проверки", async () => {
  const { call, assign, id } = await groupSetup();
  const op = { action: "submit", text: "A", version: 1, id };
  const review = {
    action: "review",
    id,
    version: 2,
    scores: [2, 3, 3, 4],
    accepted: true,
    comment: "",
  };
  await assert.rejects(call(other, op), denied(403));
  await assert.rejects(call(student, assign), denied(403));
  await assert.rejects(call(owner, assign), denied(403));
  await assert.rejects(
    call(student, { action: "feature", version: 1, id, enabled: true }),
    denied(409),
  );
  await call(student, op);
  assert.deepEqual((await call(other)).lessons, []);
  await assert.rejects(call(student, review), denied(403));
  await assert.rejects(call(owner, review), denied(403));
  await assert.rejects(
    call(t, { ...review, scores: [5, 5, 5, 5] }),
    denied(400),
  );
  const q = (await call(owner)).requests[0];
  await call(owner, {
    action: "decide",
    id: q.id,
    seq: q.seq,
    state: "revoked",
  });
  await assert.rejects(call(t, review), denied(403));
  assert.deepEqual((await call(t)).lessons, []);
});
test("Все шаблоны назначаются, повторный кейс не повышает уровень, учитываются последние три разных", async () => {
  const { call, assign } = await groupSetup();
  for (const topic of catalog) await call(t, { ...assign, topic });
  await assert.rejects(call(t, { ...assign, due: today(-1) }), denied(400));
  const list = (await call(student)).lessons
    .filter((l) => l.topic.metrics)
    .map((l) => ({
      ...l,
      work: {
        ...l.work,
        attempts: [
          {
            at: new Date().toISOString(),
            text: "OK",
            review: { scores: [4, 4, 3, 3], accepted: true, comment: "" },
          },
        ],
      },
    }));
  assert.equal(list.length, 4);
  assert.equal(evidence(list, 0).level, "Продвинутый");
  assert.equal(evidence(list, 2).level, "Базовый");
  assert.equal(evidence([list[0], list[0]], 0).level, "Начальный");
});
