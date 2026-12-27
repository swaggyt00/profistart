import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { Script } from "node:vm";
const read = (path: string) => readFileSync("docs/" + path, "utf8");
test("Все ресурсы доступны внутри подпапки GitHub Pages", () => {
  for (const path of ["index.html", "defense.html"]) {
    const html = read(path);
    for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      assert.match(url, /^\.\//);
      assert.ok(existsSync("docs/" + url), url);
    }
  }
  const css = read("style.css");
  for (const [, url] of css.matchAll(/url\(["']?([^)"']+)/g)) {
    if (url.startsWith("data:")) continue;
    assert.match(url, /^\.\//);
    assert.ok(existsSync("docs/" + url), url);
  }
});
test("В статических сборках есть переходы между страницами без запросов к API кабинета", () => {
  const home = read("index.js"),
    practice = read("defense.js");
  for (const src of [home, practice]) {
    new Script(src);
    assert.ok(!src.includes("/api/campus"));
    assert.ok(!src.includes("appgprj_"));
  }
  assert.ok(home.includes("./defense.html"));
  assert.ok(practice.includes("./index.html"));
});
