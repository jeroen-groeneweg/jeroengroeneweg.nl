// Encrypt or decrypt the password-protected BridgeFund story.
//   node scripts/story.mjs encrypt   story/story.html -> public/story.enc.js
//   node scripts/story.mjs decrypt   public/story.enc.js -> story/story.html
// The password is read from the STORY_PASSWORD environment variable.
// story/ is gitignored: never commit the plaintext.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../story-crypto.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plainPath = path.join(root, 'story/story.html');
const encryptedPath = path.join(root, 'public/story.enc.js');
const prefix = 'window.STORY_CIPHERTEXT = ';

const password = process.env.STORY_PASSWORD;
if (!password) throw new Error('Set STORY_PASSWORD');
const command = process.argv[2];

if (command === 'encrypt') {
  const payload = await StoryCrypto.encrypt(fs.readFileSync(plainPath, 'utf8'), password);
  fs.writeFileSync(encryptedPath, prefix + JSON.stringify(payload) + ';\n');
  console.log('Wrote ' + path.relative(root, encryptedPath));
} else if (command === 'decrypt') {
  const payload = JSON.parse(fs.readFileSync(encryptedPath, 'utf8').slice(prefix.length).replace(/;\s*$/, ''));
  const key = await StoryCrypto.deriveKey(password, payload.salt);
  fs.mkdirSync(path.dirname(plainPath), { recursive: true });
  fs.writeFileSync(plainPath, await StoryCrypto.decrypt(payload, key));
  console.log('Wrote ' + path.relative(root, plainPath));
} else {
  throw new Error('Usage: node scripts/story.mjs encrypt|decrypt');
}
