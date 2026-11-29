import { store } from '../store.js';
import { PROCESO, RESULTADOS, CMMI, equivalenteCmmi } from '../modelo.js';
import { nivelAlcanzado, contarCalificados, sinJustificacion } from '../calculo.js';
import { resultadoSugerido } from '../evidencia.js';
import { personas } from '../personas.js';
import { toast } from '../ui/toast.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const OPC = [['cumplido', 'Cumplido'], ['parcial', 'Parcial'], ['no', 'No']];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export async function montar(el) {
  const e = store.get();
  el.innerHTML = `<div class="hoja proceso">
    <header class="tab-cab"><div><span class="marca-k">Paso 1 y 2</span><h1>Proceso a evaluar</h1></div><p>Autoevaluación del proceso de verificación, acotada a las pruebas del proyecto. Al pulsar un integrante se ofrecen las personas que participan en el repositorio y en ClickUp.</p></header>
    <div class="ficha">
      <section class="bloque"><h2>Pareja</h2>
        <label>Integrante 1<input id="pa-a" type="text" autocomplete="off" role="combobox" aria-expanded="false" value="${esc(e.pareja.a)}"><div class="sugs" id="sug-a" hidden role="listbox"></div></label>
        <label>Integrante 2<input id="pa-b" type="text" autocomplete="off" role="combobox" aria-expanded="false" value="${esc(e.pareja.b)}"><div class="sugs" id="sug-b" hidden role="listbox"></div></label>
        <label>Fecha<input id="pa-fecha" type="date" value="${esc(e.fecha)}"></label></section>
      <section class="bloque"><h2>Proceso</h2>
        <dl class="datos"><dt>Proceso</dt><dd>${PROCESO.nombre} (${PROCESO.norma})</dd><dt>Alcance</dt><dd>${PROCESO.alcance}</dd>
        <dt>Repositorio</dt><dd><a href="https://github.com/${PROCESO.repo}" target="_blank" rel="noopener">${PROCESO.repo}</a></dd>
        <dt>ClickUp</dt><dd>Folder Desarrollo del producto, 6 listas</dd><dt>Propósito</dt><dd>${PROCESO.proposito}</dd></dl></section>
    </div>
    <h2 class="sub-g">Resultados esperados</h2>
    <div class="resultados" id="resultados"></div>
    <h2 class="sub-g">Referencia CMMI</h2><section class="bloque cmmi" id="cmmi"></section></div>`;

  // Autocompletado de integrantes
  let gente = [];
  personas().then((l) => { gente = l; });
  for (const k of ['a', 'b']) {
    const inp = el.querySelector('#pa-' + k), lista = el.querySelector('#sug-' + k);
    let sel = 0, visibles = [];
    const pintar = () => {
      const q = norm(inp.value.trim()), otro = norm(store.get().pareja[k === 'a' ? 'b' : 'a'] || '');
      visibles = gente.filter((p) => norm(p.nombre) !== otro && (!q || norm(p.nombre).includes(q))).slice(0, 30);
      sel = Math.min(sel, Math.max(0, visibles.length - 1));
      lista.innerHTML = visibles.length
        ? `<div class="cab">${gente.length} personas del proyecto</div>` + visibles.map((p, i) => `<button type="button" role="option" data-i="${i}" class="${i === sel ? 'sel' : ''}">${p.avatar ? `<img src="${esc(p.avatar)}&s=48" alt="">` : `<span class="av">${esc(p.nombre.slice(0, 2).toUpperCase())}</span>`}<span>${esc(p.nombre)}</span><small>${esc(p.origen)}${p.extra ? ' · ' + esc(p.extra) : ''}</small></button>`).join('')
        : `<div class="cab">${gente.length ? 'Sin coincidencias; puedes escribir el nombre' : 'Cargando personas o sin datos; escribe el nombre'}</div>`;
      lista.hidden = false; inp.setAttribute('aria-expanded', 'true');
    };
    const cerrar = () => { lista.hidden = true; inp.setAttribute('aria-expanded', 'false'); };
    const elegir = (p) => { inp.value = p.nombre; store.mutar((s) => { s.pareja[k] = p.nombre; }, { historia: false }); cerrar(); toast(`${p.nombre} añadido`); };
    inp.addEventListener('focus', async () => { if (!gente.length) gente = await personas(); pintar(); });
    inp.addEventListener('click', pintar);
    inp.addEventListener('input', () => { store.mutar((s) => { s.pareja[k] = inp.value; }, { historia: false }); sel = 0; pintar(); });
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); sel = Math.min(sel + 1, visibles.length - 1); pintar(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); sel = Math.max(sel - 1, 0); pintar(); }
      else if (ev.key === 'Enter' && !lista.hidden && visibles[sel]) { ev.preventDefault(); elegir(visibles[sel]); }
      else if (ev.key === 'Escape') cerrar();
    });
    lista.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('[data-i]'); if (b) { ev.preventDefault(); elegir(visibles[+b.dataset.i]); } });
    inp.addEventListener('blur', () => setTimeout(cerrar, 120));
  }
  el.querySelector('#pa-fecha').addEventListener('input', (ev) => store.mutar((s) => { s.fecha = ev.target.value; }, { historia: false }));

  const cont = el.querySelector('#resultados');
  function pintar() {
    const res = store.get().resultados;
    cont.innerHTML = RESULTADOS.map((r) => {
      const sg = resultadoSugerido(r.id), elegido = res[r.id] || '';
      return `<article class="ficha-res" data-e="${elegido}"><header><span class="letra-r mono">${r.id}</span><p>${esc(r.texto)}</p></header>
        <div class="grupo" role="radiogroup" aria-label="Estado del resultado ${r.id}">${OPC.map(([v, t]) => `<button type="button" role="radio" aria-checked="${elegido === v}" data-v="${v}" data-r="${r.id}" class="op ${elegido === v ? 'sel' : ''}">${t}</button>`).join('')}</div>
        <p class="sug"><span class="mono">sugerido: ${sg.estado}</span> ${esc(sg.texto)} ${sg.url ? `<a href="${esc(sg.url)}" target="_blank" rel="noopener">evidencia</a>` : ''}</p>
        ${sg.estado !== 'sin' && !elegido ? `<button type="button" class="btn" data-aceptar="${r.id}" data-v="${sg.estado}">aceptar sugerencia</button>` : ''}</article>`;
    }).join('');
    cont.querySelectorAll('.op').forEach((b) => (b.onclick = () => store.mutar((s) => { s.resultados[b.dataset.r] = b.dataset.v; })));
    cont.querySelectorAll('[data-aceptar]').forEach((b) => (b.onclick = () => { store.mutar((s) => { s.resultados[b.dataset.aceptar] = b.dataset.v; }); toast('Resultado ' + b.dataset.aceptar + ' marcado'); }));
  }
  const cm = el.querySelector('#cmmi');
  function pintarCmmi() {
    const e = store.get(), n = nivelAlcanzado(e.ratings).nivel, eq = equivalenteCmmi(n);
    const faltaJ = sinJustificacion(e.ratings, e.justificaciones).length;
    const pasos = [
      ['Pareja y proceso delimitados', !!(e.pareja.a && e.pareja.b)],
      ['Guía de preguntas por atributo', true],
      ['Atributos calificados con evidencia y justificación', contarCalificados(e.ratings) === 9 && faltaJ === 0],
      ['Fortalezas, brechas y acciones de mejora', contarCalificados(e.ratings) > 0],
    ];
    cm.innerHTML = `<div class="cmmi-cab"><p>La actividad de clase pide ubicar el proceso en una escala de madurez. ISO/IEC 33020 mide la <b>capacidad de un proceso</b> y CMMI la <b>madurez de la organización</b>: la comparación es solo una referencia, y el nivel se justifica con evidencia, no por tener documentos o herramientas.</p>
      <div class="cmmi-eq"><small>Tu nivel ISO</small><b class="mono">${n}</b><span>≈</span><small>CMMI</small><b>${esc(eq.nombre)}</b></div></div>
      <div class="cmmi-esc" role="list">${CMMI.map((c) => `<div role="listitem" class="${c.iso === n ? 'act' : c.iso < n ? 'hecho' : ''}"><span class="mono">ISO ${c.iso}</span><b>${esc(c.nombre)}</b><small>${esc(c.nota)}</small></div>`).join('')}</div>
      <ol class="cmmi-pasos">${pasos.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '■' : '□'}</i>${t}</li>`).join('')}</ol>`;
  }
  pintar(); pintarCmmi();
  const baja0 = store.suscribir(pintarCmmi);
  const baja = () => { baja0(); baja1(); };
  const baja1 = store.suscribir(pintar);
  addEventListener('vivo', pintar);
  return () => { baja(); removeEventListener('vivo', pintar); };
}
