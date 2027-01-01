// DESTINO: dirección de la aplicación web de Google que guarda los contactos en la hoja de Kairos.
// Sin ella el formulario no guarda nada: avisa y ofrece seguir por WhatsApp. No publicar con esto vacío.
const DESTINO = 'https://script.google.com/macros/s/AKfycbzisQQVLZiEUhBsFwkkEbficZUEs53AqHOYKKBuvaccIaD6HEDo8lnQDNYplzdzhl58/exec';
const FIN_OFERTA = Date.parse('2027-01-16T00:00:00+01:00');
const $ = (id) => document.getElementById(id);

// El 16 de enero cambia el precio de las webs y se quitan los regalos.
if (Date.now() >= FIN_OFERTA) {
  $('precio-web').innerHTML = 'Desde 249&nbsp;€ <i>+ IVA, pago único</i>';
  $('regalos-web').remove();
}

// Demos: el botón del negocio y el móvil del centro van siempre a la par.
const rail = document.querySelector('.rail');
const slides = [...rail.querySelectorAll('.slide')];
const chips = [...document.querySelectorAll('.chip')];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let actual = -1;
let visible = false;
let tocado = false;

function reproducir() {
  slides.forEach((s, i) => {
    const v = s.querySelector('video');
    if (i === actual && visible && !quieto) v.play().catch(() => {});
    else v.pause();
  });
}
function elegir(i) {
  if (i === actual) return;
  actual = i;
  slides.forEach((s, k) => s.classList.toggle('on', k === i));
  chips.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
  $('abrir').href = slides[i].getAttribute('href');
  const { sector } = slides[i].dataset;
  $('quiero').href = 'https://wa.me/34641196065?text=' + encodeURIComponent(`Hola, quiero una web como la demo de ${slides[i].querySelector('b').textContent} (${sector.toLowerCase()})`);
  if (tocado) $('f-sector').value = sector;
  reproducir();
}
function centrado() {
  const medio = rail.scrollLeft + rail.clientWidth / 2;
  const lejos = (s) => Math.abs(s.offsetLeft - rail.offsetLeft + s.offsetWidth / 2 - medio);
  return slides.reduce((mejor, s, i) => (lejos(s) < lejos(slides[mejor]) ? i : mejor), 0);
}
function llevar(i) {
  const s = slides[i];
  rail.scrollTo({ left: s.offsetLeft - rail.offsetLeft + s.offsetWidth / 2 - rail.clientWidth / 2, behavior: quieto ? 'auto' : 'smooth' });
}
rail.addEventListener('scroll', () => elegir(centrado()), { passive: true });
chips.forEach((c, i) => c.addEventListener('click', () => llevar(i)));
// Tocar un móvil que está a un lado lo trae al centro; tocar el del centro abre la demo.
slides.forEach((s, i) => s.addEventListener('click', (e) => { if (i !== actual) { e.preventDefault(); llevar(i); } }));
// Cuando el vídeo del centro ya se mueve, se adelanta su demo y el vídeo siguiente: así abren al momento.
slides.forEach((s, i) => s.querySelector('video').addEventListener('playing', () => {
  const l = document.createElement('link');
  l.rel = 'prefetch';
  l.href = s.getAttribute('href');
  document.head.append(l);
  const sig = slides[i + 1]?.querySelector('video');
  if (sig && sig.preload === 'none') sig.preload = 'auto';
}, { once: true }));
new IntersectionObserver(([e]) => { visible = e.isIntersecting; reproducir(); }, { threshold: 0.1 }).observe(rail);
elegir(0);
tocado = true; // Desde aquí, el tipo de negocio elegido pasa también al formulario.

// Formulario
const form = $('form');
const aviso = $('status');
const valido = {
  nombre: (v) => v.length > 1,
  correo: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
  telefono: (v) => /^\+?\d{9,15}$/.test(v.replace(/[\s().-]/g, '')),
};
const falta = { nombre: 'Escribe tu nombre.', correo: 'Revisa el correo.', telefono: 'Revisa el teléfono.' };

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  aviso.textContent = '';
  const datos = new URLSearchParams(new FormData(form));
  let primero = null;
  for (const n of Object.keys(valido)) {
    const mal = !valido[n]((datos.get(n) || '').trim());
    form.elements[n].setAttribute('aria-invalid', String(mal));
    if (mal && !primero) primero = n;
  }
  if (primero) { aviso.textContent = falta[primero]; form.elements[primero].focus(); return; }

  const boton = form.querySelector('button');
  boton.disabled = true;
  boton.textContent = 'Enviando…';
  try {
    if (!DESTINO) throw new Error('Falta DESTINO');
    const r = await fetch(DESTINO, { method: 'POST', body: datos, credentials: 'omit' });
    if (!(await r.json()).ok) throw new Error('No guardado');
    form.hidden = true;
    document.dispatchEvent(new Event('kairos:lead'));
    $('done').hidden = false;
    $('done').focus();
  } catch {
    const texto = `Hola, soy ${datos.get('nombre')} y quiero la guía gratis`;
    aviso.innerHTML = 'No se ha podido enviar. <a target="_blank" rel="noopener">Pídelo por WhatsApp</a>';
    aviso.querySelector('a').href = 'https://wa.me/34641196065?text=' + encodeURIComponent(texto);
  } finally {
    boton.disabled = false;
    boton.textContent = 'Enviarme la guía';
  }
});
