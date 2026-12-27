import { build } from "esbuild";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const base = "dist/client/_next/static/css/";
const text = (file) => readFileSync(file, "utf8");
const out = await build({
  stdin: {
    contents:
      'import {createRoot} from "react-dom/client";import {Defense} from "./app/defense/screen";createRoot(document.getElementById("app")).render(<Defense offline/>);',
    loader: "tsx",
    resolveDir: process.cwd(),
  },
  jsx: "automatic",
  target: "es2022",
  minify: true,
  write: false,
  bundle: true,
  define: { "process.env.NODE_ENV": '"production"' },
});
const js = out.outputFiles[0].text;
const raw = readdirSync(base)
  .filter((s) => s.endsWith(".css"))
  .map((file) => text(base + file))
  .join("\n");
if (!raw.includes(".psDefense"))
  throw new Error("Сначала выполните сборку сайта");
const css = raw.replace(
  /url\(["']?(\/[^"')]+)["']?\)/g,
  (_, src) =>
    "url(data:" +
    (src.endsWith(".woff2") ? "font/woff2" : "image/webp") +
    ";base64," +
    readFileSync(
      (src.startsWith("/_next/") ? "dist/client" : "public") + src,
    ).toString("base64") +
    ")",
);
const notices = [
  "@fontsource-variable/manrope",
  "react",
  "react-dom",
  "lucide-react",
  "zod",
]
  .map((m) => m + "\n" + text("node_modules/" + m + "/LICENSE"))
  .join("\n")
  .replaceAll("-->", "-- >");
const html =
  '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; font-src data:; img-src data:; connect-src \'none\'; form-action \'none\'"><title>ProfiStart · Автономный практикум</title><style>' +
  css +
  '</style></head><body><div id="app"></div><script>' +
  js.replace(/<\/script/gi, "<\\/script") +
  "</script><!--" +
  notices +
  "--></body></html>";
writeFileSync(process.argv[2] || "ProfiStart_Offline.html", html);
