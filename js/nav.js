// Tools menu: close it on outside click or Escape.
(function () {
  const menu = document.querySelector('.nav-tools');
  if (!menu) return;
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
})();
