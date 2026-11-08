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
      assert.deepEqual(await select.locator('option').allTextContents(), ['Ocean', 'Dune', 'Rose']);
      assert.equal(await select.inputValue(), 'ocean');

      if (width < 760) await page.click('.menu-button');
      await select.selectOption('dune');
      assert.equal(await theme(), 'dune');
      assert.equal(await deep(), 'rgb(41, 37, 36)');
      await select.selectOption('rose');
      assert.equal(await theme(), 'rose');
      assert.equal(await deep(), 'rgb(24, 24, 27)');

      await page.reload();
      assert.equal(await theme(), 'rose', 'choice persists');
      assert.equal(await select.inputValue(), 'rose');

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
