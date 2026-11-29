import { NIVELES, ATRIBUTOS } from '../modelo.js';
import { radarSVG } from './radar.js';

const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', E: 'adefg', r: 'eg', J: 'bcde', '-': 'g', ' ': '' };

function poligonos(w, h) {
  const t = h * 0.13;
  const hor = (y) => [[t * .5, y + t / 2], [t, y], [w - t, y], [w - t * .5, y + t / 2], [w - t, y + t], [t, y + t]];
  const ver = (x, y0, y1) => [[x + t / 2, y0], [x + t, y0 + t / 2], [x + t, y1 - t / 2], [x + t / 2, y1], [x, y1 - t / 2], [x, y0 + t / 2]];
  const m = h / 2;
  return {
    a: hor(0), g: hor(m - t / 2), d: hor(h - t),
    f: ver(0, t * .7, m + t * .1), b: ver(w - t, t * .7, m + t * .1),
    e: ver(0, m - t * .1, h - t * .7), c: ver(w - t, m - t * .1, h - t * .7),
  };
}

/** Texto en siete segmentos como SVG. Segmentos apagados visibles en tenue. */
export function sieteSegmentos(texto, { alto = 64, ancho = 36, sep = 10 } = {}) {
  const P = poligonos(ancho, alto);
  const chars = [...String(texto)];
  const total = chars.length * ancho + (chars.length - 1) * sep;
  const g = chars.map((ch, i) => {
    const on = SEG[ch] ?? '';
    const x = i * (ancho + sep);
    const pts = Object.entries(P).map(([k, p]) => `<polygon class="${on.includes(k) ? 'seg on' : 'seg'}" points="${p.map((q) => q.join(',')).join(' ')}"/>`).join('');
    return `<g transform="translate(${x} 0)">${pts}</g>`;
  }).join('');
  return `<svg class="siete" viewBox="0 0 ${total} ${alto}" width="${total}" height="${alto}" aria-hidden="true">${g}</svg>`;
}

const MODOS = ['NIVEL', 'RADAR', 'CI', 'SPRINT'];

function sparkline(serie, { w = 300, h = 70 } = {}) {
  if (!serie?.length) return `<div class="lcd-vacio">sin datos</div>`;
  const max = Math.max(...serie.map((s) => s.dur || 1)), min = Math.min(...serie.map((s) => s.dur || 0));
  const X = (i) => 4 + (i * (w - 8)) / Math.max(1, serie.length - 1);
  const Y = (v) => h - 6 - ((v - min) / Math.max(1, max - min)) * (h - 14);
  const pts = serie.map((s, i) => `${X(i)},${Y(s.dur || 0)}`).join(' ');
  const fallos = serie.map((s, i) => (s.ok ? '' : `<circle cx="${X(i)}" cy="${Y(s.dur || 0)}" r="3" fill="#b2332f"/>`)).join('');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3" stroke-linejoin="round"/>${fallos}</svg>`;
}

function burnup(sprint, { w = 300, h = 80 } = {}) {
  if (!sprint?.serie?.length) return `<div class="lcd-vacio">sin datos</div>`;
  const s = sprint.serie, max = Math.max(sprint.total, ...s.map((x) => x.n), 1);
  const X = (i) => 4 + (i * (w - 8)) / Math.max(1, s.length - 1);
  const Y = (v) => h - 6 - (v / max) * (h - 12);
  const pts = s.map((x, i) => `${X(i)},${Y(x.n)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true"><line x1="4" x2="${w - 4}" y1="${Y(sprint.total)}" y2="${Y(sprint.total)}" stroke="currentColor" stroke-opacity=".4" stroke-dasharray="2 4"/><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
}

export class LcdPantalla extends HTMLElement {
  constructor() {
    super();
    this.modo = 0; this.d = { ratings: {}, nivel: 0, seleccion: '1.1' }; this.sombra = null; this.msg = null; this.mods = '';
  }
  connectedCallback() {
    this.setAttribute('role', 'group'); this.setAttribute('aria-label', 'Pantalla de la calculadora');
    this.innerHTML = '<div class="lcd-marco"><div class="lcd-rejilla"></div><div class="lcd-zona"></div><div class="lcd-brillo"></div></div><div class="lcd-vivo sr" aria-live="polite"></div>';
    this.zona = this.querySelector('.lcd-zona');
    this.render();
  }
  set datos(d) { this.d = { ...this.d, ...d }; if (!this.sombra) this.render(); }
  set modificadores(m) { this.mods = m; this.render(); }
  rotarModo() { this.modo = (this.modo + 1) % MODOS.length; this.render(); this.animarTrazo(); return MODOS[this.modo]; }
  get nombreModo() { return MODOS[this.modo]; }
  mensaje(texto, ms = 3000) { this.msg = texto; this.render(); clearTimeout(this._tm); this._tm = setTimeout(() => { this.msg = null; this.render(); }, ms); }
  animarTrazo() {
    const p = this.querySelector('.radar-datos');
    p?.animate?.([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 700, easing: 'ease-out' });
  }
  anunciar(t) { const r = this.querySelector('.lcd-vivo'); if (r) r.textContent = t; }

  /** Encendido: parpadeo 8888 y luego valores. */
  async encender() {
    this.sombra = '8'; this.render();
    await new Promise((r) => setTimeout(r, 380));
    this.sombra = ' '; this.render();
    await new Promise((r) => setTimeout(r, 140));
    this.sombra = '8'; this.render();
    await new Promise((r) => setTimeout(r, 260));
    this.sombra = null; this.render();
  }
  /** Cálculo estilo calculadora: se van sumando los 9 atributos (N=0, P=1, L=2, F=3), la cinta muestra la operación y al final cae el nivel. */
  async calcular(nivel, subio) {
    this.modo = 0; this.classList.add('calculando');
    const PTS = { N: 0, P: 1, L: 2, F: 3 }, ratings = this.d.ratings || {};
    const reducido = document.documentElement.dataset.anim === 'ninguna' || matchMedia('(prefers-reduced-motion: reduce)').matches, paso = reducido ? 0 : 150;
    const hechos = []; let suma = 0;
    for (const a of ATRIBUTOS) {
      const l = ratings[a.id] || null, v = PTS[l] ?? 0; suma += v; hechos.push({ id: a.id, l, v });
      this.anim = { hechos: [...hechos], suma, id: a.id, l, v, igual: false }; this.render();
      this.dispatchEvent(new CustomEvent('tic', { detail: { v } }));
      if (paso) await new Promise((r) => setTimeout(r, paso));
    }
    this.anim = { hechos, suma, id: null, igual: true }; this.render();
    if (paso) await new Promise((r) => setTimeout(r, 420));
    this.anim = null; this.classList.remove('calculando'); this.render();
    const dig = this.querySelector('.nivel-num');
    dig?.animate?.([{ transform: 'translateY(-16px) scale(.9)', opacity: .2 }, { transform: 'translateY(5px)', opacity: 1 }, { transform: 'translateY(0)' }], { duration: 460, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
    if (subio) { this.classList.add('barrido'); setTimeout(() => this.classList.remove('barrido'), 900); }
    this.anunciar(`Nivel ${nivel}: ${NIVELES[nivel].nombre}`);
  }
  /** Muestra Err J y señala el atributo. */
  error(id) {
    this.errId = id; this.sombra = null; this.modo = 0; this._err = true; this.render();
    clearTimeout(this._te); this._te = setTimeout(() => { this._err = false; this.render(); }, 2600);
    this.anunciar(`Error: falta justificación en PA ${id}`);
  }

  render() {
    const { ratings = {}, nivel = 0, seleccion } = this.d;
    const modo = MODOS[this.modo];
    let centro = '';
    if (this.anim) {
      const an = this.anim, plano = an.hechos.map((h) => h.v).join(' + '), cinta = plano.length > 26 ? '… ' + plano.slice(-24) : plano;
      centro = `<div class="lcd-calc"><div class="calc-cinta mono" aria-hidden="true"><span class="sig">Σ</span><span class="cinta-txt">${cinta}${an.igual ? ' =' : ' +'}</span></div>
        <div class="calc-suma"><span>${sieteSegmentos(String(an.suma).padStart(2, ' '), { alto: 90, ancho: 50 })}</span><div class="calc-act mono">${an.igual ? 'RESULTADO' : `PA ${an.id}<b data-l="${an.l || ''}">${an.l || '·'}</b>`}</div></div>
        <div class="barra9">${ATRIBUTOS.map((a, i) => { const h = an.hechos[i]; return `<span class="seg9 ${h ? 'hecho' : ''} ${an.id === a.id ? 'sel' : ''}" data-l="${h?.l || ''}"><i>${h ? (h.l || '·') : ''}</i><small>${a.id}</small></span>`; }).join('')}</div></div>`;
    } else if (this._err) {
      centro = `<div class="lcd-centro">${sieteSegmentos('Err J', { alto: 70, ancho: 38 })}<p class="lcd-nota">falta justificación en PA ${this.errId || seleccion}</p></div>`;
    } else if (modo === 'NIVEL') {
      const dig = this.sombra ?? String(nivel);
      const barra = ATRIBUTOS.map((a) => `<span class="seg9 ${a.id === seleccion ? 'sel' : ''}" data-l="${ratings[a.id] || ''}"><i>${ratings[a.id] || '·'}</i><small>${a.id}</small></span>`).join('');
      centro = `<div class="lcd-nivel"><span class="nivel-num">${sieteSegmentos(dig, { alto: 104, ancho: 58 })}</span>
        <div class="nivel-info"><small>NIVEL</small><b>${NIVELES[nivel].nombre}</b></div></div><div class="barra9">${barra}</div>`;
    } else if (modo === 'RADAR') {
      centro = `<div class="lcd-centro">${radarSVG(ratings, { tam: 190 })}</div>`;
    } else if (modo === 'CI') {
      const ci = this.d.ci;
      const val = ci && Number.isFinite(ci.tasa) ? String(Math.round(ci.tasa)) : '--';
      centro = `<div class="lcd-ci"><div class="ci-num">${sieteSegmentos(val.padStart(2, ' '), { alto: 70, ancho: 38 })}<span class="pct">%</span></div>
        <div class="ci-graf">${sparkline(ci?.serie)}<small>últimos ${ci?.serie?.length || 0} runs de ci.yml</small></div></div>`;
    } else {
      const s = this.d.sprint;
      const val = s ? `${s.cerradas}/${s.total}` : '--';
      centro = `<div class="lcd-ci"><div class="ci-num">${sieteSegmentos(val.replace('/', '-').padStart(2, ' '), { alto: 56, ancho: 30, sep: 8 })}</div>
        <div class="ci-graf">${burnup(s)}<small>burnup de Sprint 03 · tareas cerradas</small></div></div>`;
    }
    const ind = (this.anim ? ['CALC'] : MODOS).map((m) => `<span class="ind ${m === modo || this.anim ? 'on' : ''}">${m}</span>`).join('');
    if (!this.zona) return;
    this.zona.innerHTML = `<div class="lcd-cabecera"><span class="ind on">PA ${seleccion || ''}</span>${this.mods ? `<span class="ind on">${this.mods}</span>` : ''}<span class="lcd-sep"></span>${ind}</div>
      ${centro}
      <div class="lcd-pie">${this.msg ? this.msg : ''}</div>`;
  }
}
customElements.define('lcd-pantalla', LcdPantalla);
