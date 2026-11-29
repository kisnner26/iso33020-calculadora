import { store } from '../store.js';
import { PROCESO, RESULTADOS } from '../modelo.js';
import { resultadoSugerido } from '../evidencia.js';
import { personas, personasRapido, estadoPersonas } from '../personas.js';
import { abrirAjustes } from '../ui/ajustes.js';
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
    <div class="resultados" id="resultados"></div></div>`;

  // Autocompletado de integrantes
  let gente = personasRapido();
  const cargar = () => personas().then((l) => { gente = l; });
  cargar();
  const alVivo = () => { if (!gente.length || !estadoPersonas().fuentes.length) cargar(); };
  addEventListener('vivo', alVivo);
  for (const k of ['a', 'b']) {
    const inp = el.querySelector('#pa-' + k), lista = el.querySelector('#sug-' + k);
    let sel = 0, visibles = [];
    const pintar = () => {
      const q = norm(inp.value.trim()), otro = norm(store.get().pareja[k === 'a' ? 'b' : 'a'] || '');
      visibles = gente.filter((p) => norm(p.nombre) !== otro && (!q || norm(p.nombre).includes(q))).slice(0, 30);
      sel = Math.min(sel, Math.max(0, visibles.length - 1));
      const sinCu = !estadoPersonas().fuentes.includes('ClickUp');
      lista.innerHTML = (visibles.length
        ? `<div class="cab">${gente.length} personas del proyecto</div>` + visibles.map((p, i) => `<button type="button" role="option" data-i="${i}" class="${i === sel ? 'sel' : ''}">${p.avatar ? `<img src="${esc(p.avatar)}&s=48" alt="">` : `<span class="av">${esc(p.nombre.slice(0, 2).toUpperCase())}</span>`}<span>${esc(p.nombre)}</span><small>${esc(p.origen)}${p.extra ? ' · ' + esc(p.extra) : ''}</small></button>`).join('')
        : `<div class="cab">${gente.length ? 'Sin coincidencias; puedes escribir el nombre' : 'Cargando personas… puedes escribir el nombre'}</div>`)
        + (sinCu ? '<button type="button" class="conectar-cu" data-conectar>Conectar ClickUp para ver a todo el equipo</button>' : '');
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
    lista.addEventListener('pointerdown', (ev) => { if (ev.target.closest('[data-conectar]')) { ev.preventDefault(); cerrar(); abrirAjustes(); return; } const b = ev.target.closest('[data-i]'); if (b) { ev.preventDefault(); elegir(visibles[+b.dataset.i]); } });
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
  pintar();
  const baja = store.suscribir(pintar);
  addEventListener('vivo', pintar);
  return () => { baja(); removeEventListener('vivo', pintar); removeEventListener('vivo', alVivo); };
}
