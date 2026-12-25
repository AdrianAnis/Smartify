import { devices, test as base, type BrowserContext, type Page } from "@playwright/test";

interface Fixtures {
  openPhone: () => Promise<Page>;
}

export const test = base.extend<Fixtures>({
  openPhone: async ({ browser }, provide) => {
    const contexts: BrowserContext[] = [];
    await provide(async () => {
      const context = await browser.newContext(devices["Pixel 7"]);
      contexts.push(context);
      return context.newPage();
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
});

export { expect } from "@playwright/test";
