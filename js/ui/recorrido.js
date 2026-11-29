// Recorrido guiado para presentar en clase: recorre las pestañas con un subtítulo y, si quieres, con voz.
import { ir } from '../main.js';

const PASOS = [
  { vista: 'proceso', t: 'Proceso', x: 'Elegimos a la pareja y delimitamos el proceso: Verificación, acotado a las pruebas del proyecto. Los seis resultados esperados se llenan con evidencia real de GitHub y ClickUp.' },
  { vista: 'calculadora', t: 'Calculadora', x: 'Calificamos los nueve atributos de ISO 33020 con N, P, L o F. Cada pregunta muestra su evidencia en vivo, y el visor calcula el nivel de capacidad.' },
  { vista: 'evidencia', t: 'Evidencia', x: 'El tablero reúne los datos que respaldan las calificaciones: ejecuciones del CI, revisión de cambios, documentos del repositorio y avance de las tareas.' },
  { vista: 'brechas', t: 'Brechas y mejoras', x: 'Vemos qué falta para subir de nivel y qué mejorar primero, ordenado por impacto y esfuerzo.' },
  { vista: 'cmmi', t: 'CMMI', x: 'La misma actividad con los cuatro pasos de CMMI: guía de preguntas observables, evidencia verificable, nivel justificado, y fortalezas, brechas y acciones. Si hay más documentos que práctica, la app lo avisa.' },
  { vista: 'informe', t: 'Informe', x: 'Todo se resume en un informe imprimible, con su gráfico de evolución, que se exporta a PDF, Markdown o JSON.' },
  { vista: 'asistente', t: 'Asistente', x: 'Un asistente con tu propia cuenta puede leer los datos y proponer acciones reales. Cada acción que escribe algo espera nuestra aprobación.' },
];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function iniciarRecorrido() {
  if (document.getElementById('recorrido')) return;
  const app = document.getElementById('ventana'), ya = app.classList.contains('presentacion');
  app.classList.add('presentacion');
  let i = 0, auto = false, temporizador = null;
  const barra = document.createElement('div'); barra.id = 'recorrido'; barra.className = 'recorrido'; barra.setAttribute('role', 'dialog'); barra.setAttribute('aria-label', 'Recorrido de presentación');
  app.append(barra);
  const voz = () => localStorage.getItem('iso33020:piloto-voz') === '1' && typeof speechSynthesis !== 'undefined';
  const hablar = (t) => { if (!voz()) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; u.rate = 1.02; speechSynthesis.speak(u); } catch { /* sin voz */ } };
  function mostrar() {
    const p = PASOS[i]; ir(p.vista);
    barra.innerHTML = `<div class="rec-prog" aria-hidden="true">${PASOS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="rec-cuerpo"><span class="rec-n mono">${i + 1}/${PASOS.length}</span><div><b>${esc(p.t)}</b><p>${esc(p.x)}</p></div>
      <div class="rec-bot"><button type="button" class="btn" id="rec-ant" ${i === 0 ? 'disabled' : ''}>Anterior</button><button type="button" class="btn ${auto ? 'oscuro' : ''}" id="rec-auto" aria-pressed="${auto}">${auto ? 'Pausar' : 'Automático'}</button><button type="button" class="btn primario" id="rec-sig">${i === PASOS.length - 1 ? 'Terminar' : 'Siguiente'}</button><button type="button" class="btn" id="rec-salir">Salir</button></div></div>`;
    barra.querySelector('#rec-ant').onclick = () => { i = Math.max(0, i - 1); mostrar(); };
    barra.querySelector('#rec-sig').onclick = siguiente;
    barra.querySelector('#rec-salir').onclick = salir;
    barra.querySelector('#rec-auto').onclick = () => { auto = !auto; mostrar(); };
    hablar(`${p.t}. ${p.x}`);
    clearTimeout(temporizador); if (auto) temporizador = setTimeout(siguiente, Math.max(8000, p.x.length * 70));
  }
  function siguiente() { if (i >= PASOS.length - 1) return salir(); i++; mostrar(); }
  function tecla(e) { if (e.key === 'ArrowRight') { e.preventDefault(); siguiente(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); i = Math.max(0, i - 1); mostrar(); } else if (e.key === 'Escape') salir(); else if (e.key === ' ' && !/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) { e.preventDefault(); auto = !auto; mostrar(); } }
  function salir() { clearTimeout(temporizador); try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch { /* sin voz */ } removeEventListener('keydown', tecla, true); barra.remove(); if (!ya) app.classList.remove('presentacion'); }
  addEventListener('keydown', tecla, true);
  mostrar();
}
