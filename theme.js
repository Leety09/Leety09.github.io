// Apply the saved preference before the first paint.
try {
  if (localStorage.getItem('theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch { /* Storage can be unavailable in a private browsing session. */ }

document.addEventListener('DOMContentLoaded', () => {
  const button = document.querySelector('.theme');
  if (!button) return;
  const root = document.documentElement;
  button.hidden = false;
  button.setAttribute('aria-pressed', root.dataset.theme === 'dark');
  button.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    button.setAttribute('aria-pressed', dark);
    try { localStorage.setItem('theme', root.dataset.theme); } catch { /* Use it for this page only. */ }
  });
});
