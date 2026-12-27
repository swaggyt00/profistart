import { MessageCircle, RotateCcw } from "lucide-react";
import type { Data } from "./model";
const start =
  "Заказ должен был приехать вчера. Я целый день ждал курьера! Где мой заказ?";
const steps = [
  [
    {
      reply:
        "Простите, что вам пришлось ждать. Уточните номер заказа, я проверю доставку.",
      next: "Номер 174. Мне нужно получить его сегодня.",
      tip: "Вы признали неудобство и запросили нужные данные.",
    },
    {
      reply: "Мы не отвечаем за курьеров. Позвоните в службу доставки.",
      next: "Почему я должен разбираться сам? У меня заказ № 174!",
      tip: "Вы переложили ответственность. Начните с признания проблемы.",
    },
  ],
  [
    {
      reply:
        "Заказ № 174 у курьера. Простите за задержку. Удобно получить его сегодня с 18 до 20?",
      next: "Да, буду дома. Как я узнаю, когда курьер подъедет?",
      tip: "Согласован конкретный интервал.",
    },
    {
      reply: "Скорее всего, приедет сегодня. Просто подождите.",
      next: "Я не готов снова ждать весь день. Мне нужно точное время.",
      tip: "Клиенту нужен точный интервал и возможность выбора.",
    },
  ],
  [
    {
      reply:
        "Предлагаю с 18 до 20. Могу попросить курьера позвонить за полчаса. Подойдёт?",
      next: "Да, спасибо. Буду ждать звонка.",
      tip: "Есть договорённость и понятный следующий шаг.",
    },
    {
      reply: "Курьер сам решает, когда звонить.",
      next: "Тогда я хочу отменить заказ.",
      tip: "Предложите уточнить время у службы доставки и перезвонить.",
    },
  ],
];
export function Training({
  data,
  save,
}: {
  data: Data;
  save: (d: Data) => boolean;
}) {
  const log = data.trainer.map((id, i) => steps[i][Number(id)]);
  return (
    <div className="columns editor">
      <section className="card flow">
        <h2>Диалог с недовольным клиентом</h2>
        <p className="bubble">{start}</p>
        {log.map((s, i) => (
          <div className="flex flex-col gap-3" key={i}>
            <p className="bubble mine">{s.reply}</p>
            <p className="bubble">{s.next}</p>
          </div>
        ))}
        {steps[log.length]?.map((s, i) => (
          <button
            key={i}
            className="option"
            onClick={() =>
              save({ ...data, trainer: [...data.trainer, String(i)] })
            }
          >
            {s.reply}
          </button>
        ))}
        {log.length > 0 && (
          <button
            className="soft"
            onClick={() => save({ ...data, trainer: [] })}
          >
            <RotateCcw size={17} />
            Начать заново
          </button>
        )}
      </section>
      <section className="card flow">
        <h2>
          <MessageCircle className="inline mr-2" />
          {log.length === 3 ? "Разбор диалога" : "Ваша задача"}
        </h2>
        {log.length === 3 ? (
          log.map((s, i) => (
            <p key={i}>
              {i + 1}. {s.tip}
            </p>
          ))
        ) : (
          <p>
            Вы работаете в магазине. Курьер готов привезти заказ с 18 до 20 и
            может позвонить заранее. Помогите клиенту выбрать удобную доставку.
          </p>
        )}
        <div className="muted">
          {log.length} из 3 шагов · Самостоятельная практика не влияет на
          оценки.
        </div>
      </section>
    </div>
  );
}
