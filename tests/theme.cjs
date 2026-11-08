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

      assert.equal(await theme(), undefined, 'Ocean is the default');
      assert.equal(await deep(), 'rgb(6, 49, 71)');
      // Every Ocean palette variable must resolve (a self-referencing one is empty).
      const empty = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        return ['--accent', '--accent-soft', '--accent-bright', '--tint', '--paper', '--muted', '--panel', '--panel-ink', '--panel-line', '--line']
          .filter((name) => !root.getPropertyValue(name).trim());
      });
      assert.deepEqual(empty, [], 'Ocean variables resolve');
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.particle')).backgroundColor), 'rgb(167, 244, 221)');
      assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('.grid')).backgroundImage), 'none');
      const select = page.locator('#theme-select');
      assert.deepEqual(await select.locator('option').allTextContents(), ['Ocean', 'Sunset', 'Tropic']);
      assert.equal(await select.inputValue(), 'ocean');

      if (width < 760) await page.click('.menu-button');
      await select.selectOption('sunset');
      assert.equal(await theme(), 'sunset');
      assert.equal(await deep(), 'rgb(6, 49, 71)', 'navy base is shared');
      assert.equal(await orb(), 'rgb(232, 84, 46)');
      await select.selectOption('tropic');
      assert.equal(await theme(), 'tropic');
      assert.equal(await deep(), 'rgb(6, 49, 71)', 'navy base is shared');
      assert.equal(await orb(), 'rgb(214, 51, 122)');

      await page.reload();
      assert.equal(await theme(), 'tropic', 'choice persists');
      assert.equal(await select.inputValue(), 'tropic');

      if (width < 760) await page.click('.menu-button');
      await select.selectOption('ocean');
      assert.equal(await theme(), undefined, 'back to Ocean');
      await page.close();
      console.log('PASS theme switch and persistence at ' + width + 'px');
    }
  } finally {
    await browser.close();
  }
})();
