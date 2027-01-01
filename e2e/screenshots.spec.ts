import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { BUSY, NORMAL, NOW, REVIEW, WEEK, openAt, seed } from './helpers.ts';

/*
 * Saves pictures to look at by eye, in screenshots/ (not committed), and on
 * each one checks accessibility and that nothing is wider than the screen.
 */
const sizes = { phone: { width: 390, height: 844 }, laptop: { width: 1440, height: 900 } };
interface Screen {
  name: string;
  route: string;
  data: Parameters<typeof seed>[1];
  open?: (page: Page) => Promise<void>;
}
const screens: Screen[] = [
  { name: 'setup', route: 'first' , data: {} },
  { name: 'sample', route: 'first', data: {}, open: (page) => page.getByRole('button', { name: 'Try with sample data' }).click() },
  { name: 'today', route: 'today', data: NORMAL },
  { name: 'today-busy', route: 'today', data: BUSY },
  { name: 'today-empty', route: 'today', data: {} },
  { name: 'today-review', route: 'today', data: REVIEW },
  { name: 'move-gym', route: 'today', data: NORMAL, open: (page) => page.getByRole('button', { name: 'Move', exact: true }).click() },
  { name: 'week', route: 'week', data: WEEK },
  { name: 'day', route: 'day/2027-02-03', data: WEEK },
  { name: 'gym-plan', route: 'settings/gym', data: {} },
  { name: 'backup', route: 'settings/backup', data: NORMAL },
  { name: 'wipe', route: 'settings/backup', data: NORMAL, open: (page) => page.getByRole('button', { name: 'Delete everything' }).click() },
  { name: 'tasks', route: 'tasks', data: BUSY },
  { name: 'settings', route: 'settings', data: NORMAL },
  { name: 'shifts', route: 'settings/shifts', data: NORMAL },
  { name: 'lectures', route: 'settings/lectures', data: NORMAL },
  { name: 'class-form', route: 'settings/lectures', data: NORMAL, open: (page) => page.getByRole('button', { name: /Databases/ }).click() },
  { name: 'shift-form', route: 'settings/shifts', data: NORMAL, open: (page) => page.getByRole('button', { name: 'Custom' }).click() },
  { name: 'preset-form', route: 'settings/shifts', data: NORMAL, open: (page) => page.getByRole('button', { name: 'Edit presets' }).click() },
  { name: 'travel', route: 'settings/travel', data: {} },
];

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const [size, viewport] of Object.entries(sizes)) {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const screen of screens) {
      test(`${screen.name} ${size} ${colorScheme}`, async ({ page, browserName }) => {
        await page.setViewportSize(viewport);
        await page.emulateMedia({ colorScheme });
        if (screen.route === 'first') {
          await page.clock.setFixedTime(NOW);
          await page.goto('./');
          await page.getByRole('heading', { level: 1 }).waitFor();
        } else {
          await openAt(page, screen.route);
        }
        if (Object.keys(screen.data).length > 0) await seed(page, screen.data);
        await screen.open?.(page);
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
        await page.screenshot({ path: `screenshots/${browserName}/${screen.name}-${size}-${colorScheme}.png` });
        await page.screenshot({ path: `screenshots/${browserName}/full/${screen.name}-${size}-${colorScheme}.png`, fullPage: true });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        const small = await page.locator('button:visible, a:visible, select:visible').evaluateAll((items) =>
          items.filter((item) => item.getBoundingClientRect().height < 44 || item.getBoundingClientRect().width < 44).map((item) => item.textContent));
        expect(small).toEqual([]);
        if (browserName === 'chromium') {
          const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
          expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
        }
      });
    }
  }
}
