"use client";
import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  Plus,
  Printer,
  Star,
  Send,
} from "lucide-react";
import { type Room } from "./campus";
import { status, statuses, weights, skillNames, score } from "./model";
import {
  type Lesson,
  type Topic,
  type Op,
  catalog,
  today,
  evidence,
} from "./learning";
import { Studio } from "./studio";

type Act = (op: Op, message: string) => Promise<boolean>;
type Props = {
  lessons: Lesson[];
  rooms: Room[];
  teacher: boolean;
  act: Act;
  personal: string;
  demo?: boolean;
  switchRole?: () => void;
};
const points = (n: number) =>
  n.toLocaleString("ru-RU", { maximumFractionDigits: 1 });
const stamp = (time: string) =>
  new Date(time).toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Europe/Moscow",
  });
const tasks = ["Маркетинг", "Деловая переписка", "Финансы"];
function Brief({ t }: { t: Topic }) {
  return (
    <>
      <h2>{t.title}</h2>
      <p>{t.brief}</p>
      {t.metrics && (
        <table>
          <tbody>
            {t.metrics.map((row, i) => (
              <tr key={i}>
                {row.map((v, k) => (
                  <td key={k}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
function Create({
  rooms,
  act,
  done,
}: {
  rooms: Room[];
  act: Act;
  done: () => void;
}) {
  const [room, pick] = useState(
      rooms.find((r) => r.students?.length)?.id || "",
    ),
    [i, choose] = useState(2),
    [due, deadline] = useState(today(7)),
    [custom, edit] = useState<Topic>({
      title: "",
      brief: "",
      kind: 0,
      module: tasks[0],
      rubric: ["Анализ данных", "Обоснование", "Решение", "Риски"],
    });
  const topic = i === -1 ? custom : catalog[i];
  const count = rooms.find((r) => r.id === room)?.students?.length || 0;
  return (
    <form
      className="columns editor"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          await act(
            { action: "assign", topic, room, due },
            "Кейс назначен участникам группы",
          )
        )
          done();
      }}
    >
      <section className="card flow">
        <h2>Новое задание</h2>
        <label>
          Учебная группа
          <select required value={room} onChange={(e) => pick(e.target.value)}>
            <option value="">Выберите группу</option>
            {rooms.map((r) => (
              <option key={r.id} disabled={!r.students?.length} value={r.id}>
                {r.label} · {r.students?.length || 0} чел.
              </option>
            ))}
          </select>
        </label>
        {!count && (
          <p>
            Создайте группу и пригласите студентов во вкладке «Группы». Для
            назначения нужен хотя бы один участник.
          </p>
        )}
        <label>
          Кейс
          <select value={i} onChange={(e) => choose(+e.target.value)}>
            <option value={-1}>Создать свой кейс</option>
            {catalog.map((t, k) => (
              <option value={k} key={k}>
                {k < 3 ? "М" + (k + 1) + " · " : ""}
                {t.title}
              </option>
            ))}
          </select>
        </label>
        {i === -1 && (
          <>
            <label>
              Направление
              <select
                value={custom.kind}
                onChange={(e) =>
                  edit({
                    ...custom,
                    kind: +e.target.value,
                    module: tasks[+e.target.value],
                  })
                }
              >
                {tasks.map((m, k) => (
                  <option key={m} value={k}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Название
              <input
                required
                minLength={3}
                maxLength={100}
                value={custom.title}
                onChange={(e) => edit({ ...custom, title: e.target.value })}
              />
            </label>
            <label>
              Условие и ожидаемый результат
              <textarea
                required
                minLength={20}
                maxLength={3000}
                value={custom.brief}
                onChange={(e) => edit({ ...custom, brief: e.target.value })}
              />
            </label>
            {custom.rubric.map((c, k) => (
              <label key={k}>
                Критерий {k + 1} · {weights[k]}%
                <input
                  required
                  minLength={2}
                  maxLength={50}
                  value={c}
                  onChange={(e) =>
                    edit({
                      ...custom,
                      rubric: custom.rubric.map((v, j) =>
                        j === k ? e.target.value : v,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </>
        )}
        <label>
          Срок сдачи по Москве
          <input
            type="date"
            min={today()}
            required
            value={due}
            onChange={(e) => deadline(e.target.value)}
          />
        </label>
        <button
          className="primary"
          disabled={
            !count ||
            topic.title.trim().length < 3 ||
            topic.brief.trim().length < 20 ||
            topic.rubric.some((s) => s.trim().length < 2)
          }
        >
          <Send size={17} />
          Назначить группе
        </button>
      </section>
      <aside className="card flow">
        <small>Так увидит студент</small>
        <Brief t={topic} />
        <Rubric t={topic} />
        <p>
          Задание получат текущие участники группы. После срока можно отправить
          работу с отметкой об опоздании.
        </p>
      </aside>
    </form>
  );
}
function Rubric({ t }: { t: Topic }) {
  return (
    <div className="psRubric">
      {t.rubric.map((s, k) => (
        <div className="between" key={k}>
          <span>{s}</span>
          <b>{weights[k]}%</b>
        </div>
      ))}
    </div>
  );
}
function Badge({ l }: { l: Lesson }) {
  const s = status(l.work);
  return <span className={"tag s" + statuses.indexOf(s)}>{s}</span>;
}
function Detail({
  l,
  teacher,
  act,
  demo,
  switchRole,
}: { l: Lesson } & Pick<Props, "teacher" | "act" | "demo" | "switchRole">) {
  const { work: w, topic: t, id, version } = l;
  const a = w.attempts.at(-1),
    s = status(w),
    ready = s === "На проверке",
    done = s === "Проверено";
  const [text, write] = useState(w.draft),
    [comment, note] = useState(""),
    [values, mark] = useState([-1, -1, -1, -1]);
  const complete = !values.includes(-1);
  const sample = t.brief === catalog[1].brief;
  const review = (accepted: boolean) =>
    act(
      { action: "review", id, version, comment, accepted, scores: values },
      accepted ? "Работа принята" : "Работа возвращена с комментарием",
    );
  return (
    <div className="columns editor">
      <section className="card flow">
        <div className="between flex-wrap">
          <Badge l={l} />
          <small>
            {l.label} · {l.name}
          </small>
        </div>
        <Brief t={t} />
        <div className="metadata">
          <CalendarDays size={16} />
          До {l.due.split("-").reverse().join(".")} · МСК
        </div>
        <Rubric t={t} />
        {w.attempts.length > 0 && (
          <>
            <h3>История работы</h3>
            {w.attempts.map(({ text, at, review: r }, k) => (
              <details key={k} open={k === w.attempts.length - 1}>
                <summary>
                  Попытка {k + 1} · {stamp(at)} МСК{" "}
                  {new Date(at).getTime() >
                  Date.parse(l.due + "T23:59:59.999+03:00")
                    ? "· После срока"
                    : ""}
                </summary>
                <p className="psText">{text}</p>
                {r && (
                  <div className="psRubric">
                    <b>
                      {r.accepted ? "Принято" : "На доработку"} ·{" "}
                      {points(score(r.scores))} / 100
                    </b>
                    {r.scores.map((n, j) => (
                      <div key={j}>
                        {t.rubric[j]} · {n}/4
                      </div>
                    ))}
                    {r.comment && <p className="psText">{r.comment}</p>}
                  </div>
                )}
              </details>
            ))}
          </>
        )}
      </section>
      <aside className="card flow">
        {done ? (
          <>
            <div className="psScore">
              {points(score(a!.review!.scores))}
              <small> / 100</small>
            </div>
            <h2>Работа принята</h2>
            <p>Оценка учтена в разделе «Компетенции».</p>
            {!teacher && (
              <button
                className="primary"
                onClick={() =>
                  act(
                    { action: "feature", id, version, enabled: !w.star },
                    w.star ? "Работа убрана" : "Работа добавлена в портфолио",
                  )
                }
              >
                <Star size={18} />
                {w.star ? "Убрать из портфолио" : "В портфолио"}
              </button>
            )}
          </>
        ) : teacher ? (
          ready ? (
            <>
              <h2>Оценить ответ</h2>
              {teacher &&
                catalog.slice(0, 3).some((c) => c.brief === t.brief) && (
                  <details>
                    <summary>Ориентиры для проверки</summary>
                    <p>
                      {
                        [
                          "Карта города — 15%, 800 ₽, 18 заказов, 3 600 ₽ после рекламы. Группа района — 20%, 600 ₽, 24 заказа, но можно обслужить только 23. Итог 8 600 ₽.",
                          "Группа района — 25%, 600 ₽, 30 заказов, 9 000 ₽ после рекламы. Поиск — 12%, 750 ₽, 24 заказа, 3 600 ₽. При росте цены покупателя до 750 ₽ преимущество группы исчезнет.",
                          "Поиск — 20%, 600 ₽, спрос на 30 наборов. С учётом лимита 28 заказов дадут 10 000 ₽. Каталог — 25%, 720 ₽, 25 заказов и 7 000 ₽. Более высокая конверсия каталога не покрывает разницу в цене привлечения.",
                        ][catalog.findIndex((c) => c.brief === t.brief)]
                      }
                    </p>
                  </details>
                )}
              <p>
                0 — нет ответа, 1 — серьёзные ошибки, 2 — частично верно, 3 —
                небольшие недочёты, 4 — выполнено полностью.
              </p>
              {t.rubric.map((r, j) => (
                <div key={j} className="scale">
                  <b>
                    {r} · {weights[j]}%
                  </b>
                  <div>
                    {[0, 1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        aria-label={r + " " + n}
                        aria-pressed={values[j] === n}
                        onClick={() =>
                          mark(values.map((v, k) => (k === j ? n : v)))
                        }
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {complete && <h3>Итого · {points(score(values))} / 100</h3>}
              <label>
                Комментарий
                <textarea
                  placeholder="Что получилось и что стоит уточнить?"
                  maxLength={1500}
                  value={comment}
                  onChange={(e) => note(e.target.value)}
                />
              </label>
              <div className="psButtons">
                <button
                  className="primary"
                  disabled={!complete}
                  onClick={() => review(true)}
                >
                  <Check size={18} />
                  Принять
                </button>
                <button
                  className="soft"
                  disabled={!complete || !comment.trim()}
                  onClick={() => review(false)}
                >
                  На доработку
                </button>
              </div>
              <small>Для возврата укажите, что исправить.</small>
            </>
          ) : (
            <>
              <h2>Ждём ответ студента</h2>
              <p>После отправки здесь появится форма проверки.</p>
            </>
          )
        ) : ready ? (
          <>
            <h2>Ответ отправлен</h2>
            <p>
              После проверки здесь появятся оценка и комментарий преподавателя.
            </p>
          </>
        ) : (
          <>
            <h2>{a ? "Доработка" : "Ваше решение"}</h2>
            <label>
              Ответ студента
              <textarea
                rows={8}
                maxLength={5000}
                value={text}
                onChange={(e) => write(e.target.value)}
                placeholder="Опишите ход решения и обоснуйте вывод…"
              />
            </label>
            {demo && sample && (
              <button
                className="link"
                onClick={() =>
                  write(
                    "Группа района даёт 20/80 = 25%, стоимость покупателя 12 000/20 = 600 ₽. Поиск даёт 24/200 = 12% и 18 000/24 = 750 ₽. При бюджете 18 000 ₽ получим 30 или 24 заказа, оба варианта в пределах лимита 35. После рекламы останется 30 × 900 − 18 000 = 9 000 ₽ против 3 600 ₽. Выбираю группу района." +
                      (a
                        ? " При росте цены покупателя до 750 ₽ преимущество исчезнет. Проверю показатель после первых 10 покупок."
                        : ""),
                  )
                }
              >
                Вставить учебный пример
              </button>
            )}
            <div className="psButtons">
              <button
                disabled={!text.trim()}
                className="primary"
                onClick={() =>
                  act(
                    { action: "submit", id, version, text },
                    "Ответ отправлен на проверку",
                  )
                }
              >
                <Send size={16} />
                Отправить
              </button>
              <button
                disabled={w.draft === text}
                className="soft"
                onClick={() =>
                  act(
                    { action: "saveAnswer", id, version, text },
                    "Черновик сохранён",
                  )
                }
              >
                Сохранить черновик
              </button>
            </div>
            <small>
              Перед выходом сохраните текст. Черновик виден только вам.
            </small>
          </>
        )}
        {demo && (
          <button className="soft" onClick={switchRole}>
            {teacher ? "Перейти к студенту" : "Перейти к преподавателю"}{" "}
            <ArrowUpRight size={17} />
          </button>
        )}
      </aside>
    </div>
  );
}
function Skills({
  rows,
  open,
}: {
  rows: Lesson[];
  open: (id: string) => void;
}) {
  return (
    <>
      <div className="psGrid">
        {skillNames.map((name, j) => {
          const { items, avg, level } = evidence(rows, j);
          return (
            <section className="card flow" key={j}>
              <h3>{name}</h3>
              <div className="psScore">{items.length ? points(avg) : "—"}</div>
              <b>{level}</b>
              {items.map(({ l, n }) => (
                <button
                  className="between"
                  key={l.id}
                  onClick={() => open(l.id)}
                >
                  <span>{l.topic.title}</span>
                  <b>{points(n)}</b>
                </button>
              ))}
              {!items.length && <p>Пока нет принятых работ.</p>}
            </section>
          );
        })}
      </div>
      <p className="psInfo">
        Среднее по трём последним разным принятым кейсам. Для задач с таблицей
        первые два критерия относятся к аналитике, последние два — к маркетингу.
        Сумма весов пересчитывается до 100%. Базовый уровень требует двух кейсов
        и 60 баллов, продвинутый — трёх и 85.
      </p>
    </>
  );
}
export function Classroom(props: Props) {
  const { lessons, rooms, teacher, act, personal, demo } = props;
  const [tab, go] = useState(0),
    [id, set] = useState(""),
    [group, filter] = useState(""),
    [user, who] = useState(""),
    [query, search] = useState(""),
    [pending, only] = useState(false);
  useEffect(() => {
    if (demo && location.hash === "#studio") {
      const timer = setTimeout(() => go(3), 0);
      return () => clearTimeout(timer);
    }
  }, [demo]);
  const example = lessons.find((l) => l.id === "1".repeat(32));
  const suggestion = !example
    ? ""
    : status(example.work) === "Проверено"
      ? example.work.star
        ? "Покажите результат в портфолио и откройте «Компетенции», чтобы объяснить оценку."
        : "Откройте проверенную работу и добавьте её в портфолио."
      : status(example.work) === "На проверке"
        ? "Перейдите к преподавателю, откройте ответ и оцените его по четырём критериям."
        : status(example.work) === "На доработке"
          ? "Откройте комментарий преподавателя и дополните ответ."
          : "Откройте «Выбор рекламного канала», отправьте ответ и перейдите к преподавателю.";
  const selected = lessons.find((l) => l.id === id);
  const list = lessons.filter(
    (l) => (!group || l.room === group) && (!user || l.student === user),
  );
  const stars = list.filter(
    (l) => l.work.star && status(l.work) === "Проверено",
  );
  const waiting = list.filter((l) => status(l.work) === "На проверке").length;
  const accepted = list.filter((l) => status(l.work) === "Проверено").length;
  const filtered = list.filter(
    (l) =>
      (!teacher || !pending || status(l.work) === "На проверке") &&
      (l.topic.title + " " + l.name + " " + l.label)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function open(key: string) {
    set(key);
    window.scrollTo(0, 0);
  }
  const current = teacher && tab === 2 ? 0 : tab;
  return (
    <div className="psClass">
      {selected || (id === "new" && teacher) ? (
        <>
          <button className="back" onClick={() => open("")}>
            Назад к списку
          </button>
          {selected ? (
            <Detail key={id + teacher} l={selected} {...props} />
          ) : teacher ? (
            <Create
              act={act}
              rooms={rooms}
              done={() => {
                open("");
                go(0);
                filter("");
                who("");
                only(false);
                search("");
              }}
            />
          ) : null}
        </>
      ) : (
        <>
          <div className="subnav">
            {[
              ["Задания", BookOpen],
              ["Компетенции", ChartNoAxesColumn],
              ["Портфолио", Star],
              ["Тренажёры", Plus],
            ].map(([label, Icon], k) =>
              teacher && k === 2 ? null : (
                <button
                  key={k}
                  aria-pressed={current === k}
                  onClick={() => go(k)}
                >
                  <Icon size={17} />
                  {String(label)}
                </button>
              ),
            )}
          </div>
          {teacher && current < 2 && (
            <div className="psFilters">
              <select
                aria-label="Группа"
                value={group}
                onChange={(e) => {
                  filter(e.target.value);
                  who("");
                }}
              >
                <option value="">Все группы</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Студент"
                value={user}
                onChange={(e) => who(e.target.value)}
              >
                <option value="">Все студенты</option>
                {[
                  ...new Map(
                    lessons
                      .filter((l) => !group || l.room === group)
                      .map((l) => [l.student, l.name]),
                  ).entries(),
                ].map(([key, v]) => (
                  <option value={key} key={key}>
                    {v} · {key.slice(0, 4)}
                  </option>
                ))}
              </select>
            </div>
          )}
          {current === 0 ? (
            <div className="columns editor psList">
              <section className="card flow">
                <div className="between flex-wrap">
                  <h2>{teacher ? "Журнал группы" : "Мои задания"}</h2>
                  {teacher && (
                    <button className="primary" onClick={() => open("new")}>
                      <Plus size={18} />
                      Назначить кейс
                    </button>
                  )}
                </div>
                {(list.length > 3 || query) && (
                  <input
                    type="search"
                    aria-label="Поиск заданий"
                    placeholder="Поиск по названию или группе"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                )}
                {teacher && (
                  <button className="link" onClick={() => only(!pending)}>
                    {pending
                      ? "Показать все задания"
                      : "Только на проверке · " + waiting}
                  </button>
                )}
                {filtered.map((l) => (
                  <button
                    className="psRow"
                    key={l.id}
                    onClick={() => open(l.id)}
                  >
                    <span className={"tile t" + l.topic.kind}>
                      <BookOpen size={20} />
                    </span>
                    <span className="name">
                      <b>{l.topic.title}</b>
                      <small>
                        {teacher ? l.name + " · " : ""}
                        {l.label} · до {l.due.split("-").reverse().join(".")}
                      </small>
                    </span>
                    <Badge l={l} />
                    <ArrowUpRight size={18} />
                  </button>
                ))}
                {!filtered.length && (
                  <p>
                    {!lessons.length
                      ? teacher
                        ? "Создайте группу, пригласите студентов и назначьте кейс."
                        : "После вступления в группу здесь появятся новые задания преподавателя."
                      : "По выбранным условиям работ нет."}
                  </p>
                )}
              </section>
              <aside className="intro">
                <div className="promoArt" />
                <h2>{teacher ? "Результаты группы" : "Ваш прогресс"}</h2>
                <div className="psScore">
                  {accepted}
                  <small> из {list.length}</small>
                </div>
                <p>Принято работ · На проверке {waiting}</p>
                {demo && (
                  <p>
                    {teacher
                      ? "Назначьте группе новый кейс или откройте работу для проверки."
                      : suggestion}
                  </p>
                )}
              </aside>
            </div>
          ) : current === 1 ? (
            teacher && !user ? (
              <div className="card flow">
                <h2>Динамика студентов</h2>
                <p>
                  Выберите студента, чтобы увидеть его компетенции. Баллы за
                  принятые работы показаны в порядке сдачи.
                </p>
                {[...new Set(list.map((l) => l.student))].map((k) => {
                  const rows = list.filter((l) => l.student === k);
                  return (
                    <button key={k} className="between" onClick={() => who(k)}>
                      <b>{rows[0].name}</b>
                      <span>
                        {rows
                          .filter((l) => status(l.work) === "Проверено")
                          .sort((a, b) =>
                            a.work.attempts
                              .at(-1)!
                              .at.localeCompare(b.work.attempts.at(-1)!.at),
                          )
                          .map((l) =>
                            points(
                              score(l.work.attempts.at(-1)!.review!.scores),
                            ),
                          )
                          .join(" → ") || "Нет оценок"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <Skills rows={list} open={open} />
            )
          ) : current === 2 ? (
            <section className="card flow">
              <div className="between flex-wrap">
                <h2>Портфолио</h2>
                {!!stars.length && (
                  <button className="primary" onClick={() => window.print()}>
                    <Printer size={17} />
                    Сохранить PDF
                  </button>
                )}
              </div>
              <p>
                Подборка видна только вам. Для передачи выберите «Сохранить как
                PDF» в окне печати. В документ попадут выбранные решения без
                черновиков и комментариев.
              </p>
              {!stars.length && (
                <p>Откройте принятую работу и нажмите «В портфолио».</p>
              )}
              <article className="psPrint flow">
                {!!stars.length && <h2>{stars[0].name} · Учебные проекты</h2>}
                {stars.map((l) => (
                  <div key={l.id} className="psProject">
                    <h3>{l.topic.title}</h3>
                    <small>
                      {l.topic.module} ·{" "}
                      {points(score(l.work.attempts.at(-1)!.review!.scores))} /
                      100
                    </small>
                    <p className="psText">{l.work.attempts.at(-1)!.text}</p>
                    <button className="link" onClick={() => open(l.id)}>
                      Открыть работу
                    </button>
                  </div>
                ))}
              </article>
            </section>
          ) : (
            <Studio personal={personal} />
          )}
        </>
      )}
    </div>
  );
}
