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

  // Versión de este código (la pone scripts/build-web.js al publicar)
  const ESTA_VERSION = '__APP_VERSION__';
  const el = document.getElementById('appVersion');
  if (el && !ESTA_VERSION.startsWith('__')) el.textContent = 'Versión ' + ESTA_VERSION + ' · web';

  // Si en internet hay una versión más nueva que la que se está usando, forzar la actualización
  let forzando = false;
  async function comprobarVersion() {
    if (forzando || ESTA_VERSION.startsWith('__')) return;
    try {
      const v = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json());
      if (!v.version || v.version === ESTA_VERSION) return;
      forzando = true;
      if (typeof toast === 'function') toast('⬆️ Actualizando LaProductora a la versión ' + v.version + '…');
      const reg = 'serviceWorker' in navigator && (await navigator.serviceWorker.getRegistration());
      if (reg) await reg.update().catch(() => {});
      // si en unos segundos no se ha recargado sola, borrar la copia guardada y recargar
      setTimeout(async () => {
        try {
          if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
          if (reg) await reg.unregister();
        } catch (_) {}
        location.replace('./?v=' + encodeURIComponent(v.version));
      }, 6000);
    } catch (_) {
      /* sin conexión: seguir con la versión guardada */
    }
  }
  setTimeout(comprobarVersion, 3000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') comprobarVersion();
  });

  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;

  const habiaVersion = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register('sw.js', { updateViaCache: 'none' })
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
