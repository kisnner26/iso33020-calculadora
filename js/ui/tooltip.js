// Tooltips propios con retardo de 300 ms. Se activan con data-tip.
let el, temporizador;
export function iniciarTooltips() {
  el = document.createElement('div'); el.className = 'tip'; el.setAttribute('role', 'tooltip');
  document.body.append(el);
  const ocultar = () => { clearTimeout(temporizador); el.classList.remove('visible'); };
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest?.('[data-tip]');
    if (!t) return;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      el.textContent = t.dataset.tip;
      const r = t.getBoundingClientRect();
      el.style.left = Math.max(8, Math.min(innerWidth - 290, r.left + r.width / 2 - 60)) + 'px';
      el.style.top = (r.bottom + 6 > innerHeight - 40 ? r.top - 32 : r.bottom + 6) + 'px';
      el.classList.add('visible');
    }, 300);
  });
  document.addEventListener('pointerout', (e) => { if (e.target.closest?.('[data-tip]')) ocultar(); });
  document.addEventListener('pointerdown', ocultar);
}
