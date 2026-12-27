"use client";
import { useEffect, useState } from "react";
import {
  BookOpen,
  UserRound,
  RefreshCw,
  ShieldCheck,
  Copy,
  Users,
  Check,
  ChartColumn,
  Megaphone,
  Mail,
  PenLine,
  GraduationCap,
} from "lucide-react";
import {
  directions,
  roleName,
  type Campus,
  type Draft,
  type Profile,
  type RequestItem,
  type Room,
} from "../campus";
import { Classroom } from "../classroom";
import { tasks } from "../model";
type Action = (
  op: Record<string, unknown>,
  message: string,
) => Promise<boolean>;
function ProfileForm({
  me,
  admin,
  act,
}: {
  me: Profile | null;
  admin: boolean;
  act: Action;
}) {
  const [name, setName] = useState(me?.name || ""),
    [dir, choose] = useState<string>(me?.direction || "");
  return (
    <form
      className="card flow"
      onSubmit={async (e) => {
        e.preventDefault();
        await act(
          me
            ? { action: "edit", name, direction: dir, version: me.version }
            : { action: "register", name, direction: dir },
          me ? "Профиль обновлён" : "Профиль создан",
        );
      }}
    >
      <h2>{me ? "Мои данные" : "Создайте профиль"}</h2>
      <label>
        Как к вам обращаться?
        <input
          required
          minLength={2}
          maxLength={64}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Имя или псевдоним"
          autoComplete="nickname"
        />
      </label>
      <label>
        Направление обучения
        <select required value={dir} onChange={(e) => choose(e.target.value)}>
          <option value="" disabled>
            Выберите направление
          </option>
          {directions.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <div className="muted">
        {admin
          ? "Вы вошли как владелец сайта. Вам доступно управление заявками преподавателей."
          : !me
            ? "Сначала вы получите профиль студента. Доступ преподавателя можно запросить в настройках профиля."
            : "Имя видно преподавателю вашей группы и администратору при подаче заявки."}
      </div>
      <button className="primary" disabled={!name.trim() || !dir}>
        {me ? "Сохранить изменения" : "Создать профиль"}
      </button>
    </form>
  );
}
function AccessBox({ me, act }: { me: Profile; act: Action }) {
  return (
    <section className="card flow">
      <div className="tile t2">
        <ShieldCheck />
      </div>
      <h2>{roleName[me.role]}</h2>
      {me.role === "student" ? (
        me.access === "pending" ? (
          <>
            <p>
              Заявка на доступ преподавателя отправлена. Администратор проверит
              её. После решения обновите кабинет.
            </p>
            <div className="hint">Номер заявки · {me.id.slice(0, 8)}</div>
          </>
        ) : (
          <>
            <p>
              {me.access === "declined"
                ? "Заявка отклонена. "
                : me.access === "revoked"
                  ? "Доступ преподавателя отозван. "
                  : ""}
              Если вы ведёте занятия, запросите доступ. Администратор увидит
              имя, направление и номер заявки. Передайте ему номер для
              подтверждения личности.
            </p>
            <button
              className="soft"
              onClick={() => act({ action: "request" }, "Заявка отправлена")}
            >
              Запросить роль преподавателя
            </button>
          </>
        )
      ) : (
        <p>
          Вы можете создавать учебные группы, обновлять приглашения и
          просматривать списки участников своих групп.
        </p>
      )}
    </section>
  );
}
function Invitations({ data, act }: { data: Campus; act: Action }) {
  const teaching = data.me?.role !== "student";
  const [text, set] = useState("");
  return (
    <div className="columns editor">
      <form
        className="card flow"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await act(
              teaching
                ? { action: "create", label: text }
                : { action: "join", code: text },
              teaching ? "Группа создана" : "Вы вступили в группу",
            )
          )
            set("");
        }}
      >
        <div className="tile t0">
          <Users />
        </div>
        <h2>{teaching ? "Новая группа" : "Вступить в группу"}</h2>
        <label>
          {teaching ? "Название группы" : "Код приглашения"}
          <input
            value={text}
            onChange={(e) => set(e.target.value)}
            maxLength={teaching ? 64 : 16}
            minLength={teaching ? 2 : 16}
            required
            placeholder={teaching ? "Например, КМ-21" : "16 символов"}
          />
        </label>
        <p className="muted">
          {teaching
            ? "Передайте код только студентам этой группы. Он действует семь дней и может быть отозван раньше."
            : "Код выдаёт преподаватель. После вступления он увидит ваше имя в списке группы. Личные черновики останутся закрыты."}
        </p>
        <button className="primary">
          {teaching ? "Создать группу" : "Присоединиться"}
        </button>
      </form>
      <section className="card flow">
        <h2>Мои группы · {data.rooms.length}</h2>
        {!data.rooms.length && (
          <p>
            Здесь появятся ваши группы. Пока можно перейти к самостоятельной
            практике.
          </p>
        )}
        {data.rooms.map((r) => (
          <Group key={r.id} room={r} act={act} />
        ))}
      </section>
    </div>
  );
}
function Group({ room: r, act }: { room: Room; act: Action }) {
  const [copied, set] = useState(""),
    [now] = useState(() => Date.now());
  const valid = r.code && r.expires && r.expires > now;
  return (
    <article className="groupBlock">
      <h3>{r.label}</h3>
      {r.students ? (
        <>
          <details>
            <summary>Студенты · {r.students.length}</summary>
            {r.students.map((s) => (
              <p key={s.id}>{s.name}</p>
            ))}
          </details>
          {valid ? (
            <>
              <div className="muted">
                Приглашение до {new Date(r.expires!).toLocaleString("ru-RU")}
              </div>
              <div className="between">
                <code>{r.code}</code>
                <button
                  className="circle"
                  aria-label="Скопировать код"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(r.code!);
                      set(r.code!);
                    } catch {
                      set("error");
                    }
                  }}
                >
                  {copied === r.code ? <Check /> : <Copy size={17} />}
                </button>
              </div>
              {copied === "error" && (
                <small>Выделите код и скопируйте вручную.</small>
              )}
            </>
          ) : (
            <p>Активных приглашений нет.</p>
          )}
          <button
            className="soft"
            onClick={() =>
              act(
                { action: "invite", id: r.id, enabled: !valid },
                valid ? "Код отозван" : "Создан новый код",
              )
            }
          >
            {valid ? "Отозвать код" : "Создать приглашение"}
          </button>
        </>
      ) : (
        <p>Преподаватель · {r.teacher}</p>
      )}
    </article>
  );
}
function Queue({ requests, act }: { requests: RequestItem[]; act: Action }) {
  const [decision, select] = useState<{
    target: RequestItem;
    state: string;
  } | null>(null);
  return (
    <section className="card flow">
      <h2>Доступ преподавателей</h2>
      <p>
        Перед одобрением сверьте номер заявки с преподавателем лично. Имя в
        профиле пользователь выбирает сам.
      </p>
      {!requests.length && (
        <div className="hint">Новых заявок и выданных доступов пока нет.</div>
      )}
      {requests.map((r) => (
        <div key={r.seq} className="reviewRow">
          <div>
            <h3>
              {r.name} · {r.id.slice(0, 8)}
            </h3>
            <span className="muted">
              {r.direction} ·{" "}
              {r.state === "approved" ? "Преподаватель" : "Заявка на проверке"}
            </span>
          </div>
          {decision?.target.seq === r.seq ? (
            <div className="flow">
              <p>
                {decision.state === "approved"
                  ? "Выдать доступ преподавателя?"
                  : decision.state === "declined"
                    ? "Отклонить заявку?"
                    : "Отозвать доступ к преподавательским функциям?"}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="primary"
                  onClick={async () => {
                    if (
                      await act(
                        {
                          action: "decide",
                          state: decision.state,
                          id: r.id,
                          seq: r.seq,
                        },
                        "Решение сохранено",
                      )
                    )
                      select(null);
                  }}
                >
                  Подтвердить
                </button>
                <button className="soft" onClick={() => select(null)}>
                  Отмена
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {r.state === "approved" ? (
                <button
                  className="soft"
                  onClick={() => select({ target: r, state: "revoked" })}
                >
                  Отозвать роль
                </button>
              ) : (
                <>
                  <button
                    className="primary"
                    onClick={() => select({ target: r, state: "approved" })}
                  >
                    Одобрить
                  </button>
                  <button
                    className="soft"
                    onClick={() => select({ target: r, state: "declined" })}
                  >
                    Отклонить
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
function Exercise({
  i,
  draft,
  act,
  close,
}: {
  i: number;
  draft?: Draft;
  act: Action;
  close: () => void;
}) {
  const [value, set] = useState(draft?.answer || "");
  const t = tasks[i],
    dirty = value !== (draft?.answer || "");
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <div className="columns editor">
      <section className="card flow">
        <h2>{t.title}</h2>
        <p>{t.brief}</p>
        {t.metrics && (
          <>
            <table>
              <tbody>
                {t.metrics.map((row, k) => (
                  <tr key={k}>
                    {row.map((v) => (
                      <td key={v}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              Сравните конверсию, стоимость привлечения и вклад каналов после
              оплаты рекламы. Укажите риск и обоснуйте решение.
            </p>
          </>
        )}
        <details>
          <summary>Подсказка</summary>
          <p>{t.help}</p>
        </details>
      </section>
      <section className="card flow">
        <h2>Личный черновик</h2>
        <textarea
          aria-label="Моё решение"
          rows={8}
          maxLength={5000}
          value={value}
          onChange={(e) => set(e.target.value)}
          placeholder="Запишите решение…"
        />
        <span className="muted">
          {dirty
            ? "Изменения не сохранены"
            : draft
              ? "Сохранено · " + new Date(draft.updated).toLocaleString("ru-RU")
              : "Видно только вам"}{" "}
          · {value.length}/5000
        </span>
        <div className="flex gap-2 flex-wrap">
          <button
            disabled={!dirty || !value.trim()}
            className="primary"
            onClick={() =>
              act(
                {
                  action: "draft",
                  task: i,
                  answer: value,
                  version: draft?.version ?? 0,
                },
                "Ответ сохранён в личном кабинете",
              )
            }
          >
            Сохранить
          </button>
          <button
            className="soft"
            onClick={() => {
              if (!dirty || window.confirm("Выйти без сохранения изменений?"))
                close();
            }}
          >
            К практике
          </button>
        </div>
        <div className="muted">
          Самостоятельная практика. Ответ не отправляется преподавателю и не
          влияет на оценку.
        </div>
      </section>
    </div>
  );
}
export function Dashboard() {
  const [data, setData] = useState<Campus | null>(null),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [note, show] = useState(""),
    [tab, choose] = useState(3),
    [work, open] = useState(-1);
  async function run(body?: Record<string, unknown>, notice = "") {
    setBusy(true);
    fail("");
    show("");
    try {
      const r = await fetch("/api/campus", {
        method: body ? "POST" : "GET",
        headers: { "x-profistart": "1", "Content-Type": "application/json" },
        cache: "no-store",
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15000),
      });
      const result = (await r.json()) as Campus | { error: string };
      if (!r.ok || "error" in result) {
        if (r.status === 401) setData(null);
        fail("error" in result ? result.error : "Не удалось выполнить запрос.");
        return false;
      }
      setData(result);
      show(notice);
      return true;
    } catch {
      fail(
        "Нет подтверждения от сервера. Проверьте подключение и повторите запрос.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    const cancel = new AbortController();
    fetch("/api/campus", {
      cache: "no-store",
      signal: AbortSignal.any([cancel.signal, AbortSignal.timeout(15000)]),
    })
      .then(async (r) => {
        const result = (await r.json()) as Campus | { error: string };
        if (cancel.signal.aborted) return;
        if ("error" in result) fail(result.error);
        else if (r.ok) setData(result);
        else fail("Не удалось загрузить кабинет.");
      })
      .catch(() => {
        if (!cancel.signal.aborted)
          fail("Не удалось загрузить кабинет. Проверьте подключение.");
      });
    const refresh = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", refresh);
    return () => {
      cancel.abort();
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  const me = data?.me;
  const nav = [
    "Практика",
    "Группы",
    "Профиль",
    "Обучение",
    ...(data?.admin ? ["Заявки"] : []),
  ];
  return (
    <>
      <div className="titleLine">
        <h1>{me ? "Здравствуйте, " + me.name + "!" : "Личный кабинет"}</h1>
        {me && (
          <div className="role">
            <GraduationCap size={19} />
            {roleName[me.role]}
          </div>
        )}
      </div>
      {error && (
        <div role="alert" className="between">
          {error}
          <button onClick={() => location.reload()} className="link">
            Обновить
          </button>
        </div>
      )}
      {note && (
        <div className="success" role="status">
          <Check size={18} />
          {note}
        </div>
      )}
      {!data && !error && <p role="status">Загружаем ваш профиль…</p>}
      {data && (
        <fieldset disabled={busy} className="accountFields">
          {!me ? (
            <div className="columns editor entrance">
              <ProfileForm me={null} admin={data.admin} act={run} />
              <div className="intro">
                <div className="promoArt" />
                <h2>Ваше рабочее пространство</h2>
                <p>
                  Здесь появятся ваши группы и личные черновики. Данные из демо
                  остаются в браузере и не попадают в профиль.
                </p>
              </div>
            </div>
          ) : (
            <>
              {work < 0 && (
                <div className="subnav">
                  {nav.map((v, k) => {
                    const Icon = [
                      BookOpen,
                      Users,
                      UserRound,
                      GraduationCap,
                      ShieldCheck,
                    ][k];
                    return (
                      <button
                        key={k}
                        aria-pressed={tab === k}
                        onClick={() => {
                          choose(k);
                          show("");
                          fail("");
                        }}
                      >
                        <Icon size={18} />
                        {v}
                      </button>
                    );
                  })}
                  <button
                    aria-label="Обновить кабинет"
                    onClick={() => run(undefined, "Данные обновлены")}
                  >
                    <RefreshCw size={17} />
                  </button>
                </div>
              )}
              {work >= 0 ? (
                <Exercise
                  i={work}
                  act={run}
                  draft={data.drafts.find((x) => x.task === work)}
                  close={() => {
                    open(-1);
                    show("");
                  }}
                />
              ) : tab === 0 ? (
                <div className="columns portalHome">
                  <section className="card flow">
                    <h2>Практические задания</h2>
                    <div className="rows">
                      {tasks.map((t, i) => {
                        const Icon = [Megaphone, Mail, ChartColumn][t.kind],
                          saved = data.drafts.find((x) => x.task === i);
                        return (
                          <button
                            key={i}
                            className="exerciseLink"
                            onClick={() => {
                              open(i);
                              show("");
                              window.scrollTo(0, 0);
                            }}
                          >
                            <span className={"tile t" + t.kind}>
                              <Icon size={23} />
                            </span>
                            <span className="name">
                              <b>{t.title}</b>
                              <small>
                                {t.module}
                                {saved ? " · Есть черновик" : ""}
                              </small>
                            </span>
                            <PenLine size={17} />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                  <aside className="intro">
                    <div className="promoArt" />
                    <h2>{me.direction}</h2>
                    <p>Сохранено черновиков · {data.drafts.length}</p>
                    <p>Мои группы · {data.rooms.length}</p>
                    <button className="primary" onClick={() => choose(1)}>
                      {me.role === "student"
                        ? "Вступить в группу"
                        : "Мои группы"}
                    </button>
                  </aside>
                </div>
              ) : tab === 1 ? (
                <Invitations data={data} act={run} />
              ) : tab === 2 ? (
                <div className="columns editor">
                  <ProfileForm
                    key={me.version}
                    me={me}
                    admin={data.admin}
                    act={run}
                  />
                  <AccessBox me={me} act={run} />
                </div>
              ) : tab === 3 ? (
                <Classroom
                  personal={me.id}
                  lessons={data.lessons}
                  rooms={data.rooms}
                  teacher={me.role !== "student"}
                  act={run}
                />
              ) : (
                data.admin && <Queue requests={data.requests} act={run} />
              )}
            </>
          )}
        </fieldset>
      )}
      {busy && data && (
        <div role="status" className="saving">
          Связь с сервером…
        </div>
      )}
    </>
  );
}
