(() => {
  const storageKey = 'mental-omega-theme';
  const preference = window.matchMedia('(prefers-color-scheme: dark)');
  let chosenTheme;
  const scanKey = 'mental-omega-scanlines';
  let scans = true;
  try {
    chosenTheme = localStorage.getItem(storageKey);
    scans = localStorage.getItem(scanKey) !== 'off';
  } catch {
    // Retain the system default when browser storage is unavailable.
  }

  function updateTheme() {
    document.documentElement.dataset.scanlines = scans ? 'on' : 'off';
    document.querySelector('#scanlines')?.setAttribute('aria-pressed', String(scans));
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
    document.querySelector('#scanlines').addEventListener('click', () => {
      scans = !scans;
      updateTheme();
      try {
        localStorage.setItem(scanKey, document.documentElement.dataset.scanlines);
      } catch {
        // Keep the setting for this session.
      }
    });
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
