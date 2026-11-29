import { store } from '../store.js';
import { ATRIBUTOS, ESCALA, NIVELES, atributo, idsAtributos, letraInfo } from '../modelo.js';
import { nivelAlcanzado, sinJustificacion, MIN_JUSTIFICACION } from '../calculo.js';
import '../ui/lcd.js';
import '../ui/teclado.js';
import { toast } from '../ui/toast.js';
import { clic } from '../ui/sonido.js';
import { ir } from '../main.js';
import { datosLcd } from '../evidencia.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function montar(el) {
  el.innerHTML = `
  <div class="calc-layout">
    <div class="chasis"><div class="chasis-marca"><span>Verificación</span><span>6.4.9</span></div><lcd-pantalla></lcd-pantalla><teclado-iso></teclado-iso></div>
    <div class="contexto" id="contexto"></div>
  </div>
  <dialog class="ayuda" id="ayuda"><h2>Atajos de teclado</h2><dl>
    <dt><kbd>1</kbd>–<kbd>9</kbd></dt><dd>Elegir atributo</dd><dt><kbd>N</kbd> <kbd>P</kbd> <kbd>L</kbd> <kbd>F</kbd></dt><dd>Calificar el atributo</dd>
    <dt><kbd>Enter</kbd></dt><dd>Calcular nivel (=)</dd><dt><kbd>Backspace</kbd></dt><dd>Quitar la calificación (DEL)</dd><dt><kbd>Esc</kbd></dt><dd>Limpiar el atributo (AC)</dd>
    <dt><kbd>M</kbd></dt><dd>Cambiar modo de la pantalla</dd><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Atributo anterior o siguiente</dd>
    <dt><kbd>J</kbd></dt><dd>Escribir la justificación</dd><dt><kbd>⌘Z</kbd> <kbd>⌘⇧Z</kbd></dt><dd>Deshacer y rehacer</dd>
    <dt><kbd>⌘K</kbd></dt><dd>Paleta de comandos</dd><dt><kbd>⌘1</kbd>–<kbd>⌘5</kbd></dt><dd>Cambiar de pantalla</dd><dt><kbd>?</kbd></dt><dd>Esta ayuda</dd>
  </dl></dialog>`;
  const lcd = el.querySelector('lcd-pantalla');
  const tec = el.querySelector('teclado-iso');
  const ctx = el.querySelector('#contexto');
  const ayuda = el.querySelector('#ayuda');
  let nivelPrevio = nivelAlcanzado(store.get().ratings).nivel;
  let ultimaSel = null;
  let offArmado = 0;

  const vivos = () => datosLcd();

  function actualizarLcd() {
    const e = store.get();
    lcd.datos = { ratings: e.ratings, nivel: nivelAlcanzado(e.ratings).nivel, seleccion: e.seleccion, ...vivos() };
    tec.actualizar({ ratings: e.ratings, seleccion: e.seleccion });
  }

  function pintarPanel() {
    const e = store.get(), a = atributo(e.seleccion), l = e.ratings[a.id] || '';
    const j = e.justificaciones[a.id] || '';
    const info = l ? letraInfo(l) : null;
    ctx.innerHTML = `
      <div class="ctx-cab"><span class="pa">PA ${a.id}</span><h2>${esc(a.nombre)}</h2>
        <span class="nv">nivel ${a.nivel} · ${NIVELES[a.nivel].nombre}</span>
        <span class="letra-actual" data-l="${l}" aria-label="${info ? info.nombre : 'Sin calificar'}">${l || '·'}</span></div>
      <section aria-labelledby="h-preg"><h3 id="h-preg" class="sr">Preguntas guía</h3><div class="preguntas" id="preguntas" tabindex="-1">
        ${a.preguntas.map((p, i) => `<article class="pregunta" data-i="${i}"><h3>${esc(p.texto)}</h3>
          <div class="esperada">Evidencia esperada: ${esc(p.evidenciaEsperada)}</div>
          <span class="fuente">${esc(p.fuente)}</span><div class="evid-slot" data-metrica="${p.metrica || ''}"></div></article>`).join('')}
      </div></section>
      <div class="sugerida-slot"></div>
      <section class="just"><label for="just"><span>Justificación (obligatoria, mínimo ${MIN_JUSTIFICACION} caracteres)</span><span class="contador" id="contador"></span></label>
        <textarea id="just" placeholder="Qué evidencia observable respalda esta letra.">${esc(j)}</textarea></section>
      <section id="evid-adjuntas" tabindex="-1"></section>`;
    const ta = ctx.querySelector('#just');
    const cont = ctx.querySelector('#contador');
    const cuenta = () => { const n = ta.value.trim().length; cont.textContent = `${n}/${MIN_JUSTIFICACION}`; cont.classList.toggle('falta', n < MIN_JUSTIFICACION); };
    cuenta();
    ta.addEventListener('input', () => { cuenta(); ta.classList.remove('invalida'); store.mutar((s) => { s.justificaciones[a.id] = ta.value; }, { historia: false }); });
    ta.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') ta.blur(); });
    el.dispatchEvent(new CustomEvent('panel', { detail: { id: a.id, ctx }, bubbles: true }));
  }

  function seleccionar(id) {
    if (!idsAtributos.includes(id)) return;
    store.mutar((s) => { s.seleccion = id; }, { historia: false });
  }
  function mover(d) {
    const i = idsAtributos.indexOf(store.get().seleccion);
    seleccionar(idsAtributos[(i + d + idsAtributos.length) % idsAtributos.length]);
  }

  async function calcular() {
    const e = store.get();
    const falta = sinJustificacion(e.ratings, e.justificaciones)[0];
    if (falta) {
      seleccionar(falta); lcd.error(falta);
      const ta = ctx.querySelector('#just'); ta?.classList.add('invalida'); ta?.focus();
      return;
    }
    const { nivel, razon } = nivelAlcanzado(e.ratings);
    await lcd.calcular(nivel, nivel > nivelPrevio);
    if (razon) lcd.mensaje(razon, 5000);
    nivelPrevio = nivel;
  }

  function manejar(accion, mods = {}) {
    const e = store.get(), sel = e.seleccion;
    if (accion.startsWith('attr:')) {
      const id = accion.slice(5);
      seleccionar(id);
      if (mods.shift) { setTimeout(() => ctx.querySelector('#preguntas')?.focus(), 0); lcd.mensaje(`Preguntas de PA ${id}`); }
    } else if (accion.startsWith('letra:')) {
      const l = accion.slice(6);
      if (mods.alpha) { const i = letraInfo(l); lcd.mensaje(`${l} ${i.nombre} · ${i.rango}`, 4000); }
      else store.mutar((s) => { s.ratings[sel] = l; });
    } else switch (accion) {
      case 'del': store.mutar((s) => { delete s.ratings[sel]; }); break;
      case 'ac': store.mutar((s) => { delete s.ratings[sel]; delete s.justificaciones[sel]; delete s.evidencias[sel]; }); break;
      case 'igual': calcular(); break;
      case 'modo': { const m = lcd.rotarModo(); lcd.anunciar(`Modo ${m}`); break; }
      case 'prev': mover(-1); break;
      case 'next': mover(1); break;
      case 'just': ctx.querySelector('#just')?.focus(); break;
      case 'evid': ctx.querySelector('#evid-adjuntas')?.scrollIntoView({ block: 'nearest' }); ctx.querySelector('#evid-adjuntas')?.focus(); break;
      case 'proc': ir('proceso'); break;
      case 'ayuda': ayuda.showModal(); break;
      case 'on': lcd.encender(); break;
      case 'off':
        if (Date.now() - offArmado < 3000) { store.reiniciar(); nivelPrevio = 0; toast('Sesión borrada'); offArmado = 0; }
        else { offArmado = Date.now(); toast('Pulsa OFF otra vez para borrar la sesión'); }
        break;
      case 'shift': case 'alpha': break;
    }
    lcd.modificadores = tec.modificadores;
  }

  tec.addEventListener('tecla', (ev) => { clic(store.get().ajustes.sonido); manejar(ev.detail.accion, ev.detail); });

  const MAPA = { Enter: 'igual', Backspace: 'del', Escape: 'ac', ArrowLeft: 'prev', ArrowRight: 'next', m: 'modo', '?': 'ayuda', j: 'just', e: 'evid' };
  function teclaFisica(ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ayuda.open) return;
    const t = ev.target;
    if (t.matches?.('input, textarea, select, [contenteditable]')) return;
    let accion = null;
    if (/^[1-9]$/.test(ev.key)) accion = 'attr:' + idsAtributos[+ev.key - 1];
    else if (/^[nplfNPLF]$/.test(ev.key)) accion = 'letra:' + ev.key.toUpperCase();
    else if (MAPA[ev.key] || MAPA[ev.key?.toLowerCase()]) accion = MAPA[ev.key] || MAPA[ev.key.toLowerCase()];
    if (!accion) return;
    if (ev.key === 'Enter' && t.tagName === 'BUTTON') return; // el botón ya actúa con Enter
    ev.preventDefault();
    tec.pulsar(accion, false);
    clic(store.get().ajustes.sonido);
    manejar(accion, {});
  }
  addEventListener('keydown', teclaFisica);

  const baja = store.suscribir(() => {
    const sel = store.get().seleccion;
    actualizarLcd();
    if (sel !== ultimaSel) { ultimaSel = sel; pintarPanel(); }
    else {
      // cambió la letra u otra cosa: refrescar solo la insignia sin perder el foco del textarea
      const e = store.get(), l = e.ratings[sel] || '';
      const ins = ctx.querySelector('.letra-actual');
      if (ins) { ins.dataset.l = l; ins.textContent = l || '·'; ins.setAttribute('aria-label', l ? letraInfo(l).nombre : 'Sin calificar'); }
      const ta = ctx.querySelector('#just');
      if (ta && document.activeElement !== ta && ta.value !== (e.justificaciones[sel] || '')) { ta.value = e.justificaciones[sel] || ''; ta.dispatchEvent(new Event('keyup')); }
    }
  });
  const refrescoVivo = () => actualizarLcd();
  addEventListener('vivo', refrescoVivo);

  ultimaSel = store.get().seleccion;
  actualizarLcd(); pintarPanel();
  if (!sessionStorage.getItem('iso33020:lcd')) { sessionStorage.setItem('iso33020:lcd', '1'); lcd.encender(); }
  el.focus?.();

  return () => { baja(); removeEventListener('keydown', teclaFisica); removeEventListener('vivo', refrescoVivo); };
}
