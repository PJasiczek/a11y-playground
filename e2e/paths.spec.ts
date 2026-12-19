import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { brokenExamples, tags } from "./axe";

/** Focuses an element and presses a key on it, the way a keyboard user gets there with Tab. */
async function press(page: Page, locator: ReturnType<Page["locator"]>, key: string) {
  await locator.focus();
  await page.keyboard.press(key);
}

/** Answers every question of a test page with its first option, from the keyboard. */
async function answerQuiz(page: Page) {
  const quiz = page.getByRole("main");
  for (;;) {
    await press(page, quiz.locator("input:not([disabled])").first(), "Space");
    await press(page, quiz.getByRole("button", { name: "Sprawdź" }), "Enter");
    const next = quiz.getByRole("button", { name: /Następne pytanie|Zobacz wynik/ });
    const last = (await next.textContent()) === "Zobacz wynik";
    await page.keyboard.press("Enter");
    if (last) break;
    await expect(quiz.locator("legend")).toBeFocused();
  }
  await expect(quiz.getByRole("heading", { name: /^Wynik: \d z \d$/ })).toBeFocused();
}

test("the developer path can be completed from the keyboard and survives a reload", async ({ page }) => {
  await page.goto("/sciezki");
  // Scope the action to the learning-path list in the main content.
  await press(page, page.getByRole("main").getByRole("link", { name: "Programista", exact: true }), "Enter");
  await expect(page.getByRole("heading", { level: 1, name: /Programista/ })).toBeFocused();
  await press(page, page.getByRole("link", { name: /^Zacznij: 01/ }), "Enter");

  for (let lesson = 1; ; lesson++) {
    await expect(page.getByText(`Lekcja ${String(lesson)} z 8`)).toBeVisible();
    if (lesson === 1) {
      // The lesson has no questions of its own: they are on the test page, without the lesson text.
      await expect(page.getByRole("main").getByRole("radio")).toHaveCount(0);
      await press(page, page.getByRole("link", { name: "Przejdź do testu" }), "Enter");
      await expect(page.getByRole("heading", { level: 1, name: /^Test: / })).toBeFocused();
      await answerQuiz(page);
      await press(page, page.getByRole("navigation", { name: "Po teście" }).getByRole("link", { name: "Wróć do lekcji" }), "Enter");
      await expect(page.getByText("Ostatni wynik:", { exact: false })).toBeVisible();
    }
    const done = page.getByRole("button", { name: "Lekcja ukończona" });
    // Finishing the test already marked lesson 1 done; the others are marked by hand.
    if (lesson !== 1) await press(page, done, "Space");
    await expect(done).toHaveAttribute("aria-pressed", "true");
    const next = page.getByRole("navigation", { name: "Lekcje ścieżki" }).getByRole("link", { name: /Następna|Wróć do ścieżki/ });
    const end = (await next.textContent())?.includes("Wróć do ścieżki") ?? false;
    await press(page, next, "Enter");
    if (end) break;
  }

  await expect(page.getByText("Ścieżka ukończona: wszystkie 8 lekcji.")).toBeVisible();
  await expect(page.getByText(/^quiz \d z 3$/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("Ścieżka ukończona: wszystkie 8 lekcji.")).toBeVisible();
  await page.goto("/sciezki");
  await expect(page.getByText("ukończono 8 z 8")).toBeVisible();
});

test("a test page has no axe violations before checking, after checking and on the summary", async ({ page }) => {
  await page.goto("/sciezki/programista/klawiatura-i-fokus/test");
  const quiz = page.getByRole("main");
  const scan = async () => {
    const { violations } = await new AxeBuilder({ page }).withTags(tags).exclude(brokenExamples).analyze();
    expect(violations).toEqual([]);
  };
  await expect(quiz.getByRole("button", { name: "Sprawdź" })).toBeVisible();
  await scan();
  await quiz.getByRole("radio", { name: /2\.1\.1/ }).check();
  await quiz.getByRole("button", { name: "Sprawdź" }).click();
  await expect(quiz.getByText(/^✓ Dobrze\.$/)).toBeVisible();
  await scan();
  await answerQuizFrom(page, quiz);
  await scan();
});

/** Finishes a quiz that already has its current question checked. */
async function answerQuizFrom(page: Page, quiz: ReturnType<Page["locator"]>) {
  for (;;) {
    const next = quiz.getByRole("button", { name: /Następne pytanie|Zobacz wynik/ });
    const last = (await next.textContent()) === "Zobacz wynik";
    await next.click();
    if (last) break;
    await quiz.locator("input:not([disabled])").first().check();
    await quiz.getByRole("button", { name: "Sprawdź" }).click();
  }
  await expect(quiz.getByRole("heading", { name: /^Wynik:/ })).toBeVisible();
}

test("a criterion page links to the lessons that teach it", async ({ page }) => {
  await page.goto("/kryteria/2.1.1");
  await page.getByRole("link", { name: "Programista: Klawiatura i fokus" }).click();
  await expect(page).toHaveURL("/sciezki/programista/klawiatura-i-fokus");
});
