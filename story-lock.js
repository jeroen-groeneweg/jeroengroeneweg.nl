// The "My Work" and "Transformation results" sections ship only encrypted
// (public/story.enc.js). The Login button in the menu asks for the password and
// reveals them; the derived key is kept in sessionStorage so the visitor stays
// logged in for this browser session. Logging out forgets the key.
(() => {
  const storageKey = 'bridgefund-story-key';
  const payload = window.STORY_CIPHERTEXT;
  const loginButton = document.querySelector('.login-button');
  const dialog = document.querySelector('.login-dialog');
  const form = dialog.querySelector('form');
  const submit = form.querySelector('button[type="submit"]');
  const error = form.querySelector('.story-lock-error');

  function render(html) {
    const content = document.createElement('template');
    content.innerHTML = html;
    bindStory(content.content);
    // The revealed "My Work" section becomes the Experience menu target.
    document.getElementById('experience').removeAttribute('id');
    document.getElementById('private-experience').replaceWith(content.content);
    loginButton.textContent = 'Log out';
  }

  async function unlock(key) {
    const html = await StoryCrypto.decrypt(payload, key);
    sessionStorage.setItem(storageKey, await StoryCrypto.exportKey(key));
    render(html);
  }

  const loggedIn = () => !document.getElementById('private-experience');

  loginButton.addEventListener('click', () => {
    document.querySelector('.nav-links').classList.remove('open');
    document.querySelector('.menu-button').setAttribute('aria-expanded', 'false');
    if (loggedIn()) {
      sessionStorage.removeItem(storageKey);
      window.location.reload();
      return;
    }
    error.hidden = true;
    dialog.showModal();
  });

  dialog.querySelector('.login-close').addEventListener('click', () => dialog.close());

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    error.hidden = true;
    const key = await StoryCrypto.deriveKey(form.password.value, payload.salt);
    try {
      await unlock(key);
      form.reset();
      dialog.close();
      document.getElementById('experience').scrollIntoView();
    } catch {
      error.hidden = false;
      form.password.select();
    }
    submit.disabled = false;
  });

  const storedKey = sessionStorage.getItem(storageKey);
  if (storedKey) {
    // A stored key stops working when the story is re-encrypted with a new password.
    StoryCrypto.importKey(storedKey).then(unlock).catch(() => sessionStorage.removeItem(storageKey));
  }
})();
