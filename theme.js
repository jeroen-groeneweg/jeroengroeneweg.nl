// Colour themes: the default palette lives in :root, alternatives in
// :root[data-theme="..."] (styles.css). Loaded in <head> so a saved theme
// applies before first paint; the menu button cycles through the list.
(() => {
  const storageKey = 'color-theme';
  const themes = ['ocean', 'ember'];
  const labels = { ocean: 'Ocean', ember: 'Ember' };

  function apply(theme) {
    if (theme === 'ocean') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }

  let current = themes.includes(localStorage.getItem(storageKey)) ? localStorage.getItem(storageKey) : 'ocean';
  apply(current);

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    const label = button.querySelector('span');
    label.textContent = labels[current];
    button.addEventListener('click', () => {
      current = themes[(themes.indexOf(current) + 1) % themes.length];
      localStorage.setItem(storageKey, current);
      apply(current);
      label.textContent = labels[current];
    });
  });
})();
