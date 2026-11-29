import { store } from '../store.js';
import { ATRIBUTOS, ESCALA, NIVELES, atributo, idsAtributos, letraInfo } from '../modelo.js';
import { nivelAlcanzado, sinJustificacion, MIN_JUSTIFICACION } from '../calculo.js';
import '../ui/lcd.js';
import '../ui/teclado.js';
import { estadoDe } from '../evidencia.js';
import { toast } from '../ui/toast.js';
import { clic } from '../ui/sonido.js';
import { ir } from '../main.js';
import { datosLcd, evidenciaDe, sugerencia } from '../evidencia.js';
import { abrirAutocompletar } from '../ui/auto.js';
import { registrarHito } from '../hitos.js';
import { estadoPuente, preguntar } from '../puente.js';
import { abrirAjustes } from '../ui/ajustes.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function montar(el) {
  el.innerHTML = `
  <h1 class="sr">Calculadora de nivel de capacidad</h1>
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
        <button type="button" class="btn" id="btn-auto" data-tip="Propone letras, justificaciones y evidencias con los datos en vivo">Autocompletar</button>
        <span class="letra-actual" data-l="${l}" aria-label="${info ? info.nombre : 'Sin calificar'}">${l || '·'}</span></div>
      <section aria-labelledby="h-preg"><h3 id="h-preg" class="sr">Preguntas guía</h3><div class="preguntas" id="preguntas" tabindex="-1">
        ${a.preguntas.map((p, i) => `<article class="pregunta" data-i="${i}"><h3>${esc(p.texto)}</h3>
          <div class="esperada">Evidencia esperada: ${esc(p.evidenciaEsperada)}</div>
          <span class="fuente">${esc(p.fuente)}</span><div class="evid-slot" data-metrica="${p.metrica || ''}"></div></article>`).join('')}
      </div></section>
      <div class="sugerida-slot"></div>
      <div class="ia-mini" id="ia-mini"></div>
      <section class="just"><label for="just"><span>Justificación (obligatoria, mínimo ${MIN_JUSTIFICACION} caracteres)</span><span class="contador" id="contador"></span></label>
        <textarea id="just" placeholder="Qué evidencia observable respalda esta letra.">${esc(j)}</textarea></section>
      <section id="evid-adjuntas" tabindex="-1"></section>`;
    ctx.querySelector('#btn-auto').onclick = abrirAutocompletar;
    const ta = ctx.querySelector('#just');
    const cont = ctx.querySelector('#contador');
    const cuenta = () => { const n = ta.value.trim().length; cont.textContent = `${n}/${MIN_JUSTIFICACION}`; cont.classList.toggle('falta', n < MIN_JUSTIFICACION); };
    cuenta();
    ta.addEventListener('input', () => { cuenta(); ta.classList.remove('invalida'); store.mutar((s) => { s.justificaciones[a.id] = ta.value; }, { historia: false }); });
    ta.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') ta.blur(); });
    pintarVivo(); pintarIaMini();
  }

  function pintarVivo() {
    const e = store.get(), id = e.seleccion;
    ctx.querySelectorAll('.evid-slot').forEach((slot) => {
      const ev = evidenciaDe(slot.dataset.metrica);
      if (!slot.dataset.metrica) { slot.innerHTML = '<div class="vivo-dato"><span class="sin">Evidencia manual: descríbela en la justificación.</span></div>'; return; }
      if (!ev) { slot.innerHTML = '<div class="vivo-dato"><span class="sin">Esperando datos en vivo…</span></div>'; return; }
      const cls = estadoDe(ev.pct);
      slot.innerHTML = `<div class="vivo-dato"><span class="${cls}">${esc(ev.texto)}</span>${ev.url ? `<a href="${esc(ev.url)}" target="_blank" rel="noopener">abrir</a>` : ''}<button type="button" class="btn" data-usar>usar como evidencia</button></div>`;
      slot.querySelector('[data-usar]').onclick = () => {
        store.mutar((s) => { const l = (s.evidencias[id] ||= []); if (!l.some((x) => x.texto === ev.texto)) l.push({ texto: ev.texto, url: ev.url || null, fecha: new Date().toISOString() }); });
        toast('Evidencia adjuntada');
      };
    });
    const sg = sugerencia(id), slotS = ctx.querySelector('.sugerida-slot');
    if (slotS) {
      slotS.innerHTML = sg ? `<div class="sugerida"><span class="letra-actual" data-l="${sg.letra}">${sg.letra}</span><span>Sugerida por los datos: <b>${letraInfo(sg.letra).nombre}</b>. ${esc(sg.porque)}</span><button type="button" class="btn" data-aplicar>usar</button></div>` : '';
      slotS.querySelector('[data-aplicar]')?.addEventListener('click', () => { store.mutar((s) => { s.ratings[id] = sg.letra; }); toast(`PA ${id} calificado ${sg.letra}; recuerda justificarlo`); });
    }
    pintarAdjuntas();
  }
  function pintarAdjuntas() {
    const id = store.get().seleccion, lista = store.get().evidencias[id] || [], z = ctx.querySelector('#evid-adjuntas');
    if (!z) return;
    z.innerHTML = lista.length ? `<h3 class="sub">Evidencia adjunta (${lista.length})</h3><div class="evid-lista">${lista.map((x, i) => `<div>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.texto)}</a>` : esc(x.texto)} <button type="button" class="btn" data-quitar="${i}" aria-label="Quitar evidencia">quitar</button></div>`).join('')}</div>` : '<h3 class="sub">Evidencia adjunta</h3><p class="vacio-txt">Ninguna todavía. Usa el botón de cada pregunta.</p>';
    z.querySelectorAll('[data-quitar]').forEach((b) => (b.onclick = () => store.mutar((s) => { s.evidencias[id].splice(+b.dataset.quitar, 1); })));
  }

  function seleccionar(id) {
    if (!idsAtributos.includes(id)) return;
    store.mutar((s) => { s.seleccion = id; }, { historia: false });
  }
  let iaMini = null; // respuesta del asistente para un atributo { id, cargando, texto, letra, just }
  function pintarIaMini() {
    const z = ctx.querySelector('#ia-mini'); if (!z) return;
    const id = store.get().seleccion, r = iaMini && iaMini.id === id ? iaMini : null;
    z.innerHTML = !r ? '<button type="button" class="btn" id="btn-ia">Pedir al asistente letra y justificación</button>'
      : r.cargando ? '<div class="ia-res pensando"><span class="pensa"><i></i><i></i><i></i></span> Consultando…</div>'
      : `<div class="ia-res">${esc(r.texto).replace(/\n/g, '<br>')}<div class="accion">${r.just ? '<button type="button" class="btn" id="ia-just">Usar como justificación</button>' : ''}${r.letra ? `<button type="button" class="btn oscuro" id="ia-letra">Aplicar letra ${r.letra}</button>` : ''}<button type="button" class="btn" id="ia-cerrar">Descartar</button></div></div>`;
    z.querySelector('#btn-ia')?.addEventListener('click', pedirIa);
    z.querySelector('#ia-cerrar')?.addEventListener('click', () => { iaMini = null; pintarIaMini(); });
    z.querySelector('#ia-just')?.addEventListener('click', () => { store.mutar((s) => { s.justificaciones[id] = r.just.slice(0, 600); }); toast('Justificación copiada; revísala'); });
    z.querySelector('#ia-letra')?.addEventListener('click', () => { store.mutar((s) => { s.ratings[id] = r.letra; }); toast(`PA ${id} calificado ${r.letra}`); });
  }
  async function pedirIa() {
    const st = await estadoPuente();
    if (!st?.emparejado) { toast('Conecta el asistente en Ajustes'); abrirAjustes(); return; }
    const e = store.get(), id = e.seleccion, a = atributo(id);
    iaMini = { id, cargando: true }; pintarIaMini();
    const estado = { atributo: { id, nombre: a.nombre, preguntas: a.preguntas.map((p) => ({ pregunta: p.texto, evidenciaVivo: evidenciaDe(p.metrica)?.texto ?? null })), sugerenciaApp: sugerencia(id) }, calificaciones: e.ratings, nivel: nivelAlcanzado(e.ratings).nivel };
    try {
      const t = (await preguntar({ pregunta: `Con la evidencia disponible, redacta la justificación (60 a 300 caracteres, primera persona del plural, solo evidencia real) para PA ${id} ${a.nombre} y termina con una línea exacta "LETRA: X" (N, P, L o F).`, estado })).respuesta;
      const letra = (t.match(/LETRA:\s*([NPLF])\b/) || [])[1] || null, just = t.replace(/\n?LETRA:\s*[NPLF]\b.*$/s, '').trim();
      iaMini = { id, texto: just || t, letra, just: just.length >= 40 ? just : null };
    } catch (err) { iaMini = { id, texto: 'No se pudo responder: ' + err.message }; }
    pintarIaMini();
  }

  /** Tras calificar, salta al siguiente atributo sin calificar (si lo hay). */
  function avanzar(desde) {
    const e = store.get(), i = idsAtributos.indexOf(desde);
    for (let k = 1; k < idsAtributos.length; k++) { const id = idsAtributos[(i + k) % idsAtributos.length]; if (!e.ratings[id]) { setTimeout(() => seleccionar(id), 140); return; } }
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
    nivelPrevio = nivel; registrarHito('calculo');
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
      else { store.mutar((s) => { s.ratings[sel] = l; }); if (store.get().ajustes.autoAvance !== false) avanzar(sel); }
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

  lcd.addEventListener('tic', () => clic(store.get().ajustes.sonido));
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
      pintarAdjuntas();
      const ta = ctx.querySelector('#just');
      if (ta && document.activeElement !== ta && ta.value !== (e.justificaciones[sel] || '')) { ta.value = e.justificaciones[sel] || ''; ta.dispatchEvent(new Event('keyup')); }
    }
  });
  const refrescoVivo = () => { actualizarLcd(); pintarVivo(); };
  addEventListener('vivo', refrescoVivo);

  ultimaSel = store.get().seleccion;
  actualizarLcd(); pintarPanel();
  if (!sessionStorage.getItem('iso33020:lcd')) { sessionStorage.setItem('iso33020:lcd', '1'); lcd.encender(); }
  el.focus?.();

  return () => { baja(); removeEventListener('keydown', teclaFisica); removeEventListener('vivo', refrescoVivo); };
}
