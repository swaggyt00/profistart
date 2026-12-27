import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  score,
  send,
  assess,
  status,
  skill,
  weights,
} from "../app/model.ts";
const making = () => initial(1700000000000).works;
const at = "2026-12-27T18:00:00Z";
test("Веса и оценки из практикума", () => {
  assert.equal(
    weights.reduce((a, b) => a + b),
    100,
  );
  const marks = [4, 3, 3, 2];
  assert.equal(score(marks), 77.5);
  assert.equal(score(marks, [0, 1]).toFixed(2), "88.64");
  assert.equal(score(marks, [2, 3]).toFixed(2), "63.89");
});
test("Пустой ответ и повторная сдача", () => {
  const w = making()[1];
  assert.equal(status(w), "Назначено");
  assert.equal(send(w, at), w);
  const a = send({ ...w, draft: "Решение" }, at);
  assert.equal(status(a), "На проверке");
  assert.equal(send(a, at), a);
});
test("Обязательные замечания и диапазон баллов", () => {
  const a = send({ ...making()[0], draft: "Версия 2" }, at);
  assert.equal(assess(a, [1, 3, 4, 0], " ", false), a);
  for (const x of [-1, 3.8, 5])
    assert.equal(assess(a, [1, 2, 3, x], "", true), a);
  assert.equal(assess(a, [4, 3, 2], "", true), a);
});
test("История доработки и неизменяемость принятой попытки", () => {
  const a = send({ ...making()[1], draft: "Первое письмо" }, at);
  const b = assess(a, [2, 3, 4, 2], "Предложите время", false);
  assert.equal(status(b), "На доработке");
  const last = assess(
    send({ ...b, draft: "Второе письмо" }, at),
    [4, 4, 4, 4],
    "",
    true,
  );
  assert.equal(last.attempts.length, 2);
  assert.equal(last.attempts[0].review?.comment, "Предложите время");
  assert.equal(last.attempts[0].text, "Первое письмо");
  assert.equal(status(last), "Проверено");
  assert.equal(assess(last, [1, 1, 1, 1], "", true), last);
});
test("До проверки навык не растёт, после — только один вклад", () => {
  const works = making(),
    before = skill(works, 0);
  works[0] = send({ ...works[0], draft: "Правки" }, at);
  assert.deepEqual(skill(works, 0), before);
  works[0] = assess(works[0], [4, 3, 3, 2], "", true);
  assert.equal(skill(works, 0).rows.length, 3);
  assert.equal(skill(works, 0).rows.filter((r) => r.i === 0).length, 1);
  assert.equal(skill(works, 2).rows[0].n.toFixed(2), "63.89");
});
test("Один и два отличных результата не дают продвинутый уровень", () => {
  const works = making().map((w) => ({
    ...w,
    attempts: [] as typeof w.attempts,
  }));
  assert.equal(skill(works, 1).level, "Нет данных");
  for (const [j, i] of [1, 4, 7].entries()) {
    works[i] = assess(
      send({ ...works[i], draft: "Ответ" }, at),
      [4, 4, 4, 4],
      "",
      true,
    );
    assert.equal(
      skill(works, 1).level,
      ["Начальный", "Базовый", "Продвинутый"][j],
    );
  }
});
