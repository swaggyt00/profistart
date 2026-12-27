import { build } from "esbuild";
import tailwind from "@tailwindcss/postcss";
import postcss from "postcss";
import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
const dir = "docs";
mkdirSync(dir, { recursive: true });
const text = (path) => readFileSync(path, "utf8");
const write = (name, body) => writeFileSync(dir + "/" + name, body);
const fonts = "node_modules/@fontsource-variable/manrope/";
const fontCss = text(fonts + "index.css").replace(
  /url\(\.\/files\/([^)]*)\)/g,
  (_, name) =>
    "url(data:font/woff2;base64," +
    readFileSync(fonts + "files/" + name).toString("base64") +
    ")",
);
const source = text("app/styles.css").replace(
  '@import "tailwindcss";',
  '@import "tailwindcss" source(none);\n@source "./";',
);
const result = await postcss([tailwind({ optimize: true })]).process(source, {
  from: resolve("app/styles.css"),
});
const css =
  fontCss + result.css.replaceAll("/campaign.webp", "./campaign.webp");
if (!css.includes(".psDefense") || !css.includes(".flex-wrap"))
  throw new Error("Missing UI styles");
write("style.css", css);
copyFileSync("public/campaign.webp", dir + "/campaign.webp");
copyFileSync("app/icon.svg", dir + "/icon.svg");
write(".nojekyll", "");
write(
  "NOTICES.txt",
  [
    "@fontsource-variable/manrope",
    "react",
    "react-dom",
    "lucide-react",
    "radix-ui",
    "zod",
    "tailwindcss",
  ]
    .map((p) => p + "\n" + text("node_modules/" + p + "/LICENSE"))
    .join("\n"),
);
for (const [page, title, component] of [
  ["index", "Учебный кабинет", 'import App from "./app/page"'],
  [
    "defense",
    "Практикум с проверкой",
    'import {Defense as App} from "./app/defense/screen"',
  ],
]) {
  await build({
    stdin: {
      contents:
        'import {createRoot} from "react-dom/client";' +
        component +
        ';createRoot(document.getElementById("app")).render(<App/>);',
      loader: "tsx",
      resolveDir: process.cwd(),
    },
    outfile: dir + "/" + page + ".js",
    bundle: true,
    jsx: "automatic",
    target: "es2022",
    minify: true,
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_GITHUB_PAGES": '"true"',
    },
  });
  write(
    page + ".html",
    `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="ProfiStart — учебный практикум для студентов экономических специальностей. Решение кейсов, обратная связь и портфолио.">
  <title>ProfiStart · ${title}</title>
  <link rel="icon" href="./icon.svg">
  <link rel="stylesheet" href="./style.css">
  <script defer src="./${page}.js"></script>
</head>
<body><div id="app"></div><noscript>Для работы практикума включите JavaScript.</noscript></body>
</html>
`,
  );
}
