import { store } from '../store.js';
import { NIVELES } from '../modelo.js';
import { nivelAlcanzado, brechas } from '../calculo.js';
import { accionDe, textoTarea } from '../acciones.js';
import { toast } from '../ui/toast.js';
import { ir } from '../main.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ROLES = ['testing', 'integración', 'documentación', 'desarrollo'];
const ESFUERZOS = ['S', 'M', 'L'];
const IMPACTOS = ['alto', 'medio', 'bajo'];
const PESO_IMP = { alto: 3, medio: 2, bajo: 1 };
const PESO_ESF = { S: 0, M: 1, L: 2 };
const FILTROS = [['todas', 'Todas'], ['rapidas', 'Rápidas'], ['bloquean', 'Bloquean el nivel']];

let abierta = null;   // atributo con el editor desplegado
let filtro = 'todas';

/** Atributos que impiden alcanzar el siguiente nivel. */
function bloqueantes(ratings, nivel) {
  const sig = NIVELES[nivel + 1];
  if (!sig) return new Set();
  const previos = NIVELES.filter((x) => x.nivel < sig.nivel).flatMap((x) => x.atributos).filter((a) => ratings[a] !== 'F');
  const propios = sig.atributos.filter((a) => !['L', 'F'].includes(ratings[a]));
  return new Set([...previos, ...propios]);
}
const prioridad = (a, bloquea) => PESO_IMP[a.impacto] * 2 - PESO_ESF[a.esfuerzo] + (bloquea ? 3 : 0);

function escalera(nivel) {
  const w = 74, h = 92;
  return `<svg viewBox="0 0 ${w * 6} ${h}" width="100%" role="img" aria-label="Nivel actual ${nivel}, ${NIVELES[nivel].nombre}">${NIVELES.map((n, i) => {
    const alto = 14 + i * 12, x = i * w, y = h - 14 - alto;
    const clase = n.nivel <= nivel ? (n.nivel === nivel ? 'actual' : 'hecho') : n.nivel === nivel + 1 ? 'siguiente' : 'lejos';
    return `<g class="paso ${clase}"><rect x="${x + 3}" y="${y}" width="${w - 6}" height="${alto}" rx="4"/><text x="${x + w / 2}" y="${h - 2}" text-anchor="middle" class="p-nom">${n.nivel}</text></g>`;
  }).join('')}</svg>`;
}

export async function montar(el) {
  function pintar() {
    const e = store.get(), r = nivelAlcanzado(e.ratings), bl = bloqueantes(e.ratings, r.nivel);
    const sig = NIVELES[r.nivel + 1];
    const items = brechas(e.ratings).map((b) => { const a = accionDe(b.id, e.acciones[b.id]); const bloquea = bl.has(b.id); return { ...b, ...a, bloquea, score: prioridad(a, bloquea) }; })
      .sort((x, y) => y.score - x.score || x.id.localeCompare(y.id));
    const rapidas = items.filter((x) => x.impacto === 'alto' && x.esfuerzo !== 'L');
    const visibles = items.filter((x) => filtro === 'todas' || (filtro === 'rapidas' && rapidas.includes(x)) || (filtro === 'bloquean' && x.bloquea));
    const top = items.slice(0, 3);

    el.innerHTML = `<div class="hoja brechas"><header class="tab-cab"><div><span class="marca-k">Plan de cierre</span><h1>Brechas y mejoras</h1></div><p>Qué mejorar primero. Pulsa una fila para editar la acción.</p></header>
      <section class="resumen-b">
        <div class="esc-mini">${escalera(r.nivel)}<span class="mono">NIVEL ${r.nivel} · ${NIVELES[r.nivel].nombre}</span></div>
        <div class="meta-b"><b>${sig ? `Para llegar al nivel ${sig.nivel}` : 'Nivel máximo'}</b><span>${r.razon ? esc(r.razon) : 'Sin bloqueos.'}</span></div>
        <div class="cifras-b"><div><b class="mono">${items.length}</b><small>brechas</small></div><div><b class="mono">${rapidas.length}</b><small>rápidas</small></div><div><b class="mono">${items.filter((x) => x.bloquea).length}</b><small>bloquean</small></div></div>
      </section>
      ${Object.keys(e.ratings).length === 0 ? '<p class="nota-b">Aún no calificaste atributos: <a href="#/calculadora">ir a la calculadora</a>.</p>' : ''}
      ${top.length ? `<h2 class="sub-g">Empieza por aquí</h2><div class="top-b">${top.map((x, i) => `<button type="button" class="top-k" data-id="${x.id}"><span class="n mono">${i + 1}</span><span class="t"><b>PA ${x.id}</b> ${esc(x.accion)}</span><span class="e"><i data-t="${x.esfuerzo}">${x.esfuerzo}</i><i data-t="${x.impacto}">${x.impacto}</i></span></button>`).join('')}</div>` : ''}
      <div class="barra-b"><h2 class="sub-g" style="margin:0">Todas las brechas</h2><div class="vista-sel" role="group" aria-label="Filtro">${FILTROS.map(([k, n]) => `<button type="button" class="btn" data-f="${k}" aria-pressed="${filtro === k}">${n}</button>`).join('')}</div></div>
      <div class="tabla-b" role="list">${visibles.map((x) => `<article class="fila-br ${abierta === x.id ? 'abierta' : ''}" role="listitem" data-id="${x.id}">
        <button type="button" class="cab-br" aria-expanded="${abierta === x.id}" data-abrir="${x.id}">
          <span class="pa mono">${x.id}</span><span class="nom">${esc(x.nombre)}${x.bloquea ? '<em>bloquea</em>' : ''}</span>
          <span class="salto mono"><i class="letra-actual" data-l="${x.actual || ''}">${x.actual || '·'}</i><span>→</span><i class="letra-actual" data-l="F">F</i></span>
          <span class="rol">${x.rol}</span><span class="chp"><i data-t="${x.esfuerzo}">${x.esfuerzo}</i><i data-t="${x.impacto}">${x.impacto}</i></span><span class="fl" aria-hidden="true">▾</span></button>
        ${abierta === x.id ? `<div class="ed-br"><label>Acción de mejora<textarea data-campo="accion" rows="2">${esc(x.accion)}</textarea></label>
          <div class="fila-b"><label>Responsable<select data-campo="rol">${ROLES.map((o) => `<option ${o === x.rol ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
          <div class="seg-b" role="radiogroup" aria-label="Esfuerzo"><span>Esfuerzo</span>${ESFUERZOS.map((o) => `<button type="button" role="radio" aria-checked="${o === x.esfuerzo}" class="op ${o === x.esfuerzo ? 'sel' : ''}" data-campo="esfuerzo" data-v="${o}">${o}</button>`).join('')}</div>
          <label>Impacto<select data-campo="impacto">${IMPACTOS.map((o) => `<option ${o === x.impacto ? 'selected' : ''}>${o}</option>`).join('')}</select></label>
          <button type="button" class="btn" data-copiar>Copiar como tarea</button><button type="button" class="btn" data-ir>Ver en calculadora</button></div></div>` : ''}</article>`).join('') || '<p class="nota-b">Nada que mostrar con este filtro.</p>'}</div></div>`;

    el.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { filtro = b.dataset.f; pintar(); }));
    el.querySelectorAll('[data-abrir]').forEach((b) => (b.onclick = () => { abierta = abierta === b.dataset.abrir ? null : b.dataset.abrir; pintar(); }));
    el.querySelectorAll('.top-k').forEach((b) => (b.onclick = () => { abierta = b.dataset.id; filtro = 'todas'; pintar(); el.querySelector(`[data-id="${abierta}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }));
    const ed = el.querySelector('.ed-br');
    if (ed) {
      const id = abierta;
      const guardar = (campo, v, historia = false) => store.mutar((s) => { (s.acciones[id] ||= {})[campo] = v; }, { historia });
      ed.querySelector('textarea').addEventListener('input', (ev) => guardar('accion', ev.target.value));
      ed.querySelectorAll('select').forEach((s) => s.addEventListener('change', () => { guardar(s.dataset.campo, s.value); pintar(); }));
      ed.querySelectorAll('button[data-campo]').forEach((b) => (b.onclick = () => { guardar(b.dataset.campo, b.dataset.v); pintar(); }));
      ed.querySelector('[data-copiar]').onclick = async () => {
        try { await navigator.clipboard.writeText(textoTarea(id, accionDe(id, store.get().acciones[id]), store.get().ratings[id])); toast('Tarea copiada al portapapeles'); } catch { toast('El navegador bloqueó el portapapeles'); }
      };
      ed.querySelector('[data-ir]').onclick = () => { store.mutar((s) => { s.seleccion = id; }, { historia: false }); ir('calculadora'); };
    }
  }
  pintar();
  // Solo se repinta si cambian las calificaciones (no al escribir en el editor, para no perder el foco)
  let firma = JSON.stringify(store.get().ratings);
  const baja = store.suscribir(() => { const n = JSON.stringify(store.get().ratings); if (n !== firma) { firma = n; pintar(); } });
  return baja;
}
