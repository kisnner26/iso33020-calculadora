import { store } from '../store.js';
import { NIVELES } from '../modelo.js';
import { accionDe, textoTarea } from '../acciones.js';
import { nivelAlcanzado, brechas } from '../calculo.js';
import { toast } from '../ui/toast.js';
import { ir } from '../main.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ROLES = ['testing', 'integración', 'documentación', 'desarrollo'];
const ESFUERZOS = ['S', 'M', 'L'];
const IMPACTOS = ['alto', 'medio', 'bajo'];

function escalera(nivel) {
  const w = 96, h = 190;
  const pasos = NIVELES.map((n, i) => {
    const alto = 34 + i * 26, x = i * w, y = h - 22 - alto;
    const clase = n.nivel <= nivel ? (n.nivel === nivel ? 'actual' : 'hecho') : n.nivel === nivel + 1 ? 'siguiente' : 'lejos';
    return `<g class="paso ${clase}"><rect x="${x + 4}" y="${y}" width="${w - 8}" height="${alto}" rx="4"/><text x="${x + w / 2}" y="${y + 30}" text-anchor="middle" class="p-num">${n.nivel}</text><text x="${x + w / 2}" y="${h - 6}" text-anchor="middle" class="p-nom">${n.nombre}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${w * 6} ${h}" width="100%" role="img" aria-label="Escalera de niveles: nivel actual ${nivel}, ${NIVELES[nivel].nombre}">${pasos}</svg>`;
}

export async function montar(el) {
  function pintar() {
    const e = store.get(), r = nivelAlcanzado(e.ratings), lista = brechas(e.ratings);
    const sig = NIVELES[r.nivel + 1];
    el.innerHTML = `<div class="hoja brechas"><header class="tab-cab"><div><span class="marca-k">Plan de cierre</span><h1>Brechas y mejoras</h1></div><p>Lo que separa cada atributo de F y la acción concreta para cerrarlo. Todo es editable.</p></header>
      <section class="escalera">${escalera(r.nivel)}
        <div class="bloquea"><h2>${sig ? `Para subir al nivel ${sig.nivel} (${sig.nombre})` : 'Nivel máximo alcanzado'}</h2>
          ${r.razon ? `<p class="mono">${esc(r.razon)}</p>` : '<p>No hay bloqueos.</p>'}
          ${Object.keys(e.ratings).length === 0 ? '<p class="nota-t">Aún no calificaste atributos. <a href="#/calculadora">Ir a la calculadora</a>.</p>' : ''}</div></section>
      <h2 class="sub-g">Atributos por debajo de F (${lista.length})</h2>
      <div class="lista-brechas">${lista.map((b) => {
        const a = accionDe(b.id, e.acciones[b.id]);
        return `<article class="brecha" data-id="${b.id}"><header><span class="pa mono">PA ${b.id}</span><h3>${esc(b.nombre)}</h3>
          <span class="salto mono"><span class="letra-actual" data-l="${b.actual || ''}">${b.actual || '·'}</span> a <span class="letra-actual" data-l="F">F</span></span></header>
          <label>Acción de mejora<textarea data-campo="accion" rows="2">${esc(a.accion)}</textarea></label>
          <div class="fila-b"><label>Responsable por rol<select data-campo="rol">${ROLES.map((x) => `<option ${x === a.rol ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <div class="seg-b" role="radiogroup" aria-label="Esfuerzo"><span>Esfuerzo</span>${ESFUERZOS.map((x) => `<button type="button" role="radio" aria-checked="${x === a.esfuerzo}" class="op ${x === a.esfuerzo ? 'sel' : ''}" data-campo="esfuerzo" data-v="${x}">${x}</button>`).join('')}</div>
          <label>Impacto<select data-campo="impacto">${IMPACTOS.map((x) => `<option ${x === a.impacto ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
          <button type="button" class="btn" data-copiar>copiar como tarea</button><button type="button" class="btn" data-ir>ver en calculadora</button></div></article>`;
      }).join('')}</div></div>`;
    el.querySelectorAll('.brecha').forEach((card) => {
      const id = card.dataset.id;
      const guardar = (campo, v, historia = false) => store.mutar((s) => { (s.acciones[id] ||= {})[campo] = v; }, { historia });
      card.querySelectorAll('textarea[data-campo]').forEach((t) => t.addEventListener('input', () => { store.mutar((s) => { (s.acciones[id] ||= {}).accion = t.value; }, { historia: false }); }, { passive: true }));
      card.querySelectorAll('select[data-campo]').forEach((s) => s.addEventListener('change', () => guardar(s.dataset.campo, s.value)));
      card.querySelectorAll('button[data-campo]').forEach((b) => (b.onclick = () => guardar(b.dataset.campo, b.dataset.v)));
      card.querySelector('[data-copiar]').onclick = async () => {
        const t = textoTarea(id, accionDe(id, store.get().acciones[id]), store.get().ratings[id]);
        try { await navigator.clipboard.writeText(t); toast('Tarea copiada al portapapeles'); } catch { toast('El navegador bloqueó el portapapeles'); }
      };
      card.querySelector('[data-ir]').onclick = () => { store.mutar((s) => { s.seleccion = id; }, { historia: false }); ir('calculadora'); };
    });
  }
  pintar();
  // Re-pintar solo ante cambios de calificaciones (no al escribir en los campos, para no perder el foco).
  let firma = JSON.stringify(store.get().ratings) + JSON.stringify(store.get().acciones);
  const baja = store.suscribir(() => {
    const e = store.get();
    const n = JSON.stringify(e.ratings);
    if (!el.contains(document.activeElement) || document.activeElement.tagName === 'BUTTON') { if (n + JSON.stringify(e.acciones) !== firma) pintar(); }
    firma = n + JSON.stringify(e.acciones);
  });
  return baja;
}
