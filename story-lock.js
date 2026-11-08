// The BridgeFund chapters ship only encrypted (public/story.enc.js). Each year
// shows a password form until the story is decrypted; the derived key is kept
// in sessionStorage so the story stays unlocked for this browser session.
(() => {
  const storageKey = 'bridgefund-story-key';
  const payload = window.STORY_CIPHERTEXT;
  const template = document.querySelector('#story-lock-template');

  function render(html) {
    const content = document.createElement('template');
    content.innerHTML = html;
    content.content.querySelectorAll('[data-year]').forEach((body) => {
      document.getElementById(body.dataset.year).querySelector('.story-locked').replaceWith(body);
      body.querySelectorAll('.story-chapter').forEach(bindStorySection);
    });
  }

  async function unlock(key) {
    const html = await StoryCrypto.decrypt(payload, key);
    sessionStorage.setItem(storageKey, await StoryCrypto.exportKey(key));
    render(html);
  }

  document.querySelectorAll('.story-locked').forEach((body) => {
    body.append(template.content.cloneNode(true));
    const form = body.querySelector('form');
    const button = form.querySelector('button');
    const error = form.querySelector('.story-lock-error');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      button.disabled = true;
      error.hidden = true;
      const key = await StoryCrypto.deriveKey(form.password.value, payload.salt);
      try {
        await unlock(key);
      } catch {
        error.hidden = false;
        button.disabled = false;
        form.password.select();
      }
    });
  });

  const storedKey = sessionStorage.getItem(storageKey);
  if (storedKey) {
    // A stored key stops working when the story is re-encrypted with a new password.
    StoryCrypto.importKey(storedKey).then(unlock).catch(() => sessionStorage.removeItem(storageKey));
  }
})();
