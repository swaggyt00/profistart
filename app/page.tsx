"use client";
import { useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import {
  LayoutGrid,
  ClipboardList,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  GraduationCap,
  ChevronDown,
  ChevronRight,
  Bell,
  Megaphone,
  Mail,
  ChartColumn,
  Clock3,
  FolderOpen,
  Check,
  Star,
  X,
  Sparkles,
  MonitorPlay,
  Users,
  BookOpen,
  CalendarDays,
  Bookmark,
  RotateCcw,
  Search,
  Layers3,
  Info,
} from "lucide-react";
import {
  tasks,
  skill,
  skillNames,
  statuses,
  initial,
  status,
  score,
  criteria,
  weights,
  hints,
  assess,
  send,
  type Work,
  type Data,
} from "./model";
import { Training } from "./training";

const pages = process.env.NEXT_PUBLIC_GITHUB_PAGES === "true";
const practiceURL = pages ? "./defense.html" : "/defense";
const accountURL = pages
  ? "https://profistart-campus.soliddough64.chatgpt.site/account"
  : "/account";
const student = ["Главная", "Задания", "Тренажёры", "Прогресс", "Портфолио"];
const teacher = ["Главная", "Работы", "Группа", "Прогресс", "Библиотека"];
const icons = [
  LayoutGrid,
  ClipboardList,
  MonitorPlay,
  ChartNoAxesCombined,
  BriefcaseBusiness,
];
const storageKey = "profistart:pilot1";
const today = (d: number) =>
  new Date(d)
    .toLocaleDateString("ru-RU", { day: "numeric", month: "short" })
    .replace(".", "");
const val = (x: number) =>
  x.toLocaleString("ru-RU", { maximumFractionDigits: 2 });
const deadline = (data: Data, i: number) =>
  today(data.start + tasks[i].days * 86400000);
function Tag({ w }: { w: Work }) {
  return (
    <span className={"tag s" + statuses.indexOf(status(w))}>{status(w)}</span>
  );
}
function Tile({ i }: { i: number }) {
  const j = tasks[i].kind,
    Icon = [Megaphone, Mail, ChartColumn][j];
  return (
    <span className={"tile t" + j}>
      <Icon size={23} />
    </span>
  );
}
function Gauge({ done, total }: { done: number; total: number }) {
  return (
    <div className="gauge">
      <svg viewBox="0 0 280 148" aria-hidden>
        <defs>
          <linearGradient id="arc">
            <stop stopColor="#aa90ff" />
            <stop offset="1" stopColor="#5a42fb" />
          </linearGradient>
        </defs>
        {Array.from({ length: 53 }, (_, i) => {
          const a = Math.PI * (1 - i / 52);
          return (
            <line
              key={i}
              x1={140 + 108 * Math.cos(a)}
              y1={140 - 108 * Math.sin(a)}
              x2={140 + 133 * Math.cos(a)}
              y2={140 - 133 * Math.sin(a)}
              stroke={
                i < Math.round((53 * done) / total) ? "url(#arc)" : "#e9ebf4"
              }
              strokeWidth={4.5}
              strokeLinecap="round"
              style={
                i < Math.round((53 * done) / total)
                  ? {
                      stroke:
                        "hsl(" +
                        (257 - i * 0.48) +
                        " 92% " +
                        (76 - i * 0.44) +
                        "%)",
                    }
                  : undefined
              }
            />
          );
        })}
      </svg>
      <div>
        <strong>{Math.round((100 * done) / total)}%</strong>
        <span>
          {done} из {total} заданий
        </span>
      </div>
    </div>
  );
}
function DialogBox({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="modal card" aria-describedby={undefined}>
          <div className="between">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="round" aria-label="Закрыть">
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
function Course({ i }: { i: number }) {
  const t = tasks[i];
  return (
    <>
      <h2>Условие задания</h2>
      <p>{t.brief}</p>
      {t.metrics && (
        <>
          <table>
            <tbody>
              {t.metrics.map((row, k) => (
                <tr key={k}>
                  {row.map((v, l) => (
                    <td key={l}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Покажите формулы, сравните конверсию, стоимость покупателя и прогноз
            после оплаты рекламы. Выберите канал и укажите риск. До 180 слов.
          </p>
        </>
      )}
      <details>
        <summary>Критерии оценки</summary>
        {(t.rubric || criteria).map((s, k) => (
          <p key={k}>
            <b>
              {s} · {weights[k]}%
            </b>{" "}
            {t.metrics && hints[k]}
          </p>
        ))}
        <p>
          Каждый критерий оценивается от 0 до 4 баллов. Итог — сумма баллов с
          учётом весов, разделённая на 4.
        </p>
      </details>
    </>
  );
}
type Save = (next: Data) => boolean;
function Editor({
  i,
  data,
  save,
  prof,
  library,
  back,
}: {
  i: number;
  data: Data;
  save: Save;
  prof: boolean;
  library: boolean;
  back: () => void;
}) {
  const w = data.works[i],
    t = tasks[i],
    a = w.attempts.at(-1),
    s = status(w),
    editing = !prof && !["На проверке", "Проверено"].includes(s);
  const [confirm, setConfirm] = useState(false),
    [scores, setScores] = useState([-1, -1, -1, -1]),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [changed, setChanged] = useState(false);
  const put = (work: Work) =>
    save({ ...data, works: data.works.map((x, j) => (j === i ? work : x)) });
  function review(accept: boolean) {
    if (scores.includes(-1))
      return setError("Поставьте балл по каждому критерию.");
    if (!accept && !note.trim())
      return setError("Напишите, что именно нужно исправить.");
    put(assess(w, scores, note, accept));
    setError("");
  }
  return (
    <>
      <button className="back" onClick={back}>
        Назад
      </button>
      <div className="titleLine">
        <h1>{t.title}</h1>
        {!library && <Tag w={w} />}
      </div>
      <div className="columns editor">
        <section className="card flow">
          <Course i={i} />
          {prof ? (
            <details open={library}>
              <summary>Ключ преподавателя</summary>
              <p>{t.reference}</p>
            </details>
          ) : (
            editing && (
              <details className="hint">
                <summary>
                  <Sparkles size={18} /> Подсказка · демо
                </summary>
                <p>{t.help}</p>
              </details>
            )
          )}
        </section>
        {library ? (
          <section className="card flow">
            <h2>Назначение</h2>
            <p>Группа КМ-21 · Анна Крылова</p>
            <p>Срок сдачи — {deadline(data, i)}</p>
            <Tag w={w} />
          </section>
        ) : (
          <section className="card flow">
            <h2>
              {prof
                ? "Анна Крылова · КМ-21"
                : editing
                  ? "Мой ответ"
                  : "Моя работа"}
            </h2>
            {a?.review && (
              <div className="feedback">
                <b>
                  {a.review.accepted
                    ? val(score(a.review.scores)) + " из 100"
                    : "На доработку"}{" "}
                  · попытка {w.attempts.length}
                </b>
                <p>{a.review.comment}</p>
                <details>
                  <summary>Баллы по критериям</summary>
                  {a.review.scores.map((n, k) => (
                    <p key={k}>
                      {(t.rubric || criteria)[k]} — {n} из 4
                    </p>
                  ))}
                </details>
              </div>
            )}
            {editing ? (
              <>
                <label>
                  Попытка {w.attempts.length + 1}
                  <textarea
                    aria-label="Мой ответ"
                    placeholder="Напишите решение…"
                    value={w.draft}
                    maxLength={5000}
                    onChange={(e) => {
                      setChanged(put({ ...w, draft: e.target.value }));
                      setError("");
                    }}
                  />
                </label>
                <div className="between muted">
                  <span>
                    {changed
                      ? "Сохранено в браузере"
                      : "Автосохранение в браузере"}
                  </span>
                  <span>{w.draft.length} / 5000</span>
                </div>
                <button
                  className="primary"
                  disabled={!w.draft.trim()}
                  onClick={() => {
                    if (t.metrics && w.draft.trim().split(/\s+/).length > 180)
                      setError("Сократите текст до 180 слов.");
                    else if (a && a.text === w.draft.trim())
                      setError("Исправьте ответ перед повторной сдачей.");
                    else setConfirm(true);
                  }}
                >
                  Отправить на проверку
                </button>
              </>
            ) : a ? (
              <>
                <div className="muted">
                  Попытка {w.attempts.length} ·{" "}
                  {new Date(a.at).toLocaleString("ru-RU", {
                    day: "numeric",
                    month: "long",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
                <p className="answer">{a.text}</p>
              </>
            ) : (
              <p>Студент ещё не отправил ответ. Черновик видит только автор.</p>
            )}
            {w.attempts.slice(0, editing ? undefined : -1).map((item, k) => (
              <details key={k}>
                <summary>Попытка {k + 1}</summary>
                <p className="answer">{item.text}</p>
                <p>{item.review?.comment}</p>
              </details>
            ))}
            {!prof && s === "На проверке" && (
              <div className="hint">
                Ответ передан на проверку в деморежиме. Переключитесь на
                преподавателя через меню профиля.
              </div>
            )}
            {prof && s === "На проверке" && (
              <>
                <h2>Проверка работы</h2>
                {(t.rubric || criteria).map((label, k) => (
                  <div className="scale" key={k}>
                    <b>
                      {label} · {weights[k]}%
                    </b>
                    <div>
                      {[0, 1, 2, 3, 4].map((n) => (
                        <button
                          key={n}
                          aria-label={label + " " + n}
                          aria-pressed={scores[k] === n}
                          onClick={() =>
                            setScores(scores.map((v, j) => (j === k ? n : v)))
                          }
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <b>
                  Итог —{" "}
                  {scores.includes(-1)
                    ? "заполните критерии"
                    : val(score(scores)) + " / 100"}
                </b>
                <textarea
                  aria-label="Комментарий"
                  placeholder="Комментарий к работе"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={1500}
                  rows={3}
                />
                <div className="flex flex-wrap gap-2">
                  <button className="soft" onClick={() => review(false)}>
                    На доработку
                  </button>
                  <button className="primary" onClick={() => review(true)}>
                    Принять
                  </button>
                </div>
              </>
            )}
            {!prof && s === "Проверено" && (
              <button
                className="soft"
                onClick={() => put({ ...w, star: !w.star })}
              >
                <Bookmark size={18} fill={w.star ? "currentColor" : "none"} />
                {w.star ? "Убрать из портфолио" : "Добавить в портфолио"}
              </button>
            )}
            {error && <p role="alert">{error}</p>}
          </section>
        )}
      </div>
      {confirm && (
        <DialogBox close={() => setConfirm(false)} title="Отправить работу?">
          <p>
            Попытка {w.attempts.length + 1}. После отправки текст нельзя
            изменить до возврата на доработку.
          </p>
          <div className="answer">{w.draft}</div>
          <button
            className="primary"
            onClick={() => {
              put(send(w, new Date().toISOString()));
              setConfirm(false);
              window.scrollTo(0, 0);
            }}
          >
            Подтвердить отправку
          </button>
        </DialogBox>
      )}
    </>
  );
}
function firstPage() {
  return { page: 0, work: -1, prof: false };
}
export default function App() {
  const [data, setData] = useState<Data | null>(null),
    [notice, setNotice] = useState(""),
    [where, setWhere] = useState(firstPage),
    [modal, pop] = useState(""),
    [filter, setFilter] = useState("Все"),
    [q, search] = useState(""),
    [expanded, expand] = useState(-1);
  useEffect(() => {
    function sync() {
      try {
        const raw = localStorage.getItem(storageKey);
        const parsed: Data = raw ? JSON.parse(raw) : initial(Date.now());
        if (
          parsed.works.length !== tasks.length ||
          !parsed.works.every(
            (w) => Array.isArray(w.attempts) && typeof w.draft === "string",
          ) ||
          !Array.isArray(parsed.trainer)
        )
          throw Error();
        setData(parsed);
        if (!raw) localStorage.setItem(storageKey, JSON.stringify(parsed));
      } catch {
        setData(initial(Date.now()));
        setNotice("Не удалось загрузить данные. Используется учебный пример.");
      }
    }
    function restore(e: PopStateEvent) {
      setWhere(e.state?.ps ?? fromHash());
      pop("");
    }
    function fromHash() {
      const route = window.location.hash.match(
        /^#(teacher|student)-([0-5])-(\d+)$/,
      );
      if (!route || Number(route[3]) > tasks.length) return firstPage();
      return {
        page: Number(route[2]),
        prof: route[1] === "teacher",
        work: Number(route[3]) - 1,
      };
    }
    function initialize() {
      sync();
      setWhere(fromHash());
    }
    initialize();
    window.addEventListener("popstate", restore);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("popstate", restore);
    };
  }, []);
  if (!data)
    return (
      <div className="loading" role="status">
        Загружаем кабинет…
      </div>
    );
  const d = data;
  function save(next: Data) {
    setData(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setNotice("");
      return true;
    } catch {
      setNotice(
        "Хранилище недоступно. Данные останутся только до обновления страницы.",
      );
      return false;
    }
  }
  const { prof, page, work } = where;
  function go(p: number, w = -1, role = prof) {
    const next = { page: p, work: w, prof: role };
    window.history.pushState(
      { ...history.state, ps: next },
      "",
      "#" + (role ? "teacher" : "student") + "-" + p + "-" + (w + 1),
    );
    setWhere(next);
    pop("");
    setFilter("Все");
    search("");
    expand(-1);
    window.scrollTo(0, 0);
  }
  const open = (i: number) => go(page, i);
  const nav = prof ? teacher : student;
  const ids = tasks.map((_, i) => i),
    done = ids.filter((i) => status(d.works[i]) === "Проверено"),
    pending = ids.filter((i) => status(d.works[i]) === "На проверке");
  const waiting = ids.filter((i) => status(d.works[i]) === "На доработке");
  const focus = prof
    ? (pending[0] ?? 0)
    : (waiting[0] ??
      ids.find((i) => ["Назначено", "Черновик"].includes(status(d.works[i]))) ??
      0);
  const avg =
    done.reduce(
      (sum, id) => sum + score(d.works[id].attempts.at(-1)!.review!.scores),
      0,
    ) / (done.length || 1);
  const notifs = prof ? pending : [...waiting, ...done];
  const marker =
    String(prof) + notifs.map((i) => d.works[i].attempts.at(-1)?.at).join();
  const navBar = (
    <>
      {nav.map((label, j) => {
        const I =
          prof && j === 2 ? Users : prof && j === 4 ? BookOpen : icons[j];
        return (
          <button
            key={j}
            className={j === page ? "active" : ""}
            onClick={() => go(j)}
            aria-current={page === j ? "page" : undefined}
          >
            <I />
            {label}
          </button>
        );
      })}
    </>
  );
  const roleSwitch = (
    <button
      className="switch"
      aria-label={prof ? "Демо Преподаватель" : "Демо Студент"}
      onClick={() => pop("Режим просмотра")}
    >
      <GraduationCap size={19} />
      <span>Демо</span>
      <em /> {prof ? "Преподаватель" : "Студент"}
      <ChevronDown size={16} />
    </button>
  );
  const summary = (
    <section className="card summary">
      <div className="between">
        <h2>{prof ? "Прогресс группы" : "Мой прогресс"}</h2>
        <button
          className="circle"
          aria-label="Подробнее о прогрессе"
          onClick={() => go(3)}
        >
          <ChevronRight size={19} />
        </button>
      </div>
      <Gauge done={done.length} total={tasks.length} />
      <div className="average between">
        <span>
          <Star size={18} fill="#ffc65b" stroke="#f6ad2e" />
          Средний балл
        </span>
        <b>
          {val(avg)} <small>/ 100</small>
        </b>
      </div>
    </section>
  );
  const skills = (
    <section className="card skills">
      <div className="between">
        <h2>Компетенции</h2>
        {page !== 3 && (
          <button
            className="circle"
            aria-label="Открыть компетенции"
            onClick={() => go(3)}
          >
            <ChevronRight size={19} />
          </button>
        )}
      </div>
      {skillNames.map((name, j) => {
        const { n, rows, level } = skill(d.works, j);
        return (
          <div key={j}>
            <button
              className={"skill bar" + j}
              aria-expanded={j === expanded}
              onClick={() => expand(expanded === j ? -1 : j)}
            >
              <span className="between">
                {name}
                <b>{Math.round(n)}%</b>
              </span>
              <i>
                <span style={{ width: n + "%" }} />
              </i>
            </button>
            {expanded === j && (
              <div className="skillDetail">
                <b>{level} уровень</b>
                {rows.map((r) => (
                  <button
                    className="between"
                    key={r.i}
                    onClick={() => open(r.i)}
                  >
                    {tasks[r.i].title}
                    <b>{val(r.n)}</b>
                  </button>
                ))}
                <p>
                  Среднее по последним трём принятым работам. Базовый уровень —
                  от 60 при двух работах, продвинутый — от 85 при трёх.
                </p>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
  function list(indexes: number[], brief = false, library = false) {
    return (
      <div className="rows">
        {indexes.map((i) => {
          const t = tasks[i],
            w = d.works[i];
          return (
            <button key={i} className="row" onClick={() => open(i)}>
              <Tile i={i} />
              <span className="name">
                <b>{t.title}</b>
                <small>{t.module}</small>
              </span>
              {!library && (
                <>
                  <span className="deadline">
                    <CalendarDays size={16} />
                    до {deadline(d, i)}
                  </span>
                  <Tag w={w} />
                </>
              )}
              <ChevronRight className="end" size={18} />
            </button>
          );
        })}
        {!indexes.length && (
          <p className="empty">
            {brief ? "Нет активных заданий" : "Здесь пока нет работ"}
          </p>
        )}
      </div>
    );
  }
  const relevant = prof
    ? [...pending, ...ids.filter((i) => !pending.includes(i))]
    : ids;
  const allPage = prof && page === 4;
  const hero = (
    <section
      className={
        "hero " + (focus && tasks[focus].kind !== 0 ? "plainHero" : "")
      }
    >
      <div className="metadata">
        <span>
          <Layers3 size={16} />
          {tasks[focus].module}
        </span>
        <span>
          <Clock3 size={16} />
          {focus === 0 ? "25" : "15"} мин
        </span>
      </div>
      {focus !== 0 && (
        <div className="bigArt" aria-hidden>
          {tasks[focus].kind === 1 ? <Mail /> : <ChartColumn />}
        </div>
      )}
      <h2>{tasks[focus].title}</h2>
      <div className="heroActions">
        <button className="primary" onClick={() => open(focus)}>
          {prof
            ? pending.length
              ? "Проверить работу"
              : "Открыть работу"
            : waiting.length
              ? "Доработать кейс"
              : done.includes(focus)
                ? "Посмотреть разбор"
                : "Открыть задание"}
        </button>
      </div>
    </section>
  );
  return (
    <>
      <header>
        <div className="wrap">
          <button className="brand" onClick={() => go(0)}>
            <span className="brandMark" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            ProfiStart
          </button>
          <nav>{navBar}</nav>
          <div className="user">
            <a className="loginLink" href={pages ? practiceURL : accountURL}>
              {pages ? "Практикум" : "Кабинет"}
            </a>
            <button
              className="bell"
              aria-label="Уведомления"
              onClick={() => {
                pop("Уведомления");
                save({ ...d, seen: marker });
              }}
            >
              <Bell />
              {!!notifs.length && d.seen !== marker && <i />}
            </button>
            <button
              className="profile"
              aria-label="Профиль"
              onClick={() => pop("Профиль")}
            >
              <span>{prof ? "ИВ" : "АК"}</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {notice && <p role="alert">{notice}</p>}
        {work >= 0 ? (
          <Editor
            i={work}
            key={work + ":" + prof}
            data={d}
            prof={prof}
            save={save}
            library={allPage}
            back={() => go(page)}
          />
        ) : (
          <>
            <div className="titleLine">
              <h1>
                {page === 0
                  ? prof
                    ? "Здравствуйте, Ирина!"
                    : "Привет, Анна!"
                  : page === 5
                    ? "О платформе"
                    : nav[page]}
                {page === 0 && (
                  <svg className="rays" viewBox="0 0 36 36" aria-hidden>
                    <path
                      d="M5 15 9 3M14 20 26 9M19 29 32 26"
                      stroke="currentColor"
                      strokeWidth="4.3"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </h1>
              {roleSwitch}
            </div>
            {page === 5 && (
              <div className="about flow">
                <section className="hero">
                  <h2>Практика для будущих экономистов</h2>
                  <button className="primary" onClick={() => go(0, -1, false)}>
                    Начать практику
                  </button>
                </section>
                <div className="columns">
                  <section className="card flow">
                    <h2>Потренируйтесь на рабочих задачах</h2>
                    <p>
                      ProfiStart помогает студентам колледжей сравнивать
                      рекламные каналы, разбирать финансовые отчёты и отвечать
                      клиентам. Выберите задание, покажите ход решения и
                      отправьте ответ на проверку.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button className="soft" onClick={() => go(1, -1, false)}>
                        Открыть задания
                      </button>
                      <button className="soft" onClick={() => go(2, -1, false)}>
                        Диалог с клиентом
                      </button>
                    </div>
                  </section>
                  <section className="card flow">
                    <h2>Преподавателям</h2>
                    <p>
                      Сравнивайте попытки, оценивайте решение по критериям и
                      показывайте студенту, что исправить.
                    </p>
                    <button className="soft" onClick={() => go(0, -1, true)}>
                      Перейти к проверке
                    </button>
                  </section>
                </div>
                <p className="muted">
                  В учебной версии используются вымышленные профили. Данные
                  хранятся в этом браузере. Не вводите личные сведения.
                </p>
              </div>
            )}
            {page === 0 && (
              <div className="columns home">
                {hero}
                {summary}
                <section className="card assignments">
                  <div className="between">
                    <h2>{prof ? "Работы группы" : "Мои задания"}</h2>
                    <button className="link" onClick={() => go(1)}>
                      {prof ? "Все работы" : "Все задания"}
                      <ChevronRight size={16} />
                    </button>
                  </div>
                  {list(relevant.slice(0, 3), true)}
                </section>
                {skills}
              </div>
            )}
            {(page === 1 || allPage) && (
              <section className="card list">
                <div className="tools">
                  <label className="search">
                    <Search size={19} />
                    <input
                      aria-label="Поиск"
                      placeholder="Найти задание"
                      value={q}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  {!allPage && (
                    <label className="select">
                      <select
                        aria-label="Статус"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                      >
                        {["Все", ...statuses].map((s) => (
                          <option key={s} value={s}>
                            {s === "Все" ? "Все статусы" : s}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={16} />
                    </label>
                  )}
                </div>
                {list(
                  relevant.filter(
                    (i) =>
                      (filter === "Все" || filter === status(d.works[i])) &&
                      (tasks[i].title + " " + tasks[i].module)
                        .toLowerCase()
                        .includes(q.trim().toLowerCase()),
                  ),
                  false,
                  allPage,
                )}
              </section>
            )}
            {page === 2 &&
              (prof ? (
                <section className="card flow">
                  <h2>КМ-21 · Коммерция</h2>
                  <p>Учебная группа · 1 студент</p>
                  <h3>Анна Крылова</h3>
                  <div className="muted">
                    Проверено {done.length} из {tasks.length} · на проверке{" "}
                    {pending.length}
                  </div>
                  {list(relevant)}
                </section>
              ) : (
                <div className="flow">
                  <a className="link" href={practiceURL + "#studio"}>
                    Открыть все тренажёры и резюме ↗
                  </a>
                  <Training data={d} save={save} />
                </div>
              ))}
            {page === 3 && (
              <div className="columns progress">
                <div className="grid gap-5">
                  {skills}
                  <section className="card flow">
                    <h2>Проверенные работы</h2>
                    {list(done)}
                  </section>
                </div>
                {summary}
              </div>
            )}
            {page === 4 && !prof && (
              <section className="card flow">
                <h2>Анна Крылова · Коммерция</h2>
                <p>
                  Личная подборка. Видна только в этом браузере. Чтобы добавить
                  проект, откройте проверенную работу.
                </p>
                {list(done.filter((i) => d.works[i].star))}
                <button className="soft" onClick={() => go(3)}>
                  <FolderOpen size={18} />
                  Выбрать работы
                </button>
              </section>
            )}
          </>
        )}
        <footer>
          <a className="link" href={practiceURL}>
            Практикум с проверкой ↗
          </a>
          <button onClick={() => go(5)}>
            <Info size={16} /> О ProfiStart
          </button>
          <span>Учебная версия · Данные в этом браузере</span>
        </footer>
      </main>
      <nav className="mobile">{navBar}</nav>
      {modal && (
        <DialogBox close={() => pop("")} title={modal}>
          {modal === "Режим просмотра" && (
            <>
              <p>
                Деморежим с учебными данными. Обе роли работают в этом браузере.
              </p>
              <a className="menuItem" href={practiceURL}>
                <BookOpen />
                Практикум с проверкой ↗
              </a>
              {["Студент", "Преподаватель"].map((role, k) => (
                <button
                  className="menuItem"
                  key={k}
                  onClick={() => go(0, -1, !!k)}
                >
                  {k ? <BookOpen /> : <GraduationCap />}
                  {role}
                  {prof === !!k && <Check />}
                </button>
              ))}
            </>
          )}
          {modal === "Профиль" && (
            <>
              <a className="link" href={practiceURL}>
                Практикум с проверкой ↗
              </a>
              <h3>{prof ? "Ирина Волкова" : "Анна Крылова"}</h3>
              <a className="primary" href={accountURL}>
                {pages ? "Кабинет на основном сайте ↗" : "Личный кабинет"}
              </a>
              <p>Коммерция · КМ-21</p>
              {roleSwitch}
              <button className="menuItem" onClick={() => go(5)}>
                <Info />О платформе
              </button>
              <button
                className="menuItem"
                onClick={() => pop("Сбросить демо?")}
              >
                <RotateCcw />
                Сбросить демо
              </button>
            </>
          )}
          {modal === "Уведомления" &&
            (notifs.length ? (
              list(notifs)
            ) : (
              <p>Новых работ на проверку нет.</p>
            ))}
          {modal === "Сбросить демо?" && (
            <>
              <p>
                Ваши локальные ответы, проверки и подборка будут заменены
                учебными примерами. Отменить это действие нельзя.
              </p>
              <button
                className="primary"
                onClick={() => {
                  save(initial(Date.now()));
                  go(0);
                }}
              >
                Сбросить данные
              </button>
            </>
          )}
        </DialogBox>
      )}
    </>
  );
}
