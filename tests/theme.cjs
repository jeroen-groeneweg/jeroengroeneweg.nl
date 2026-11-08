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
      assert.equal(await page.textContent('.theme-toggle'), 'Theme: Ocean');

      if (width < 760) await page.click('.menu-button');
      await page.click('.theme-toggle');
      assert.equal(await theme(), 'ember');
      assert.equal(await page.textContent('.theme-toggle'), 'Theme: Ember');
      assert.equal(await deep(), 'rgb(42, 22, 51)');

      await page.reload();
      assert.equal(await theme(), 'ember', 'choice persists');

      if (width < 760) await page.click('.menu-button');
      await page.click('.theme-toggle');
      assert.equal(await theme(), undefined, 'cycles back to Ocean');
      await page.close();
      console.log('PASS theme switch and persistence at ' + width + 'px');
    }
  } finally {
    await browser.close();
  }
})();
