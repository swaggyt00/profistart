import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import {
  campus,
  checkWrite,
  identify,
  Problem,
  type Store,
} from "../../../db/service";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
  "X-Content-Type-Options": "nosniff",
};
async function handle(request: Request) {
  try {
    const who = identify(await getChatGPTUser(), env.PROFISTART_OWNER);
    if (!who) throw new Problem("Сеанс завершён. Войдите снова.", 401);
    let body: unknown;
    if (request.method === "POST") {
      checkWrite(request);
      if (Number(request.headers.get("Content-Length")) > 32000)
        throw new Problem("Слишком большой запрос.", 413);
      const raw = await request.text();
      if (raw.length > 32000) throw new Problem("Слишком большой запрос.", 413);
      try {
        body = JSON.parse(raw);
      } catch {
        throw new Problem("Неверный формат данных.");
      }
    }
    const db = env.DB;
    if (!db) throw new Problem("База временно недоступна.", 503);
    const store: Store = {
      async all<T>(sql: string, ...args: (string | number | null)[]) {
        const statement = db.prepare(sql);
        return (
          await (args.length ? statement.bind(...args) : statement).all<T>()
        ).results;
      },
      async write(sql, ...args) {
        return (
          await db
            .prepare(sql)
            .bind(...args)
            .run()
        ).meta.changes;
      },
    };
    return Response.json(await campus(store, who, body), { headers });
  } catch (e) {
    if (e instanceof Problem)
      return Response.json({ error: e.message }, { status: e.status, headers });
    return Response.json(
      {
        error:
          "Не удалось подтвердить операцию. Проверьте соединение и обновите кабинет.",
      },
      { status: 503, headers },
    );
  }
}
export const GET = handle;
export const POST = handle;
