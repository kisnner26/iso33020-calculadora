import { ATRIBUTOS, ESCALA, atributo } from '../modelo.js';

const k = (accion, texto, clase = '', extra = '') => `<button type="button" class="tecla ${clase}" data-accion="${accion}" ${extra}><span class="t">${texto}</span></button>`;

export class TecladoIso extends HTMLElement {
  constructor() { super(); this.shift = false; this.alpha = false; this.sel = '1.1'; this.ratings = {}; }
  connectedCallback() {
    const attrs = ATRIBUTOS.map((a) => `<button type="button" class="tecla attr" data-accion="attr:${a.id}" aria-label="Atributo PA ${a.id} ${a.nombre}"><i class="mini" data-mini></i><span class="t">${a.id}</span></button>`).join('');
    this.innerHTML = `
      <div class="fila f1">${k('proc', 'PROC', '', 'aria-label="Ir a la pantalla Proceso"')}<div class="titulo-iso"><span></span><b>ISO 33020</b><span></span></div>${k('off', 'OFF', 'chica', 'aria-label="Borrar la sesión (pulsar dos veces)"')}${k('on', 'ON', 'chica', 'aria-label="Reencender la pantalla"')}</div>
      <div class="fila f2">${k('shift', 'SHIFT', 'shift', 'aria-pressed="false"')}${k('alpha', 'ALPHA', 'alpha', 'aria-pressed="false"')}${k('prev', '◀', 'flecha', 'aria-label="Atributo anterior"')}${k('next', '▶', 'flecha', 'aria-label="Atributo siguiente"')}${k('modo', 'MODE', '', 'aria-label="Cambiar modo de la pantalla"')}</div>
      <div class="fila f3">${attrs}${k('ayuda', '?', 'ayuda', 'aria-label="Atajos de teclado"')}</div>
      <div class="fila f4">${ESCALA.map((e) => `<button type="button" class="tecla oscura letra" data-accion="letra:${e.letra}" data-letra="${e.letra}"><span class="t">${e.letra}</span></button>`).join('')}${k('del', 'DEL', 'oscura rojo', 'aria-label="Quitar la calificación del atributo"')}</div>
      <div class="fila f5">${k('evid', 'EVID', '', 'aria-label="Adjuntar evidencia"')}${k('just', 'JUST', '', 'aria-label="Escribir justificación"')}${k('ac', 'AC', 'rojo', 'aria-label="Limpiar el atributo"')}${k('igual', '=', 'verde', 'aria-label="Calcular nivel"')}</div>`;
    this.addEventListener('click', (e) => {
      const b = e.target.closest('.tecla'); if (!b) return;
      this.pulsar(b.dataset.accion, true);
    });
    this.actualizar({});
  }
  actualizar({ ratings, seleccion } = {}) {
    if (ratings) this.ratings = ratings;
    if (seleccion) this.sel = seleccion;
    this.querySelectorAll('.attr').forEach((b) => {
      const id = b.dataset.accion.slice(5), l = this.ratings[id] || '';
      const m = b.querySelector('[data-mini]'); m.textContent = l; m.dataset.l = l;
      b.classList.toggle('sel', id === this.sel);
      b.setAttribute('aria-current', id === this.sel ? 'true' : 'false');
    });
    const a = atributo(this.sel);
    this.querySelectorAll('.letra').forEach((b) => {
      const e = ESCALA.find((x) => x.letra === b.dataset.letra);
      b.setAttribute('aria-label', `Calificar PA ${this.sel} como ${e.nombre}`);
      b.classList.toggle('activa', this.ratings[this.sel] === e.letra);
    });
    this.querySelector('.shift').setAttribute('aria-pressed', String(this.shift));
    this.querySelector('.alpha').setAttribute('aria-pressed', String(this.alpha));
    this.querySelector('.shift').classList.toggle('on', this.shift);
    this.querySelector('.alpha').classList.toggle('on', this.alpha);
    void a;
  }
  /** Anima la tecla; si emitir, avisa a quien escuche. Se usa tanto con ratón como con teclado físico. */
  pulsar(accion, emitir = false) {
    const b = this.querySelector(`[data-accion="${accion}"]`);
    if (b) { b.classList.add('pulsada'); setTimeout(() => b.classList.remove('pulsada'), 90); }
    if (!emitir) return;
    if (accion === 'shift') { this.shift = !this.shift; this.alpha = false; this.actualizar({}); this.emitir(accion); return; }
    if (accion === 'alpha') { this.alpha = !this.alpha; this.shift = false; this.actualizar({}); this.emitir(accion); return; }
    this.emitir(accion);
    this.shift = false; this.alpha = false; this.actualizar({});
  }
  emitir(accion) { this.dispatchEvent(new CustomEvent('tecla', { detail: { accion, shift: this.shift, alpha: this.alpha }, bubbles: true })); }
  get modificadores() { return this.shift ? 'SHIFT' : this.alpha ? 'ALPHA' : ''; }
}
customElements.define('teclado-iso', TecladoIso);
