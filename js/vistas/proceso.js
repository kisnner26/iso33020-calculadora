import { store } from '../store.js';
import { PROCESO, RESULTADOS } from '../modelo.js';
import { resultadoSugerido } from '../evidencia.js';
import { toast } from '../ui/toast.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const OPC = [['cumplido', 'Cumplido'], ['parcial', 'Parcial'], ['no', 'No']];

export async function montar(el) {
  const e = store.get();
  el.innerHTML = `<div class="hoja proceso">
    <header class="tab-cab"><h1>Proceso a evaluar</h1><p>Autoevaluación del proceso de verificación, acotada a las pruebas del proyecto.</p></header>
    <div class="ficha">
      <section class="bloque"><h2>Pareja</h2>
        <label>Integrante 1<input id="pa-a" type="text" autocomplete="off" value="${esc(e.pareja.a)}"></label>
        <label>Integrante 2<input id="pa-b" type="text" autocomplete="off" value="${esc(e.pareja.b)}"></label>
        <label>Fecha<input id="pa-fecha" type="date" value="${esc(e.fecha)}"></label></section>
      <section class="bloque"><h2>Proceso</h2>
        <dl class="datos"><dt>Proceso</dt><dd>${PROCESO.nombre} (${PROCESO.norma})</dd><dt>Alcance</dt><dd>${PROCESO.alcance}</dd>
        <dt>Repositorio</dt><dd><a href="https://github.com/${PROCESO.repo}" target="_blank" rel="noopener">${PROCESO.repo}</a></dd>
        <dt>ClickUp</dt><dd>Folder Desarrollo del producto, 6 listas</dd><dt>Propósito</dt><dd>${PROCESO.proposito}</dd></dl></section>
    </div>
    <h2 class="sub-g">Resultados esperados</h2>
    <div class="resultados" id="resultados"></div></div>`;

  const campo = (id, clave) => el.querySelector(id).addEventListener('input', (ev) => store.mutar((s) => { if (clave === 'fecha') s.fecha = ev.target.value; else s.pareja[clave] = ev.target.value; }, { historia: false }));
  campo('#pa-a', 'a'); campo('#pa-b', 'b'); campo('#pa-fecha', 'fecha');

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
  pintar();
  const baja = store.suscribir(pintar);
  addEventListener('vivo', pintar);
  return () => { baja(); removeEventListener('vivo', pintar); };
}
