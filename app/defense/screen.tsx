"use client";
import { useEffect, useState } from "react";
import { RotateCcw, GraduationCap, BookOpen } from "lucide-react";
import { catalog, change, today, type Lesson, type Op } from "../learning";
import { Classroom } from "../classroom";
const key = "profistart.defense.3";
const room = {
  id: "cc3f4561-f692-4995-b124-5a33fb88c1ed",
  label: "КМ-21",
  teacher: "Ирина Волкова",
  students: [{ id: "anna", name: "Анна Крылова" }],
};
function seed(): Lesson[] {
  return [
    {
      id: "1".repeat(32),
      room: room.id,
      student: "anna",
      name: "Анна Крылова",
      label: room.label,
      topic: catalog[1],
      due: today(7),
      created: Date.now(),
      work: { attempts: [], draft: "", star: false },
      version: 1,
    },
  ];
}
export function Defense({ offline = false }: { offline?: boolean }) {
  const [lessons, set] = useState<Lesson[] | null>(null),
    [teacher, teach] = useState(false),
    [notice, show] = useState(""),
    [warn, flag] = useState(false),
    [epoch, reset] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const data = localStorage.getItem(key);
        set(data ? JSON.parse(data) : seed());
      } catch {
        set(seed());
        flag(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  function save(rows: Lesson[]) {
    set(rows);
    try {
      localStorage.setItem(key, JSON.stringify(rows));
    } catch {
      flag(true);
    }
  }
  async function act(op: Op, message: string) {
    if (!lessons) return false;
    if (op.action === "assign") {
      save([
        {
          ...seed()[0],
          id: crypto.randomUUID().replaceAll("-", ""),
          topic: op.topic,
          due: op.due,
        },
        ...lessons,
      ]);
    } else {
      const item = lessons.find((l) => l.id === op.id);
      if (!item) return false;
      const work = change(item.work, op, new Date().toISOString());
      if (work === item.work) return false;
      save(
        lessons.map((l) =>
          l === item ? { ...l, work, version: l.version + 1 } : l,
        ),
      );
    }
    show(message);
    window.scrollTo(0, 0);
    return true;
  }
  function switchRole() {
    teach(!teacher);
    show("");
    window.scrollTo(0, 0);
  }
  function restart() {
    if (
      !confirm(
        "Сбросить демонстрацию? Задания, оценки и данные тренажёров этого показа будут удалены.",
      )
    )
      return;
    try {
      localStorage.removeItem("ps.studio.demo");
    } catch {
      flag(true);
    }
    save(seed());
    teach(false);
    reset(epoch + 1);
    show("Исходный пример восстановлен");
  }
  return (
    <div className="portal psDefense">
      <header>
        <div className="wrap">
          <a
            href={
              offline
                ? "#"
                : process.env.NEXT_PUBLIC_GITHUB_PAGES === "true"
                  ? "./index.html"
                  : "/"
            }
            className="brand"
          >
            <span className="brandMark" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            ProfiStart
          </a>
          <div className="psButtons">
            <button className="navlink" onClick={restart}>
              <RotateCcw size={17} /> Сбросить
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="titleLine">
          <div>
            <div className="psKicker">
              {offline ? "Автономная версия" : "Демонстрация"} · КМ-21
            </div>
            <h1>{teacher ? "Ирина Волкова" : "Анна Крылова"}</h1>
          </div>
          <div className="psToggle">
            {["Студент", "Преподаватель"].map((r, k) => (
              <button
                key={k}
                aria-pressed={teacher === !!k}
                onClick={() => teacher !== !!k && switchRole()}
              >
                {k ? <BookOpen size={16} /> : <GraduationCap size={17} />}
                {r}
              </button>
            ))}
          </div>
        </div>
        {warn && (
          <p role="alert">
            Браузер запретил сохранение. Не закрывайте вкладку до окончания
            показа.
          </p>
        )}
        {notice && (
          <p className="success" role="status">
            {notice}
          </p>
        )}
        {lessons ? (
          <Classroom
            key={epoch}
            lessons={lessons}
            rooms={[room]}
            teacher={teacher}
            demo
            act={act}
            personal="demo"
            switchRole={switchRole}
          />
        ) : (
          <p>Открываем практикум…</p>
        )}
        <footer>
          <span>Учебные данные · Сохранение в этом браузере</span>
        </footer>
      </main>
    </div>
  );
}
