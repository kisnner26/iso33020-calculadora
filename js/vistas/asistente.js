import { store } from '../store.js';
import { atributo, PROCESO } from '../modelo.js';
import { nivelAlcanzado } from '../calculo.js';
import { github } from '../github.js';
import { clickup } from '../clickup.js';
import { evidenciaDe, sugerencia } from '../evidencia.js';
import { estadoPuente, preguntar, proveedor, asistente } from '../puente.js';
import { abrirAjustes } from '../ui/ajustes.js';
import { toast } from '../ui/toast.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const historial = []; // se conserva al cambiar de pantalla

function resumenEstado() {
  const e = store.get(), n = nivelAlcanzado(e.ratings), id = e.seleccion, a = atributo(id);
  const d = github.datos, c = clickup.datos;
  return {
    proceso: PROCESO.nombre, atributoActual: { id, nombre: a.nombre, preguntas: a.preguntas.map((p) => ({ pregunta: p.texto, evidenciaVivo: evidenciaDe(p.metrica)?.texto ?? null })), sugerenciaApp: sugerencia(id) },
    calificaciones: e.ratings, justificaciones: Object.fromEntries(Object.entries(e.justificaciones).map(([k, v]) => [k, v.slice(0, 300)])),
    nivel: n.nivel, bloqueadoPor: n.razon, resultados: e.resultados,
    github: d ? { ciTasaPct: d.ci.tasa, prRevisionPct: d.pr.revisionPct, prAbiertos: d.pr.abiertos, repo: d.repo, main: d.main } : null,
    clickup: c ? { resumen: c.resumen, sprint03: c.listas['1800450000002285'] } : null,
  };
}

const RAPIDAS = [
  ['Sugerir letra para el atributo actual', () => { const a = atributo(store.get().seleccion); return `Con la evidencia disponible, ¿qué letra (N, P, L o F) corresponde a PA ${a.id} ${a.nombre}? Explica en 3 frases qué evidencia la respalda y termina con una línea exacta "LETRA: X".`; }],
  ['Redactar la justificación del atributo actual', () => { const a = atributo(store.get().seleccion); return `Redacta la justificación (entre 40 y 400 caracteres, en primera persona del plural) para calificar PA ${a.id} ${a.nombre}, citando solo evidencia real. Devuelve solo el texto, y luego una línea exacta "LETRA: X" con la letra que respalda.`; }],
  ['¿Qué falta para subir de nivel?', () => '¿Qué atributos bloquean el siguiente nivel y qué acción concreta recomiendas primero? Máximo 6 líneas.'],
  ['Resumen del equipo y las tareas', () => 'Resume en 6 líneas cómo trabaja el equipo en pruebas según el contexto del hilo y los datos de ClickUp y GitHub.'],
];

export async function montar(el) {
  el.innerHTML = `<div class="hoja"><header class="tab-cab"><div><span class="marca-k">Opcional · tu cuenta</span><h1>Asistente</h1></div><p>Pregunta sin tener que dar contexto: usa los archivos del hilo, el estado de la calculadora y los datos en vivo. Nunca califica por sí solo.</p></header>
    <div class="chat"><aside class="chat-lado">
      <div class="panel-i"><h2>Conexión</h2><div class="estado-asist" id="as-estado"><i class="punto" data-e="cargando"></i><span>Buscando puente…</span></div>
        <p class="ayuda-asist" id="as-ayuda" style="margin-top:10px"></p></div>
      <div class="panel-i"><h2>Consultas rápidas</h2><div class="rapidas" id="as-rapidas">${RAPIDAS.map(([t], i) => `<button type="button" class="btn" data-r="${i}">${t}</button>`).join('')}</div></div>
    </aside>
    <section class="chat-caja"><div class="chat-hilo" id="as-hilo" aria-live="polite"></div>
      <form class="chat-form" id="as-form"><label class="sr" for="as-q">Pregunta</label><input id="as-q" type="text" autocomplete="off" placeholder="Escribe tu pregunta…"><button class="btn primario" type="submit">Enviar</button></form></section></div></div>`;
  const hilo = el.querySelector('#as-hilo'), q = el.querySelector('#as-q'), form = el.querySelector('#as-form');
  let ok = false, enCurso = false;

  async function sondear() {
    const s = await estadoPuente(); ok = !!s?.emparejado;
    const caja = el.querySelector('#as-estado'), ayuda = el.querySelector('#as-ayuda');
    el.querySelector('.chat').dataset.fase = !s ? 'sin' : ok ? 'ok' : 'par';
    const nombre = proveedor() === 'codex' ? 'Codex' : 'Claude Code';
    caja.innerHTML = !s ? '<i class="punto" data-e="error"></i><span>Sin conexión con el puente</span>' : !ok ? '<i class="punto" data-e="cache"></i><span>Falta conectar tu cuenta</span>' : `<i class="punto" data-e="vivo"></i><span>Conectado · ${nombre}</span>`;
    ayuda.innerHTML = `${!s ? 'El asistente no está conectado.' : !ok ? 'El puente está activo en tu equipo.' : `${s.archivos} archivos de contexto.`} La conexión y la herramienta se eligen en Ajustes.<br><button type="button" class="btn primario" id="as-aj" style="margin-top:8px">Abrir ajustes</button>`;
    ayuda.querySelector('#as-aj').onclick = abrirAjustes;
    asistente.refrescar();
  }
  function pintar() {
    hilo.innerHTML = historial.length ? historial.map((m, i) => `<div class="burbuja ${m.rol}${m.pensando ? ' pensando' : ''}">${esc(m.texto)}${m.acciones ? `<div class="accion">${m.acciones.map((a, j) => `<button type="button" class="btn" data-m="${i}" data-a="${j}">${esc(a.t)}</button>`).join('')}</div>` : ''}</div>`).join('')
      : '<div class="burbuja bot">Hola. Pregúntame por el proceso, por una calificación o por lo que falta para subir de nivel.</div>';
    hilo.scrollTop = hilo.scrollHeight;
  }
  function acciones(texto) {
    const id = store.get().seleccion, l = (texto.match(/LETRA:\s*([NPLF])\b/) || [])[1], limpio = texto.replace(/\n?LETRA:\s*[NPLF]\b.*$/s, '').trim();
    const a = [];
    if (limpio.length >= 40) a.push({ t: `Usar como justificación de PA ${id}`, f: () => { store.mutar((s) => { s.justificaciones[id] = limpio.slice(0, 600); }); toast('Justificación copiada; revísala'); } });
    if (l) a.push({ t: `Aplicar letra ${l} a PA ${id}`, f: () => { store.mutar((s) => { s.ratings[id] = l; }); toast(`PA ${id} calificado ${l}`); } });
    return a.length ? a : null;
  }
  async function enviar(texto, etiqueta) {
    if (!texto.trim() || enCurso) return;
    if (!ok) { await sondear(); if (!ok) { toast('Conecta tu cuenta primero'); return; } }
    enCurso = true; historial.push({ rol: 'yo', texto: etiqueta || texto }); const b = { rol: 'bot', texto: 'Consultando', pensando: true }; historial.push(b); pintar();
    try {
      const r = await preguntar({ pregunta: texto, estado: resumenEstado() });
      b.texto = r.respuesta; b.pensando = false; b.acciones = acciones(r.respuesta);
    } catch (err) { b.texto = 'No se pudo responder: ' + err.message; b.pensando = false; }
    enCurso = false; pintar();
  }
  form.onsubmit = (ev) => { ev.preventDefault(); const t = q.value; q.value = ''; enviar(t); };
  el.querySelector('#as-rapidas').onclick = (ev) => { const b = ev.target.closest('[data-r]'); if (b) enviar(RAPIDAS[+b.dataset.r][1](), RAPIDAS[+b.dataset.r][0]); };
  hilo.onclick = (ev) => { const b = ev.target.closest('[data-m]'); if (b) historial[+b.dataset.m].acciones[+b.dataset.a].f(); };
  pintar(); await sondear(); q.focus();
  const t = setInterval(() => { if (!ok) sondear(); }, 6000);
  return () => clearInterval(t);
}
