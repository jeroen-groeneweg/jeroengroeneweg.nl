// Shared test helpers for the password-protected story.
// Tests that need the chapters require STORY_PASSWORD in the environment.
const fs = require('node:fs');
const path = require('node:path');
require('../story-crypto.js');

function storyPassword() {
  const password = process.env.STORY_PASSWORD;
  if (!password) throw new Error('Set STORY_PASSWORD to run tests that read the story');
  return password;
}

async function unlockStory(page) {
  const password = storyPassword();
  await page.evaluate((value) => {
    const form = document.querySelector('.story-lock');
    form.password.value = value;
    form.requestSubmit();
  }, password);
  await page.waitForFunction(() => document.querySelectorAll('.story-locked').length === 0);
}

async function decryptStory() {
  const source = fs.readFileSync(path.resolve(__dirname, '../public/story.enc.js'), 'utf8');
  const payload = JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}') + 1));
  return StoryCrypto.decrypt(payload, await StoryCrypto.deriveKey(storyPassword(), payload.salt));
}

module.exports = { storyPassword, unlockStory, decryptStory };
