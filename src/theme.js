(() => {
  const storageKey = 'mental-omega-theme';
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  let chosenTheme;
  try {
    chosenTheme = localStorage.getItem(storageKey);
  } catch {
    // Retain the system default when browser storage is unavailable.
  }

  function updateTheme() {
    const theme = chosenTheme === 'dark' || chosenTheme === 'light'
      ? chosenTheme : preference.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    for (const button of document.querySelectorAll('[data-set-theme]')) {
      button.setAttribute('aria-pressed', String(button.dataset.setTheme === theme));
    }
  }

  updateTheme();
  preference.addEventListener('change', updateTheme);
  document.addEventListener('DOMContentLoaded', () => {
    updateTheme();
    for (const button of document.querySelectorAll('[data-set-theme]')) {
      button.addEventListener('click', () => {
        chosenTheme = button.dataset.setTheme;
        try {
          localStorage.setItem(storageKey, chosenTheme);
        } catch {
          // The theme still applies to the current page.
        }
        updateTheme();
      });
    }
  });
})();
