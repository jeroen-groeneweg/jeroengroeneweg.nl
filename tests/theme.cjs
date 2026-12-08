const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

// Run with: node tests/theme.cjs
(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
      const deep = () => page.evaluate(() => getComputedStyle(document.querySelector('.hero')).backgroundColor);
      const orb = () => page.evaluate(() => getComputedStyle(document.querySelector('.orb-violet')).backgroundColor);
      const theme = () => page.evaluate(() => document.documentElement.dataset.theme);

      const select = page.locator('#theme-select');
      assert.deepEqual(await select.locator('option').allTextContents(), ['BridgeFund', 'DPG', 'Tweakers']);
      assert.equal(await theme(), 'bridgefund', 'BridgeFund is the default');
      assert.equal(await select.inputValue(), 'bridgefund');
      assert.equal(await orb(), 'rgb(106, 66, 244)');
      assert.equal(await deep(), 'rgb(6, 49, 71)');

      if (width < 760) await page.click('.menu-button');
      await select.selectOption('tweakers');
      assert.equal(await theme(), 'tweakers');
      assert.equal(await orb(), 'rgb(161, 18, 54)');
      assert.equal(await deep(), 'rgb(22, 22, 22)');
      await select.selectOption('bridgefund');
      // Every BridgeFund palette variable must resolve (a self-referencing one is empty).
      const empty = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        return ['--accent', '--accent-soft', '--accent-bright', '--tint', '--paper', '--muted', '--panel', '--panel-ink', '--panel-line', '--line']
          .filter((name) => !root.getPropertyValue(name).trim());
      });
      assert.deepEqual(empty, [], 'BridgeFund variables resolve');
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.particle')).backgroundColor), 'rgb(167, 244, 221)');
      assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('.grid')).backgroundImage), 'none');

      await select.selectOption('dpg');
      assert.equal(await theme(), 'dpg');
      assert.equal(await orb(), 'rgb(211, 10, 113)');
      assert.equal(await deep(), 'rgb(42, 18, 64)');

      await page.reload();
      assert.equal(await theme(), 'dpg', 'choice persists');
      assert.equal(await select.inputValue(), 'dpg');
      await page.close();
      console.log('PASS theme switch and persistence at ' + width + 'px');
    }
  } finally {
    await browser.close();
  }
})();
