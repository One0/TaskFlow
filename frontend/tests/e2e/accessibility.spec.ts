import { test, expect, seedTask } from "./fixtures";

for (const width of [320, 1280]) {
  test(`accessible workspace at ${width}px`, async ({ page, request }, info) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seedTask(request, { title: "Accessibility review" });
    await page.goto("/");
    await expect(page.getByRole("checkbox", { name: /Complete Accessibility/ })).toBeVisible();
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    async function scan(name: string) {
      const result = await page.evaluate(async () => {
        const { violations, incomplete } = await (window as Window & typeof globalThis & {
          axe: typeof import("axe-core")
        }).axe.run(document, { runOnly: { type: "tag", values: [
          "wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa",
        ] } });
        return { violations, incomplete };
      });
      await info.attach(name, { body: JSON.stringify(result), contentType: "application/json" });
      expect.soft(result.violations).toEqual([]);
    }
    await scan("overview");
    await page.keyboard.press("Control+k");
    const box = page.getByRole("combobox", { name: /Search commands/ });
    await expect(box).toBeFocused();
    await scan("palette");
    await box.press("Tab");
    await expect(page.getByRole("button", { name: "Close", exact: true })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(box).toBeFocused();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "+ New task", exact: true }).click();
    await scan("editor");
  });
}
