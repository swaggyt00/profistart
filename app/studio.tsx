"use client";
import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { Training } from "./training";
const jobs = [
  [
    "Маркетолог",
    "У магазина выросло число переходов, но продажи упали. С чего начнёте?",
    "Разделю посещения по каналам и сравню долю покупок. Проверю, не закончился ли товар и нет ли ошибок в корзине.",
  ],
  [
    "Помощник бухгалтера",
    "В накладной и счёте расходятся суммы. Завтра оплата. Ваши действия?",
    "Сверю количество, цену и реквизиты с договором. Сообщу бухгалтеру, запрошу уточнение и повторно сверю документы до передачи на оплату.",
  ],
  [
    "Экономист",
    "Себестоимость выросла на 12%. Какие данные запросите у цеха?",
    "Попрошу выпуск, нормы расхода и закупочные цены за два периода. Разделю влияние объёма, цены и перерасхода на единицу.",
  ],
  [
    "Менеджер по продажам",
    "Клиент требует скидку 15%, вам разрешено 5%. Как продолжите разговор?",
    "Уточню, что клиенту важнее всего. Предложу согласованные условия и запрошу у руководителя варианты для крупного заказа.",
  ],
  [
    "Банковский консультант",
    "Клиент не понимает комиссию. Как объясните её размер?",
    "Уточню операцию, найду действующий тариф и покажу расчёт на примере. Попрошу подтвердить, что ответ понятен.",
  ],
  [
    "Специалист по закупкам",
    "Поставщик семян задерживает отгрузку на неделю. Как защитите сроки посева?",
    "Проверю запас и минимальную потребность, запрошу частичную отгрузку. Сопоставлю сроки и стоимость резервного поставщика с ответственным за закупки.",
  ],
];
const letters = [
  [
    "Ответ клиенту",
    "Ольга получила 9 упаковок вместо 10. Уточните номер заказа и предложите согласовать доставку недостающей упаковки.",
    "Ольга, здравствуйте! Извините за недостачу. Пришлите, пожалуйста, номер заказа. Я проверю сборку и согласую с вами доставку десятой упаковки.",
  ],
  [
    "Запрос поставщику",
    "Запросите у Виктора цену на 40 ящиков яблок и доставку к 15 сентября. Ответ нужен до 10 сентября.",
    "Виктор, добрый день! Подскажите стоимость 40 ящиков яблок с доставкой к 15 сентября. Прошу до 10 сентября подтвердить срок и направить расчёт.",
  ],
  [
    "Письмо руководителю",
    "Из 80 обращений получено 20 заказов. Попросите согласовать ещё одну неделю размещения за 12 000 ₽.",
    "Анна, добрый день! Получили 20 заказов из 80 обращений, конверсия составила 25%. Прошу согласовать ещё неделю размещения за 12 000 ₽. Через неделю сравню стоимость заказа.",
  ],
];
const fields = [
  "Имя и фамилия",
  "Желаемая должность",
  "Контакт для связи",
  "Образование",
  "Навыки",
  "Учебный проект и результат",
  "О себе",
];
type RecordItem = { title: string; body: string; checks: string[]; at: string };
type Pad = {
  cv: string[];
  trainer: string[];
  history: RecordItem[];
  drafts: Record<string, string>;
};
const blank = (): Pad => ({
  cv: fields.map(() => ""),
  trainer: [],
  history: [],
  drafts: {},
});
export function Studio({ personal }: { personal: string }) {
  const [tab, go] = useState(0),
    [idx, pick] = useState(0),
    [pad, set] = useState<Pad | null>(null),
    [warning, warn] = useState(false),
    [checked, mark] = useState<string[]>([]),
    [finished, done] = useState(false),
    [theme, choose] = useState(0);
  const key = "ps.studio." + personal;
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        set(JSON.parse(localStorage.getItem(key) || "null") || blank());
      } catch {
        warn(true);
        set(blank());
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [key]);
  function update(change: Partial<Pad>) {
    const data = { ...pad!, ...change };
    set(data);
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      warn(true);
    }
  }
  function select(i: number) {
    pick(i);
    mark([]);
    done(false);
  }
  if (!pad) return <p>Подготовка тренажёра…</p>;
  const choices = tab === 1 ? letters : jobs;
  const [title, prompt, sample] = choices[idx] || choices[0];
  const criteria =
    tab === 1
      ? [
          "Есть обращение",
          "Сохранены факты и цифры",
          "Вежливый тон",
          "Ясен следующий шаг",
        ]
      : [
          "Проблема сформулирована",
          "Указано, что проверить",
          "Есть план действий",
          "Объяснён ожидаемый результат",
        ];
  const answer = pad.drafts[title] || "";
  return (
    <div className="flow">
      <div className="psButtons">
        {["Собеседование", "Переписка", "Клиенты", "Резюме", "История"].map(
          (s, k) => (
            <button
              className={tab === k ? "primary" : "soft"}
              key={k}
              onClick={() => {
                go(k);
                select(0);
              }}
            >
              {s}
            </button>
          ),
        )}
      </div>
      <small>
        {warning
          ? "Сохранение недоступно. Данные останутся до закрытия страницы."
          : "Самопроверка в этом браузере · Не влияет на оценки. Используйте учебные данные."}
      </small>
      {tab <= 1 ? (
        <div className="columns editor">
          <section className="card flow">
            <label>
              {tab ? "Тип письма" : "Вакансия"}
              <select value={idx} onChange={(e) => select(+e.target.value)}>
                {choices.map(([s], i) => (
                  <option value={i} key={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <h3>{prompt}</h3>
            <label>
              {tab ? "Текст письма" : "Ваш ответ"}
              <textarea
                rows={7}
                maxLength={4000}
                value={answer}
                onChange={(e) => {
                  done(false);
                  update({
                    drafts: { ...pad.drafts, [title]: e.target.value },
                  });
                }}
              />
            </label>
            <button
              className="primary"
              disabled={!answer.trim() || finished}
              onClick={() => {
                update({
                  history: [
                    {
                      title,
                      body: answer,
                      checks: checked,
                      at: new Date().toLocaleString("ru-RU"),
                    },
                    ...pad.history,
                  ].slice(0, 30),
                });
                done(true);
              }}
            >
              Завершить попытку
            </button>
            {finished && (
              <p role="status">
                Ответ сохранён в истории · Отмечено {checked.length} из 4
              </p>
            )}
          </section>
          <aside className="card flow">
            <h2>Проверьте себя</h2>
            {criteria.map((c) => (
              <label key={c} className="psCheck">
                <input
                  type="checkbox"
                  checked={checked.includes(c)}
                  disabled={finished}
                  onChange={(e) =>
                    mark(
                      e.target.checked
                        ? [...checked, c]
                        : checked.filter((v) => v !== c),
                    )
                  }
                />
                {c}
              </label>
            ))}
            {finished ? (
              <>
                <h3>Пример ответа</h3>
                <p>{sample}</p>
                <button
                  className="soft"
                  onClick={() => {
                    select(idx);
                    update({ drafts: { ...pad.drafts, [title]: "" } });
                  }}
                >
                  Попробовать ещё раз
                </button>
              </>
            ) : (
              <p>После завершения сравните свою формулировку с примером.</p>
            )}
          </aside>
        </div>
      ) : tab === 2 ? (
        <Training
          data={{ start: 0, seen: "", works: [], trainer: pad.trainer }}
          save={(d) => {
            update({ trainer: d.trainer });
            return true;
          }}
        />
      ) : tab === 3 ? (
        <div className="columns editor">
          <section className="card flow">
            <h2>Первое резюме</h2>
            <p>
              Если опыта пока нет, опишите свою роль в учебном проекте и
              результат в цифрах.
            </p>
            {fields.map((f, i) => (
              <label key={f}>
                {f}
                <textarea
                  rows={i < 3 ? 1 : 3}
                  maxLength={i < 3 ? 120 : 600}
                  value={pad.cv[i]}
                  onChange={(e) =>
                    update({
                      cv: pad.cv.map((s, k) => (k === i ? e.target.value : s)),
                    })
                  }
                />
              </label>
            ))}
          </section>
          <aside className="card flow">
            <label>
              Оформление
              <select value={theme} onChange={(e) => choose(+e.target.value)}>
                <option value={0}>Классическое</option>
                <option value={1}>С акцентом</option>
              </select>
            </label>
            <article className={"psPrint psCV flow theme" + theme}>
              <h2>{pad.cv[0] || "Имя и фамилия"}</h2>
              <h3>{pad.cv[1] || "Должность"}</h3>
              {pad.cv.slice(2).map(
                (s, i) =>
                  s.trim() && (
                    <div key={i}>
                      <b>{fields[i + 2]}</b>
                      <p className="psText">{s}</p>
                    </div>
                  ),
              )}
            </article>
            <button
              className="primary"
              disabled={!pad.cv[0].trim() || !pad.cv[1].trim()}
              onClick={() => window.print()}
            >
              <Printer size={16} />
              Печать / PDF
            </button>
          </aside>
        </div>
      ) : (
        <section className="card flow">
          <h2>Последние 30 попыток</h2>
          {!pad.history.length && (
            <p>Здесь появятся ответы на собеседованиях и деловые письма.</p>
          )}
          {pad.history.map((item, k) => (
            <details key={k}>
              <summary>
                {item.title} · {item.at}
              </summary>
              <p className="psText">{item.body}</p>
              <small>
                Самооценка · {item.checks.join(", ") || "Без отметок"}
              </small>
            </details>
          ))}
          <button
            className="soft"
            onClick={() => {
              if (
                confirm("Удалить ответы, историю и резюме из этого браузера?")
              )
                update(blank());
            }}
          >
            Очистить тренажёры
          </button>
        </section>
      )}
    </div>
  );
}
