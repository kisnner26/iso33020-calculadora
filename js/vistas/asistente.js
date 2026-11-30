import { store } from '../store.js';
import { atributo, PROCESO } from '../modelo.js';
import { nivelAlcanzado } from '../calculo.js';
import { github } from '../github.js';
import { clickup } from '../clickup.js';
import { evidenciaDe, sugerencia } from '../evidencia.js';
import { estadoPuente, preguntar, proveedor, asistente, agente, resolverAccion, registroAgente } from '../puente.js';
import { ir } from '../main.js';
import { abrirAjustes } from '../ui/ajustes.js';
import { toast } from '../ui/toast.js';
const EMB = '<span class="emb-lcd"><span class="emb-txt">ISO</span><u></u></span><span class="emb-keys"><i></i><i></i><i></i><i></i><i></i><i class="on"></i></span>';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const historial = []; // se conserva al cambiar de pantalla
const conv = [];      // conversación que ve el agente (texto, acciones y resultados)
let modoAgente = true;
let infoPuente = null;
const RIESGO = { lectura: ['LECTURA', 'lec'], escritura: ['ESCRITURA', 'esc'], local: ['LOCAL', 'loc'], app: ['CALCULADORA', 'app'] };
const nombreModelo = (m) => (m ? m.replace(/^claude-/, '').replace(/-(\d+)-(\d+)$/, ' $1.$2').replace(/-/g, ' ').toUpperCase() : '');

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

/** Markdown mínimo y seguro: **negrita**, `código`, listas y párrafos. */
function md(texto) {
  const inline = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const bloques = texto.split(/\n{2,}/).map((b) => {
    const ls = b.split('\n');
    if (ls.every((l) => /^\s*[-*]\s+/.test(l))) return `<ul>${ls.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('')}</ul>`;
    if (ls.every((l) => /^\s*\d+[.)]\s+/.test(l))) return `<ol>${ls.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('')}</ol>`;
    return `<p>${ls.map(inline).join('<br>')}</p>`;
  });
  return bloques.join('');
}
const hora = (t) => new Date(t).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
const SUGERENCIAS = [
  ['Sugerir letra', 'para el atributo actual', 0], ['Redactar justificación', 'del atributo actual', 1],
  ['¿Qué falta?', 'para subir de nivel', 2], ['Resumen del equipo', 'y las tareas', 3],
];

export async function montar(el) {
  el.innerHTML = `<div class="hoja asist"><section class="hero-a"><div class="glow g1"></div><div class="glow g2"></div>
      <div class="emb" id="orbe" data-e="off" data-t="asis" aria-hidden="true">${EMB}</div>
      <div class="hero-txt"><span class="marca-k">Opcional · tu cuenta · modo agente</span><h1>Asistente</h1>
        <p>Pregunta sin dar contexto y deja que actúe: lee, propone y, con tu aprobación, hace.</p></div>
      <div class="hero-chips" id="hero-chips"></div></section>
    <div class="chat"><aside class="chat-lado">
      <div class="panel-i"><h2>Conexión</h2><div class="estado-asist" id="as-estado"><i class="punto" data-e="cargando"></i><span>Buscando puente…</span></div>
        <p class="ayuda-asist" id="as-ayuda" style="margin-top:10px"></p></div>
      <div class="panel-i"><h2>Contexto que ve</h2><div class="ctx-chips" id="as-ctx"></div></div>
      <div class="panel-i"><h2>Acciones recientes</h2><div id="as-reg" class="reg-lista"><small class="nota-t">Sin acciones todavía.</small></div></div>
      <div class="panel-i"><h2>Consultas rápidas</h2><div class="rapidas" id="as-rapidas">${RAPIDAS.map(([t], i) => `<button type="button" class="tecla-r" data-r="${i}"><span class="n mono">${i + 1}</span>${t}</button>`).join('')}</div></div>
    </aside>
    <section class="chat-caja"><header class="chat-cab"><span class="lcd-tira" id="as-tira"></span><span class="cab-bot"><button type="button" class="btn" id="as-agente" aria-pressed="true" data-tip="El agente propone acciones reales; tú las apruebas">Modo agente</button><button type="button" class="btn" id="as-limpiar">Nueva conversación</button></span></header>
      <div class="chat-hilo" id="as-hilo" aria-live="polite"></div>
      <form class="chat-form" id="as-form"><label class="sr" for="as-q">Pregunta</label><textarea id="as-q" rows="1" placeholder="Escribe tu pregunta… (Enter envía, Shift+Enter salto de línea)"></textarea><button class="btn primario" type="submit" id="as-enviar">Enviar</button></form></section></div></div>`;
  const hilo = el.querySelector('#as-hilo'), q = el.querySelector('#as-q'), form = el.querySelector('#as-form');
  let ok = false, enCurso = false, reloj = null;

  function contexto() {
    const e = store.get(), a = atributo(e.seleccion), n = nivelAlcanzado(e.ratings);
    el.querySelector('#as-ctx').innerHTML = [`PA ${a.id}`, `nivel ${n.nivel}`, `${Object.keys(e.ratings).length}/9 calificados`, github.datos ? 'GitHub en vivo' : 'GitHub sin datos', clickup.datos ? 'ClickUp' : 'ClickUp sin datos'].map((t) => `<span class="ctx-chip">${esc(t)}</span>`).join('');
    el.querySelector('#as-tira').innerHTML = `<b>${proveedor() === 'codex' ? 'CODEX' : (nombreModelo(infoPuente?.modelo) || 'CLAUDE CODE')}</b>${proveedor() === 'codex' ? '' : `<span>${(infoPuente?.esfuerzo || 'low') === 'low' ? 'ESFUERZO BAJO' : String(infoPuente?.esfuerzo || '').toUpperCase()}</span>`}<span>PA ${a.id}</span><span>NIVEL ${n.nivel}</span>`;
    const bt = el.querySelector('#as-agente'); if (bt) bt.setAttribute('aria-pressed', String(modoAgente));
    const orbe = el.querySelector('#orbe'); if (orbe) orbe.dataset.e = enCurso ? 'pensando' : ok ? 'vivo' : infoPuente ? 'par' : 'off';
    const hc = el.querySelector('#hero-chips'); if (hc) hc.innerHTML = [['MODELO', nombreModelo(infoPuente?.modelo) || (proveedor() === 'codex' ? 'CODEX' : 'CLAUDE CODE'), '#7d8cff'], ['ESFUERZO', (infoPuente?.esfuerzo || 'low') === 'low' ? 'BAJO' : String(infoPuente?.esfuerzo).toUpperCase(), '#35c4c4'], ['MODO', modoAgente ? 'AGENTE' : 'CHAT', '#f0a33a'], ['CONTEXTO', `${infoPuente?.archivos ?? 0} archivos`, '#2fa57c']].map(([k, v, c]) => `<span class="hchip" style="--c:${c}"><small>${k}</small><b>${v}</b></span>`).join('');
  }
  async function sondear() {
    const s = await estadoPuente(); ok = !!s?.emparejado; infoPuente = s;
    const caja = el.querySelector('#as-estado'), ayuda = el.querySelector('#as-ayuda');
    el.querySelector('.chat').dataset.fase = !s ? 'sin' : ok ? 'ok' : 'par';
    const nombre = proveedor() === 'codex' ? 'Codex' : 'Claude Code';
    caja.innerHTML = !s ? '<i class="punto" data-e="error"></i><span>Sin conexión con el puente</span>' : !ok ? '<i class="punto" data-e="cache"></i><span>Falta conectar tu cuenta</span>' : `<i class="punto" data-e="vivo"></i><span>Conectado · ${nombre}</span>`;
    ayuda.innerHTML = `${!s ? 'El asistente no está conectado.' : !ok ? 'El puente está activo en tu equipo.' : `${s.archivos} archivos de contexto.`} La conexión y la herramienta se eligen en Ajustes.<br><button type="button" class="btn primario" id="as-aj" style="margin-top:8px">Abrir ajustes</button>`;
    ayuda.querySelector('#as-aj').onclick = abrirAjustes;
    q.disabled = !ok; el.querySelector('#as-enviar').disabled = !ok; q.placeholder = ok ? 'Escribe tu pregunta… (Enter envía, Shift+Enter salto de línea)' : 'Conecta tu cuenta en Ajustes para preguntar';
    asistente.refrescar();
  }
  function pintar() {
    contexto();
    if (!historial.length) {
      hilo.innerHTML = `<div class="vacio-chat"><div class="emb grande" data-e="${ok ? 'vivo' : 'off'}" data-t="asis" aria-hidden="true">${EMB}</div><h2>¿Por dónde empezamos?</h2><p>Conozco el proceso, tus calificaciones y los datos del repositorio y de ClickUp.</p>
        <div class="sug-grid">${SUGERENCIAS.map(([t, d, i]) => `<button type="button" class="sug-k" data-r="${i}" style="--i:${i};--c:${['#f0a33a', '#2fa57c', '#7d8cff', '#e8577e'][i % 4]}"><span class="sug-n mono">${i + 1}</span><b>${t}</b><small>${d}</small></button>`).join('')}</div></div>`;
      return;
    }
    hilo.innerHTML = historial.map((m, i) => m.rol === 'yo'
      ? `<div class="msg yo"><div class="cuerpo-m">${esc(m.texto)}</div><small>${hora(m.t)}</small></div>`
      : m.rol === 'accion' ? tarjeta(m)
      : `<div class="msg bot ${m.error ? 'err' : ''}"><span class="av" aria-hidden="true">${m.error ? '!' : 'IA'}</span><div class="cuerpo-m">${m.pensando ? `<span class="pensa"><i></i><i></i><i></i></span> Consultando <span class="mono" data-seg>0 s</span>` : md(m.visible ?? m.texto)}
        ${!m.pensando && !m.error ? `<div class="pie-m"><small>${hora(m.t)}</small><button type="button" class="mini-b" data-copiar="${i}">Copiar</button></div>` : ''}
        ${m.acciones && !m.escribiendo ? `<div class="accion">${m.acciones.map((a, j) => `<button type="button" class="btn ${a.letra ? 'oscuro' : ''}" data-m="${i}" data-a="${j}">${a.letra ? `<b class="lt" data-l="${a.letra}">${a.letra}</b>` : ''}${esc(a.t)}</button>`).join('')}</div>` : ''}</div></div>`).join('');
    hilo.scrollTop = hilo.scrollHeight;
  }
  function tarjeta(c) {
    const [rt, rc] = RIESGO[c.riesgo] || ['ACCIÓN', 'lec'];
    const estados = { pendiente: 'Esperando tu aprobación', ejecutando: 'Ejecutando…', hecha: 'Hecha', rechazada: 'Rechazada', error: 'Con error' };
    return `<div class="msg acc ${c.estado}" data-id="${c.id}"><div class="acc-cab"><span class="riesgo ${rc}">${rt}</span><b>${esc(c.resumen)}</b><em class="est-a">${estados[c.estado] || c.estado}</em></div>
      ${c.motivo ? `<p class="acc-motivo">${esc(c.motivo)}</p>` : ''}
      <details><summary>Detalle</summary><pre>${esc(JSON.stringify(c.args, null, 2))}</pre></details>
      ${c.estado === 'pendiente' ? `<div class="acc-bot"><button type="button" class="btn primario" data-aprobar="${c.id}">Aprobar</button><button type="button" class="btn" data-rechazar="${c.id}">Rechazar</button></div>` : ''}
      ${c.estado === 'ejecutando' ? '<div class="acc-bot"><span class="pensa"><i></i><i></i><i></i></span></div>' : ''}
      ${c.salida ? `<details class="acc-sal" ${c.estado === 'error' ? 'open' : ''}><summary>Resultado</summary><pre>${esc(c.salida)}</pre></details>` : ''}</div>`;
  }
  function acciones(texto) {
    const id = store.get().seleccion, l = (texto.match(/LETRA:\s*([NPLF])\b/) || [])[1], limpio = texto.replace(/\n?LETRA:\s*[NPLF]\b.*$/s, '').trim();
    const a = [];
    if (limpio.length >= 40) a.push({ t: `Usar como justificación de PA ${id}`, f: () => { store.mutar((s) => { s.justificaciones[id] = limpio.slice(0, 600); }); toast('Justificación copiada; revísala'); } });
    if (l) a.push({ t: `Aplicar a PA ${id}`, letra: l, f: () => { store.mutar((s) => { s.ratings[id] = l; }); toast(`PA ${id} calificado ${l}`); } });
    return a.length ? a : null;
  }
  /** Revela la respuesta poco a poco (breve; se omite con movimiento reducido). */
  async function escribir(b) {
    const completo = b.texto.replace(/\n?LETRA:\s*[NPLF]\b.*$/s, '').trim();
    b.texto = completo; b.pensando = false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { b.visible = completo; return; }
    const pasos = Math.min(40, Math.ceil(completo.length / 6)), n = Math.ceil(completo.length / pasos);
    b.escribiendo = true;
    for (let i = 1; i <= pasos; i++) { b.visible = completo.slice(0, i * n); pintar(); await new Promise((r) => setTimeout(r, 22)); }
    b.visible = completo; b.escribiendo = false;
  }
  async function enviar(texto, etiqueta) {
    texto = (texto || '').trim();
    if (!texto || enCurso) return;
    if (!ok) { await sondear(); if (!ok) { toast('Conecta tu cuenta en Ajustes'); return; } }
    if (modoAgente) return enviarAgente(texto, etiqueta);
    enCurso = true;
    historial.push({ rol: 'yo', texto: etiqueta || texto, t: Date.now() });
    const b = { rol: 'bot', texto: '', pensando: true, t: Date.now() }; historial.push(b); pintar();
    const ini = Date.now(); clearInterval(reloj);
    reloj = setInterval(() => { const x = hilo.querySelector('[data-seg]'); if (x) x.textContent = Math.round((Date.now() - ini) / 1000) + ' s'; }, 500);
    try {
      const r = await preguntar({ pregunta: texto, estado: resumenEstado() });
      b.texto = r.respuesta; b.t = Date.now(); const ac = acciones(r.respuesta);
      await escribir(b); b.acciones = ac;
    } catch (err) { b.texto = 'No se pudo responder: ' + err.message; b.error = true; b.pensando = false; }
    clearInterval(reloj); enCurso = false; pintar();
  }
  // ----- Agente -----
  const hecha = (c) => ['hecha', 'rechazada', 'error'].includes(c.estado);
  function ejecutarApp(a) {
    const g = a.args;
    if (a.tipo === 'app.calificar') store.mutar((s) => { s.ratings[g.id] = g.letra; s.seleccion = g.id; });
    else if (a.tipo === 'app.justificar') store.mutar((s) => { s.justificaciones[g.id] = String(g.texto).slice(0, 600); });
    else if (a.tipo === 'app.adjuntar_evidencia') store.mutar((s) => { (s.evidencias[g.id] ||= []).push({ texto: String(g.texto).slice(0, 400), url: g.url || null, fecha: new Date().toISOString() }); });
    else if (a.tipo === 'app.resultado') store.mutar((s) => { s.resultados[g.id] = g.estado; });
    else if (a.tipo === 'app.cmmi_juicio') store.mutar((s) => { s.cmmi ||= { manual: {}, juicios: {}, alcance: {} }; const j = (s.cmmi.juicios[g.nivel] ||= {}); j.est = g.estado; if (g.justificacion) j.just = String(g.justificacion).slice(0, 300); });
    else if (a.tipo === 'app.ir') setTimeout(() => ir(g.vista), 300);
  }
  async function resolver(c, aprobar, grupo) {
    c.estado = aprobar ? 'ejecutando' : 'rechazada'; pintar();
    try {
      const r = await resolverAccion(c.id, aprobar);
      if (aprobar && c.cliente && r.ok) { ejecutarApp(c); }
      c.estado = !aprobar ? 'rechazada' : r.ok ? 'hecha' : 'error'; c.salida = c.cliente ? '' : r.salida;
    } catch (err) { c.estado = 'error'; c.salida = err.message; }
    pintar(); pintarRegistro();
    if (grupo.cards.every(hecha)) grupo.res();
  }
  async function pintarRegistro() {
    const reg = await registroAgente(), z = el.querySelector('#as-reg'); if (!z) return;
    z.innerHTML = reg.length ? reg.slice(0, 6).map((r) => `<div class="reg-fila"><span class="mono">${hora(new Date(r.t).getTime())}</span><b>${esc(r.tipo)}</b><em data-e="${esc(r.estado)}">${esc(r.estado)}</em></div>`).join('') : '<small class="nota-t">Sin acciones todavía.</small>';
  }
  async function enviarAgente(texto, etiqueta) {
    if (enCurso) return; enCurso = true;
    historial.push({ rol: 'yo', texto: etiqueta || texto, t: Date.now() }); conv.push({ rol: 'usuario', texto });
    try {
      for (let prof = 0; prof < 6; prof++) {
        const b = { rol: 'bot', texto: '', pensando: true, t: Date.now() }; historial.push(b); pintar();
        const ini = Date.now(); clearInterval(reloj);
        reloj = setInterval(() => { const x = hilo.querySelector('[data-seg]'); if (x) x.textContent = Math.round((Date.now() - ini) / 1000) + ' s'; }, 500);
        let r;
        try { r = await agente({ conversacion: conv, estado: resumenEstado() }); }
        catch (err) { b.texto = 'No se pudo responder: ' + err.message; b.error = true; b.pensando = false; pintar(); break; }
        clearInterval(reloj); b.t = Date.now(); b.texto = r.texto || (r.acciones.length ? 'Propongo estas acciones.' : ''); b.pensando = false;
        if (!b.texto) historial.splice(historial.indexOf(b), 1); else await escribir(b);
        conv.push({ rol: 'asistente', texto: JSON.stringify({ texto: r.texto, acciones: r.acciones.map((a) => ({ tipo: a.tipo, args: a.args })) }) });
        if (r.descartadas?.length) { historial.push({ rol: 'bot', texto: 'Descarté acciones no válidas: ' + r.descartadas.join('; '), t: Date.now(), error: true }); }
        if (!r.acciones.length) { pintar(); break; }
        const cards = r.acciones.map((a) => ({ rol: 'accion', ...a, estado: 'pendiente' })); historial.push(...cards); pintar();
        let res; const grupo = { cards, res: null }; const espera = new Promise((f) => { grupo.res = f; res = f; });
        const autoApp = !!store.get().ajustes.agenteAuto;
        for (const c of cards) { if (c.riesgo === 'lectura' || (c.riesgo === 'app' && autoApp)) resolver(c, true, grupo); }
        el._grupo = grupo; await espera; el._grupo = null;
        conv.push({ rol: 'resultado', texto: cards.map((c) => `${c.resumen} → ${c.estado}${c.salida ? '\n' + String(c.salida).slice(0, 3500) : ''}`).join('\n\n') });
        if (prof === 5) historial.push({ rol: 'bot', texto: 'Llegué al límite de pasos seguidos; dime si quieres continuar.', t: Date.now() });
      }
    } finally { clearInterval(reloj); enCurso = false; pintar(); pintarRegistro(); }
  }
  hilo.addEventListener('click', (ev) => {
    const ap = ev.target.closest('[data-aprobar]'), re = ev.target.closest('[data-rechazar]');
    const id = (ap || re)?.dataset[ap ? 'aprobar' : 'rechazar']; if (!id) return;
    const c = historial.find((x) => x.rol === 'accion' && x.id === id); if (c && c.estado === 'pendiente' && el._grupo) resolver(c, !!ap, el._grupo);
  });
  el.querySelector('#as-agente').onclick = () => { modoAgente = !modoAgente; contexto(); toast(modoAgente ? 'Modo agente: propone acciones y tú las apruebas' : 'Modo conversación: solo responde'); };
  const auto = () => { q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight, 140) + 'px'; };
  q.addEventListener('input', auto);
  q.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); form.requestSubmit(); } });
  form.onsubmit = (ev) => { ev.preventDefault(); const t = q.value; q.value = ''; auto(); enviar(t); };
  const rapida = (i) => enviar(RAPIDAS[i][1](), RAPIDAS[i][0]);
  el.querySelector('#as-rapidas').onclick = (ev) => { const b = ev.target.closest('[data-r]'); if (b) rapida(+b.dataset.r); };
  el.querySelector('#as-limpiar').onclick = () => { historial.length = 0; conv.length = 0; pintar(); q.focus(); };
  hilo.onclick = async (ev) => {
    const r = ev.target.closest('.sug-k'); if (r) return rapida(+r.dataset.r);
    const b = ev.target.closest('[data-m]'); if (b) return historial[+b.dataset.m].acciones[+b.dataset.a].f();
    const c = ev.target.closest('[data-copiar]'); if (c) { try { await navigator.clipboard.writeText(historial[+c.dataset.copiar].texto); toast('Respuesta copiada'); } catch { toast('El navegador bloqueó el portapapeles'); } }
  };
  contexto(); pintar(); await sondear(); q.focus(); pintarRegistro();
  const baja = store.suscribir(contexto);
  const t = setInterval(() => { if (!ok) sondear(); contexto(); }, 6000);
  return () => { clearInterval(t); clearInterval(reloj); baja(); };
}
