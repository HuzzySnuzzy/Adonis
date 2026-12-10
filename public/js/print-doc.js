'use strict';
/* Historie van de auto: "Met onderdelen" aan/uit (laadt de pagina opnieuw). */
(() => {
  const box = document.querySelector('[data-hist-parts]');
  if (!box) return;
  box.addEventListener('change', () => {
    const u = new URL(location.href);
    if (box.checked) u.searchParams.delete('onderdelen'); else u.searchParams.set('onderdelen', '0');
    location.href = u.toString();
  });
})();
