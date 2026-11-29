// Diálogo "Autocompletar": propone letras, justificaciones y evidencias a partir de los datos en vivo.
// Nada se guarda hasta pulsar Aplicar.
import { store } from '../store.js';
import { autoPropuesta } from '../evidencia.js';
import { ESCALA } from '../modelo.js';
import { toast } from './toast.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function abrirAutocompletar() {
  const e = store.get(), prop = autoPropuesta();
  const d = document.createElement('dialog'); d.className = 'ajustes auto-d';
  d.innerHTML = `<h2>Autocompletar con datos en vivo</h2><p class="aj-nota">Revisa lo propuesto: puedes cambiar la letra o el texto, y desmarcar lo que no quieras. No se guarda nada hasta pulsar Aplicar.</p>
    <div class="auto-lista">${prop.map((p) => { const ya = e.ratings[p.id]; return `<label class="auto-fila" data-id="${p.id}">
      <input type="checkbox" ${p.letra && !ya ? 'checked' : ''} ${p.letra ? '' : 'disabled'} aria-label="Aplicar PA ${p.id}">
      <span class="auto-pa mono">${p.id}</span><span class="auto-nom"><b>${esc(p.nombre)}</b><small>${ya ? `Ya calificado ${ya}; se sobrescribe si lo marcas.` : esc(p.porque)}</small></span>
      <select aria-label="Letra de PA ${p.id}"><option value="">–</option>${ESCALA.map((x) => `<option ${x.letra === p.letra ? 'selected' : ''}>${x.letra}</option>`).join('')}</select>
      <textarea rows="3" aria-label="Justificación de PA ${p.id}">${esc(p.justificacion)}</textarea></label>`; }).join('')}</div>
    <div class="acciones"><button class="btn" type="button" id="au-cancel">Cancelar</button><button class="btn primario" type="button" id="au-ok">Aplicar lo marcado</button></div>`;
  document.getElementById('ventana').append(d);
  d.querySelector('#au-cancel').onclick = () => { d.close(); d.remove(); };
  d.addEventListener('close', () => d.remove());
  d.querySelector('#au-ok').onclick = () => {
    const filas = [...d.querySelectorAll('.auto-fila')].filter((f) => f.querySelector('input').checked && f.querySelector('select').value);
    store.mutar((s) => {
      for (const f of filas) {
        const id = f.dataset.id, p = prop.find((x) => x.id === id);
        s.ratings[id] = f.querySelector('select').value;
        s.justificaciones[id] = f.querySelector('textarea').value.trim();
        const lista = (s.evidencias[id] ||= []);
        for (const ev of p.evidencias) if (!lista.some((x) => x.texto === ev.texto)) lista.push({ ...ev, fecha: new Date().toISOString() });
      }
    });
    d.close(); toast(filas.length ? `${filas.length} atributos aplicados; revisa las justificaciones` : 'No se aplicó nada');
  };
  d.showModal();
}
