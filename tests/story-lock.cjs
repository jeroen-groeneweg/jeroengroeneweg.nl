const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { storyPassword, decryptStory } = require('./story-unlock.cjs');

// Run with: STORY_PASSWORD=... node tests/story-lock.cjs
(async () => {
  // No published file may contain the plaintext story or results.
  const story = await decryptStory();
  const samples = [story.match(/<p>([^<]{80,})<\/p>/)[1], story.match(/class="story-purpose">([^<]{80,})</)[1], story.match(/<strong>65\+<\/strong><p>([^<]+)</)[1]];
  for (const file of ['index.html', 'script.js', 'story-lock.js', 'public/story.enc.js']) {
    const source = fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
    for (const sample of samples) assert.ok(!source.includes(sample), file + ' leaks private text');
  }
  assert.ok(fs.readFileSync(path.resolve(__dirname, '../.gitignore'), 'utf8').split('\n').includes('/story/'), 'story/ must be gitignored');

  const browser = await chromium.launch();
  try {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 950 } });
      await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);

      // Logged out: My Work and Transformation results are absent; Earlier Work is the Experience target.
      assert.equal(await page.locator('.bridgefund-story, .results, .story-year').count(), 0);
      assert.equal(await page.locator('#experience .eyebrow').first().textContent(), 'Experience - Earlier Work');

      if (width < 760) await page.locator('.menu-button').click();
      const login = page.locator('.login-button');
      assert.equal(await login.textContent(), 'Login');
      await login.click();
      const dialog = page.locator('.login-dialog');
      assert.ok(await dialog.isVisible(), 'login dialog opens');
      assert.equal(await dialog.locator('a[href="mailto:jeroen.groeneweg@gmail.com"]').count(), 1);
      assert.ok(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth), 'dialog fits at ' + width);

      await dialog.locator('input').fill('wrong password');
      await dialog.locator('button[type="submit"]').click();
      await dialog.locator('.story-lock-error').waitFor({ state: 'visible' });
      assert.equal(await page.locator('.story-year').count(), 0);

      await dialog.locator('input').fill(storyPassword());
      await dialog.locator('button[type="submit"]').click();
      await page.waitForFunction(() => !document.getElementById('private-experience'));
      assert.ok(!(await dialog.isVisible()), 'dialog closes after login');
      assert.equal(await login.textContent(), 'Log out');
      assert.deepEqual((await page.locator('main > section .section-top .eyebrow').allTextContents()).slice(0, 3),
        ['Experience - My Work', 'Experience - Transformation results', 'Experience - Earlier Work']);
      assert.equal(await page.locator('#experience .eyebrow').first().textContent(), 'Experience - My Work');
      assert.equal(await page.locator('.story-year').count(), 4);
      assert.equal(await page.locator('.result-grid article').count(), 4);
      assert.equal(await page.locator('.story-chapter-body > .story-resource').count(), 28);

      // Revealed chapters get the accordion behaviour.
      await page.locator('#bridgefund-year-2 > summary').click();
      await page.locator('#bridgefund-year-2-chapter-1 > summary').click();
      await page.waitForFunction(() => document.getElementById('bridgefund-year-2-chapter-1').open);

      // The key is remembered for the session.
      await page.reload();
      await page.waitForFunction(() => !document.getElementById('private-experience'));

      // Logging out forgets the key and hides the sections again.
      if (width < 760) await page.locator('.menu-button').click();
      await Promise.all([page.waitForEvent('load'), login.click()]);
      assert.equal(await page.locator('.story-year').count(), 0);
      assert.equal(await login.textContent(), 'Login');
      console.log('PASS ' + width + ': sections hidden, wrong password rejected, logged in, remembered and logged out');
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
