import { test, expect } from "@playwright/test";
for (const width of [360, 390, 768, 1024, 1440])
  test("Путь студента и преподавателя на ширине " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/");
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const fits = async () =>
      expect(
        await page
          .locator("body")
          .evaluate((body) => body.scrollWidth <= body.clientWidth),
      ).toBeTruthy();
    await expect(btn("Доработать кейс")).toBeVisible();
    await fits();
    await btn("Доработать кейс").click();
    const field = page.getByLabel("Мой ответ");
    await field.fill("Группа района даст 9000 ₽ вместо 3600 ₽ у поиска.");
    await page.reload();
    await expect(field).toHaveValue(/9000/);
    await fits();
    await btn("Отправить на проверку").click();
    await btn("Подтвердить отправку").click();
    await btn("Главная").click();
    await btn("Демо Студент").click();
    await btn("Преподаватель").click();
    await btn("Проверить работу").click();
    await fits();
    for (const s of ["Расчёты 4", "Прогноз 3", "Решение 3", "Проверка риска 2"])
      await btn(s).click();
    await btn("На доработку").click();
    await expect(
      page.getByText("Напишите, что именно нужно исправить."),
    ).toBeVisible();
    await btn("Принять").click();
    await expect(page.getByText(/77,5 из 100/)).toBeVisible();
    await btn("Главная").click();
    await expect(page.getByText("6 из 8 заданий")).toBeVisible();
  });
test("Показ на защите от назначения до портфолио", async ({ page }) => {
  await page.goto("/defense");
  const click = async (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  await click("Преподаватель");
  await click("Назначить кейс");
  await click("Назначить группе");
  await click("Студент");
  await expect(
    page.getByText("Продвижение садового центра", { exact: true }),
  ).toBeVisible();
  await click(/Выбор рекламного канала/);
  for (const attempt of [1, 2]) {
    await click("Вставить учебный пример");
    await click("Отправить");
    await click("Перейти к преподавателю");
    for (const s of [
      "Расчёты 4",
      "Прогноз 3",
      "Решение 3",
      "Проверка риска " + (attempt === 1 ? 2 : 4),
    ])
      await click(s);
    if (attempt === 1) {
      await expect(page.getByText(/Итого · 77,5/)).toBeVisible();
      await page.getByLabel("Комментарий").fill("Укажите порог пересмотра.");
      await click("На доработку");
    } else await click("Принять");
    await click("Перейти к студенту");
  }
  await click("В портфолио");
  await page.reload();
  await click("Портфолио");
  await expect(page.getByRole("article")).toContainText("87,5 / 100");
});
