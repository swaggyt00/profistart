import { z } from "zod";
import {
  tasks,
  criteria,
  send,
  assess,
  status,
  score,
  type Work,
} from "./model.ts";
const topic = z
  .object({
    title: z.string().trim().min(3).max(100),
    brief: z.string().trim().min(20).max(3000),
    rubric: z.array(z.string().trim().min(2).max(50)).length(4),
    module: z.string().trim().min(2).max(60),
    kind: z.number().int().min(0).max(2),
    metrics: z
      .array(
        z.tuple([z.string().max(48), z.string().max(48), z.string().max(48)]),
      )
      .length(4)
      .optional(),
  })
  .strict();
export type Topic = z.infer<typeof topic>;
export const catalog: Topic[] = [
  tasks[3],
  tasks[0],
  {
    ...tasks[0],
    title: "Продвижение садового центра",
    brief:
      "Садовый центр «Росток» выделил 18 000 ₽ на продвижение наборов рассады в одном канале. Вклад заказа до затрат на рекламу — 1 000 ₽. За неделю можно отгрузить до 28 наборов.",
    metrics: [
      ["Показатель", "Поиск", "Каталог"],
      ["Расходы", "14 400 ₽", "18 000 ₽"],
      ["Обращения", "120", "100"],
      ["Покупатели", "24", "25"],
    ] as [string, string, string][],
  },
  ...tasks.filter((_, i) => i !== 3 && i !== 0),
].map(({ title, module, brief, kind, metrics, rubric }) => ({
  title,
  module,
  kind: metrics ? 0 : kind,
  brief: metrics
    ? brief +
      " Рассчитайте конверсию и стоимость покупателя. При постоянной стоимости спрогнозируйте заказы с учётом лимита и результат после рекламы. Обоснуйте выбор, назовите риск и порог пересмотра."
    : brief,
  metrics,
  rubric: rubric || criteria,
}));
const base = {
  id: z.string().regex(/^[a-f0-9]{32}$/),
  version: z.number().int().positive(),
};
const text = z.string().max(5000);
export const operations = [
  z
    .object({
      action: z.literal("assign"),
      room: z.string().uuid(),
      topic,
      due: z
        .string()
        .regex(/^\d{4}-\d\d-\d\d$/)
        .refine(
          (v) =>
            Number.isFinite(Date.parse(v)) &&
            new Date(v).toISOString().slice(0, 10) === v,
        ),
    })
    .strict(),
  z.object({ ...base, action: z.literal("saveAnswer"), text }).strict(),
  z
    .object({ ...base, action: z.literal("submit"), text: text.trim().min(1) })
    .strict(),
  z
    .object({
      ...base,
      action: z.literal("review"),
      scores: z.array(z.number().int().min(0).max(4)).length(4),
      comment: z.string().max(1500),
      accepted: z.boolean(),
    })
    .strict(),
  z
    .object({ ...base, action: z.literal("feature"), enabled: z.boolean() })
    .strict(),
] as const;
export type Op = z.infer<(typeof operations)[number]>;
export type Lesson = {
  id: string;
  room: string;
  student: string;
  name: string;
  label: string;
  topic: Topic;
  due: string;
  created: number;
  work: Work;
  version: number;
};
export function change(
  work: Work,
  op: Exclude<Op, { action: "assign" }>,
  at: string,
) {
  switch (op.action) {
    case "saveAnswer":
      return ["Проверено", "На проверке"].includes(status(work))
        ? work
        : { ...work, draft: op.text };
    case "submit": {
      const draft = { ...work, draft: op.text };
      const next = send(draft, at);
      return next === draft ? work : next;
    }
    case "review":
      return assess(work, op.scores, op.comment, op.accepted);
    case "feature":
      return status(work) === "Проверено"
        ? { ...work, star: op.enabled }
        : work;
  }
}
export function evidence(rows: Lesson[], j: number) {
  const unique = new Set<string>();
  const items = rows
    .filter(
      (l) =>
        status(l.work) === "Проверено" &&
        (j === 0
          ? l.topic.kind === 2 || !!l.topic.metrics
          : j === 1
            ? l.topic.kind === 1
            : l.topic.kind === 0),
    )
    .sort(
      (a, b) =>
        Date.parse(b.work.attempts.at(-1)!.at) -
        Date.parse(a.work.attempts.at(-1)!.at),
    )
    .filter((l) => {
      const key = JSON.stringify([
        l.topic.title,
        l.topic.brief,
        l.topic.metrics,
      ]);
      if (unique.has(key)) return false;
      unique.add(key);
      return true;
    })
    .slice(0, 3)
    .map((l) => ({
      l,
      n: score(
        l.work.attempts.at(-1)!.review!.scores,
        l.topic.metrics ? (j === 0 ? [0, 1] : [2, 3]) : undefined,
      ),
    }));
  const avg = items.reduce((sum, e) => sum + e.n, 0) / (items.length || 1);
  return {
    items,
    avg,
    level: !items.length
      ? "Нет данных"
      : items.length >= 3 && avg >= 85
        ? "Продвинутый"
        : items.length >= 2 && avg >= 60
          ? "Базовый"
          : "Начальный",
  };
}
export function today(days = 0) {
  return new Date(Date.now() + 10800000 + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
