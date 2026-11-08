const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { storyPassword, decryptStory } = require('./story-unlock.cjs');

// Run with: STORY_PASSWORD=... node tests/story-lock.cjs
(async () => {
  // No published file may contain the plaintext chapters.
  const story = await decryptStory();
  const sample = story.match(/<p>([^<]{80,})<\/p>/)[1];
  for (const file of ['index.html', 'script.js', 'story-lock.js', 'public/story.enc.js']) {
    assert.ok(!fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8').includes(sample), file + ' leaks story text');
  }
  assert.ok(fs.readFileSync(path.resolve(__dirname, '../.gitignore'), 'utf8').split('\n').includes('/story/'), 'story/ must be gitignored');

  const browser = await chromium.launch();
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 950 } });
      await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
      assert.equal(await page.locator('.story-year').count(), 4);
      assert.equal(await page.locator('.story-locked .story-lock').count(), 4);
      assert.equal(await page.locator('.story-chapter').count(), 0);
      assert.ok(await page.locator('.story-purpose').isVisible(), 'intro stays public');

      const year = page.locator('#bridgefund-year-2');
      await year.locator(':scope > summary').click();
      const form = year.locator('.story-lock');
      assert.equal(await form.locator('a[href="mailto:jeroen.groeneweg@gmail.com"]').count(), 1);
      assert.ok(await form.evaluate((element) => element.scrollWidth <= element.clientWidth), 'form fits at ' + width);

      await form.locator('input').fill('wrong password');
      await form.locator('button').click();
      await form.locator('.story-lock-error').waitFor({ state: 'visible' });
      assert.equal(await page.locator('.story-chapter').count(), 0);

      await form.locator('input').fill(storyPassword());
      await form.locator('button').click();
      await page.waitForFunction(() => document.querySelectorAll('.story-locked').length === 0);
      assert.equal(await page.locator('.story-chapter-body > .story-resource').count(), 28);
      assert.ok(await year.evaluate((element) => element.open), 'year stays open after unlocking');

      // Revealed chapters get the accordion behaviour.
      await page.locator('#bridgefund-year-2-chapter-1 > summary').click();
      await page.waitForFunction(() => document.getElementById('bridgefund-year-2-chapter-1').open);

      // The key is remembered for the session.
      await page.reload();
      await page.waitForFunction(() => document.querySelectorAll('.story-locked').length === 0);
      console.log('PASS ' + width + ': story locked, wrong password rejected, unlocked and remembered');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
