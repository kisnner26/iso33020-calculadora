// Pequeñas animaciones compartidas.
export function animarNumeros(raiz, ms = 800) {
  const reducido = document.documentElement.dataset.anim !== 'completa' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  raiz.querySelectorAll('[data-cuenta]').forEach((n) => {
    const fin = +n.dataset.cuenta; if (reducido || !Number.isFinite(fin) || fin === 0) { n.textContent = n.dataset.cuenta; return; }
    const t0 = performance.now();
    const paso = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(fin * e); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  });
}
