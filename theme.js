// Colour themes: BridgeFund's palette lives in :root, the others override it under
// :root[data-theme="..."] (styles.css). Loaded in <head> so the theme applies
// before first paint; the menu dropdown lists the themes below.
(() => {
  const storageKey = 'color-theme';
  const themes = { bridgefund: 'BridgeFund', dpg: 'DPG', tweakers: 'Tweakers' };
  const defaultTheme = 'bridgefund';

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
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
