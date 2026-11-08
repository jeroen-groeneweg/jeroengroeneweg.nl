// AES-256-GCM with a PBKDF2-SHA256 key. Shared by the browser (story-lock.js)
// and the encryption script (scripts/story.mjs), so both use one format.
(() => {
  const ITERATIONS = 600000;
  const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
  const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

  async function deriveKey(password, salt) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: ITERATIONS },
      material,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt'],
    );
  }

  async function encrypt(plaintext, password) {
    const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext));
    return { salt, iv: toBase64(iv), data: toBase64(data) };
  }

  // Rejects when the key is wrong: GCM authentication fails.
  async function decrypt(payload, key) {
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(payload.iv) }, key, fromBase64(payload.data));
    return new TextDecoder().decode(plaintext);
  }

  const exportKey = async (key) => toBase64(await crypto.subtle.exportKey('raw', key));
  const importKey = (raw) => crypto.subtle.importKey('raw', fromBase64(raw), 'AES-GCM', true, ['decrypt']);

  globalThis.StoryCrypto = { deriveKey, encrypt, decrypt, exportKey, importKey };
})();
