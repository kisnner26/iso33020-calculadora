// Píldoras "en vivo" de la barra de estado: GitHub y ClickUp.
const rel = new Intl.RelativeTimeFormat('es', { numeric: 'always', style: 'short' });
export function hace(ms) {
  if (!ms) return 'sin datos';
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return rel.format(-s, 'second');
  if (s < 3600) return rel.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return rel.format(-Math.round(s / 3600), 'hour');
  return rel.format(-Math.round(s / 86400), 'day');
}
const hhmm = (ms) => new Date(ms).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });

/** fuentes: [{ id, nombre, fuente: {estado, suscribir}, detalle(): html }] */
export function iniciarVivo(contenedor, fuentes) {
  contenedor.innerHTML = fuentes.map((f) => `<button type="button" class="pildora" data-f="${f.id}" aria-haspopup="dialog" aria-expanded="false"><i class="punto" data-e="cargando"></i><span class="n">${f.nombre}</span> <span class="h"></span></button>`).join('') + '<div class="popover" hidden role="dialog" aria-label="Detalle de datos en vivo"></div>';
  const pop = contenedor.querySelector('.popover');
  let abierta = null;

  function estadoVisual(f) {
    const s = f.fuente.estado;
    if (f.texto) return { e: s.estado, t: f.texto(s) };
    if (s.estado === 'pausa') return { e: 'cache', t: `en pausa hasta ${hhmm(s.pausaHasta)}` };
    if (s.estado === 'error') return { e: 'error', t: 'sin conexión' };
    if (s.estado === 'cache') return { e: 'cache', t: hace(s.ultima) };
    if (s.estado === 'cargando') return { e: 'cargando', t: '…' };
    return { e: 'vivo', t: hace(s.ultima) };
  }
  function pintar(latir) {
    for (const f of fuentes) {
      const b = contenedor.querySelector(`[data-f="${f.id}"]`), v = estadoVisual(f);
      const p = b.querySelector('.punto');
      p.dataset.e = v.e; b.querySelector('.h').textContent = v.t;
      b.setAttribute('aria-description', v.e === 'vivo' ? 'en vivo' : v.e === 'cache' ? 'usando caché' : v.e === 'error' ? 'con error' : 'cargando');
      if (latir === f.id && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        p.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.9)' }, { transform: 'scale(1)' }], { duration: 650, easing: 'ease-out' });
      }
    }
    if (abierta) { pop.innerHTML = fuentes.find((f) => f.id === abierta).detalle(); }
  }
  fuentes.forEach((f) => f.fuente.suscribir(() => pintar(f.id)));
  setInterval(() => pintar(), 5000);
  const cerrar = () => {
    contenedor.querySelector(`[data-f="${abierta}"]`)?.setAttribute('aria-expanded', 'false');
    abierta = null;
    pop.hidden = true;
  };
  contenedor.addEventListener('click', (e) => {
    const b = e.target.closest('.pildora');
    if (!b) return;
    const id = b.dataset.f;
    if (abierta === id) { cerrar(); return; }
    cerrar();
    abierta = id;
    b.setAttribute('aria-expanded', 'true');
    pop.innerHTML = fuentes.find((f) => f.id === id).detalle(); pop.hidden = false;
    const r = b.getBoundingClientRect();
    pop.style.right = Math.max(8, innerWidth - r.right - 10) + 'px';
  });
  document.addEventListener('pointerdown', (e) => { if (abierta && !contenedor.contains(e.target)) cerrar(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierta) cerrar(); });
  pintar();
}
