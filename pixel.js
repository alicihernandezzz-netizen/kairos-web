// Píxel de Meta, solo con permiso de quien visita.
// Mientras PIXEL esté vacío no se carga nada ni sale el aviso de cookies.
(() => {
  const PIXEL = '1558959886072772';
  if (!/^\d+$/.test(PIXEL)) return;

  const CLAVE = 'kairos-cookies';
  const CADUCA = 180 * 24 * 60 * 60 * 1000; // A los seis meses se vuelve a preguntar.
  let activo = false;

  function leer() {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE));
      return g && Date.now() - g.fecha < CADUCA ? g.si : null;
    } catch { return null; }
  }
  function guardar(si) {
    try { localStorage.setItem(CLAVE, JSON.stringify({ si, fecha: Date.now() })); } catch { /* sin almacenamiento, se pregunta cada vez */ }
  }

  function activar() {
    if (activo) return;
    activo = true;
    if (!window.fbq) {
      const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      window._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.append(s);
    }
    fbq('consent', 'grant');
    fbq('set', 'autoConfig', false, PIXEL); // Solo los avisos de abajo, nada automático.
    fbq('init', PIXEL);
    fbq('track', 'PageView');
  }
  function retirar() {
    if (activo) fbq('consent', 'revoke');
    activo = false;
    for (const c of ['_fbp', '_fbc']) {
      for (const d of ['', '; domain=.' + location.hostname, '; domain=.' + location.hostname.split('.').slice(-2).join('.')]) {
        document.cookie = `${c}=; max-age=0; path=/${d}`;
      }
    }
  }

  function preguntar() {
    if (document.getElementById('cookies')) return;
    const caja = document.createElement('section');
    caja.id = 'cookies';
    caja.setAttribute('aria-label', 'Cookies');
    caja.innerHTML = `<style>
      #cookies{position:fixed;z-index:99;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));max-width:460px;margin:auto;padding:16px;border-radius:16px;background:#07181a;color:#eafffb;border:1px solid rgba(45,212,191,.45);font:400 15px/1.45 Inter,system-ui,sans-serif;box-shadow:0 8px 40px rgba(0,0,0,.7)}
      #cookies p{margin:0 0 12px;color:#eafffb}
      #cookies a{color:#2dd4bf;text-decoration:underline}
      #cookies div{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      #cookies button{min-height:44px;border:1px solid #2dd4bf;border-radius:10px;background:#0d2b2c;color:#eafffb;font:600 15px system-ui,sans-serif;cursor:pointer}
      #cookies button:focus-visible{outline:3px solid #fff;outline-offset:2px}
    </style>
    <p>¿Nos dejas usar cookies de Meta? Sirven para saber si nuestros anuncios funcionan y enseñártelos en Instagram y Facebook. <a href="condiciones.html#cookies-info">Más información</a></p>
    <div><button type="button" data-si="0">Rechazar</button><button type="button" data-si="1">Aceptar</button></div>`;
    caja.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const si = b.dataset.si === '1';
      guardar(si);
      caja.remove();
      if (si) activar(); else retirar();
    });
    document.body.append(caja);
  }

  // Lead: alguien deja sus datos. Contact: alguien pulsa un botón de WhatsApp. No se envían datos personales.
  document.addEventListener('kairos:lead', () => { if (activo) fbq('track', 'Lead'); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="wa.me/"]');
    if (a && activo) fbq('track', 'Contact');
    if (e.target.closest('[data-cookies]')) preguntar();
  });
  for (const el of document.querySelectorAll('[data-pixel]')) el.hidden = false;

  const si = leer();
  if (si === null) preguntar();
  else if (si) activar();
})();
