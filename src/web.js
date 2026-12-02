'use strict';

/* =========================================================
   Versión web / móvil (app instalable en Android y iPhone)
   - En la app de escritorio no hace nada.
   - Guarda la app en el móvil para que abra rápido y sin conexión.
   - Cuando se publica una versión nueva, se instala sola y se recarga.
   ========================================================= */
(() => {
  if (typeof window.api !== 'undefined') return; // escritorio (Electron)
  document.documentElement.classList.add('es-web');

  fetch('version.json', { cache: 'no-store' })
    .then((r) => r.json())
    .then((v) => {
      const el = document.getElementById('appVersion');
      if (el) el.textContent = 'Versión ' + v.version + ' · web';
    })
    .catch(() => {});

  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;

  const habiaVersion = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register('sw.js')
    .then((reg) => {
      const comprobar = () => reg.update().catch(() => {});
      // Al volver a abrir la app (o cada 30 min) mira si hay versión nueva
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') comprobar();
      });
      setInterval(comprobar, 30 * 60 * 1000);
    })
    .catch((e) => console.warn('Sin modo app', e));

  // Versión nueva instalada: recargar (sin interrumpir si se está escribiendo)
  let pendiente = false;
  const ocupado = () => {
    const a = document.activeElement;
    return (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || !!document.querySelector('.modal-bg');
  };
  const recargar = () => {
    if (!pendiente) return;
    if (document.visibilityState === 'hidden' || !ocupado()) location.reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habiaVersion || pendiente) return;
    pendiente = true;
    if (typeof toast === 'function') toast('⬆️ Nueva versión de LaProductora. Se actualiza en un momento…');
    setTimeout(recargar, 2500);
    document.addEventListener('focusout', () => setTimeout(recargar, 1500));
    document.addEventListener('visibilitychange', recargar);
  });
})();
