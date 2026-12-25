// Loaded before the page is drawn, so that a saved theme doesn't flash.
try {
  const saved = localStorage.getItem('theme');
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
} catch {
  // Storage is blocked: follow the system theme.
}
