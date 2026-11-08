// Colour themes: the default palette lives in :root, alternatives in
// :root[data-theme="..."] (styles.css). Loaded in <head> so a saved theme
// applies before first paint; the menu dropdown lists the themes below.
(() => {
  const storageKey = 'color-theme';
  const themes = { ocean: 'Ocean', lagoon: 'Lagoon', whisper: 'Whisper', moments: 'Moments' };
  const defaultTheme = 'ocean';

  function apply(theme) {
    if (theme === defaultTheme) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }

  const stored = localStorage.getItem(storageKey);
  const current = Object.hasOwn(themes, stored) ? stored : defaultTheme;
  apply(current);

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.querySelector('#theme-select');
    for (const [value, label] of Object.entries(themes)) select.add(new Option(label, value));
    select.value = current;
    select.addEventListener('change', () => {
      localStorage.setItem(storageKey, select.value);
      apply(select.value);
    });
  });
})();
