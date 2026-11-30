import { iconos } from './ui/iconos.js';
import { iniciarTooltips } from './ui/tooltip.js';
import { toast } from './ui/toast.js';
import { store } from './store.js';
import { github } from './github.js';
import { clickup } from './clickup.js';
import { nivelAlcanzado, contarCalificados } from './calculo.js';
import { iniciarVivo, hace } from './ui/vivo.js';
import { abrirAjustes } from './ui/ajustes.js';
import { abrirPaleta } from './ui/paleta.js';
import { abrirPiloto } from './ui/piloto.js';
import { leerEnlace } from './compartir.js';
import { asistente, recogerToken } from './puente.js';
import { aplicarApariencia, leerApariencia, guardarApariencia } from './apariencia.js';

export const vistas = [
  { id: 'proceso', nombre: 'Proceso', icono: 'proceso', modulo: './vistas/proceso.js' },
  { id: 'calculadora', nombre: 'Calculadora', icono: 'calculadora', modulo: './vistas/calculadora.js' },
  { id: 'evidencia', nombre: 'Evidencia', icono: 'evidencia', modulo: './vistas/evidencia.js' },
  { id: 'brechas', nombre: 'Brechas', icono: 'brechas', modulo: './vistas/brechas.js' },
  { id: 'informe', nombre: 'Informe', icono: 'informe', modulo: './vistas/informe.js' },
  { id: 'cmmi', nombre: 'CMMI', icono: 'cmmi', modulo: './vistas/cmmi.js' },
  { id: 'mejora', nombre: 'Mejora', icono: 'mejora', modulo: './vistas/mejora.js' },
  { id: 'asistente', nombre: 'Asistente', icono: 'asistente', modulo: './vistas/asistente.js' },
];

const AVISO = 'autoevaluación académica simplificada · no equivale a evaluación de conformidad ISO/IEC 33002 ni a certificación';
const POSICIONES = [['left', 'posIzq', 'Izquierda'], ['top', 'posArr', 'Arriba'], ['bottom', 'posAbj', 'Abajo'], ['right', 'posDer', 'Derecha']];
let limpiar = null;
const primeraVez = !sessionStorage.getItem('iso33020:arranque');
const dockGuardado = (() => { try { return JSON.parse(localStorage.getItem('iso33020:dock')) || {}; } catch { return {}; } })();

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function ir(id) { location.hash = '#/' + id; }

export function aplicarTema() { aplicarApariencia(); }
export function alternarTema() { const a = leerApariencia(); a.fondo = a.fondo === 'papel' ? 'grafito' : 'papel'; guardarApariencia(a); aplicarApariencia(a); }

const raiz = () => document.getElementById('ventana');
function guardarDock() { localStorage.setItem('iso33020:dock', JSON.stringify({ pos: raiz().dataset.dock, oculto: raiz().dataset.oculto === 'true' })); }
export function alternarLateral() { const r = raiz(); r.dataset.oculto = String(r.dataset.oculto !== 'true'); guardarDock(); }
export function moverDock(pos) { raiz().dataset.dock = pos; raiz().dataset.oculto = 'false'; guardarDock(); pintarMenuPos(); }

export function presentacion() {
  const on = raiz().classList.toggle('presentacion');
  toast(on ? 'Modo presentación activado' : 'Modo presentación desactivado');
}
export function paleta() { abrirPaleta({ vistas, ir, tema: alternarTema, presentacion, pantallaCompleta, lateral: alternarLateral, ajustes: abrirAjustes, mover: moverDock }); }
export function pantallaCompleta() {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => toast('El navegador no permitió pantalla completa'));
}

const herr = (id, icono, tip, extra = '') => `<button type="button" class="dk herr-k oscura" id="${id}" data-tip="${tip}" aria-label="${tip}" style="--i:${extra}">${iconos[icono]}</button>`;

function construir() {
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="app ${primeraVez ? 'entrando' : ''}" id="ventana" data-dock="${dockGuardado.pos || 'left'}" data-oculto="${dockGuardado.oculto ? 'true' : 'false'}">
    <nav class="dock" aria-label="Secciones">
      <div class="dock-in">
        <div class="dock-marca"><span class="linea"></span><div><b>ISO 33020</b><small>VERIFICACIÓN 6.4.9</small></div></div>
        <div class="dock-grupo items">
          ${vistas.map((v, i) => `<a class="dk" href="#/${v.id}" data-vista="${v.id}" data-tip="${v.nombre} (⌘${i + 1})" style="--i:${i}">${iconos[v.icono]}<span class="etq">${v.nombre}</span><kbd>⌘${i + 1}</kbd><i class="led"></i></a>`).join('')}
        </div>
        <div class="dock-grupo herr">
          ${herr('btn-piloto', 'piloto', 'Piloto automático: resuelve la actividad paso por paso', 5)}${herr('btn-paleta', 'paleta', 'Paleta de comandos (⌘K)', 6)}
          ${herr('btn-max', 'pantalla', 'Pantalla completa', 8)}${herr('btn-tema', 'tema', 'Cambiar entre fondo oscuro y claro', 9)}${herr('btn-ajustes', 'ajustes', 'Ajustes', 10)}
        </div>
      </div>
      <div class="pestana" role="group" aria-label="Barra de navegación">
        <button type="button" class="chev" id="pest-col" data-tip="Ocultar o mostrar (⌘\\)" aria-label="Ocultar o mostrar la barra">${iconos.chev}</button>
        <button type="button" class="mov" id="pest-mov" data-tip="Mover la barra" aria-label="Mover la barra" aria-haspopup="true">${iconos.mover}</button>
      </div>
      <div class="pos-menu" id="pos-menu" hidden role="group" aria-label="Posición de la barra"><small>Posición</small>${POSICIONES.map(([p, ic, n]) => `<button type="button" data-pos="${p}" data-tip="${n}" aria-label="${n}">${iconos[ic]}</button>`).join('')}</div>
    </nav>
    <main class="principal" id="principal" tabindex="-1"></main>
    <footer class="estado">
      <span class="nivel" id="est-nivel">Nivel –</span><span id="est-attr">0/9 atributos</span>
      <span class="aviso">${AVISO}</span><span class="build mono" title="Versión publicada">${document.querySelector('meta[name=build]')?.content?.startsWith('__') ? 'dev' : (document.querySelector('meta[name=build]')?.content || '')}</span><span class="vivos" id="est-vivos"></span>
    </footer>
    <button type="button" class="btn salir-pres" id="btn-salir-pres">Salir de presentación</button>
    <div class="toast-zona"></div>
  </div>`;
  const q = (id) => document.getElementById(id);
  q('btn-piloto').onclick = abrirPiloto; q('btn-paleta').onclick = paleta; q('btn-max').onclick = pantallaCompleta;
  q('btn-tema').onclick = alternarTema; q('btn-ajustes').onclick = abrirAjustes; q('btn-salir-pres').onclick = presentacion;
  q('pest-col').onclick = alternarLateral;
  q('pest-mov').onclick = (e) => { e.stopPropagation(); const m = q('pos-menu'); m.hidden = !m.hidden; pintarMenuPos(); };
  q('pos-menu').addEventListener('click', (e) => { const b = e.target.closest('[data-pos]'); if (b) { moverDock(b.dataset.pos); q('pos-menu').hidden = true; } });
  document.addEventListener('pointerdown', (e) => { const m = q('pos-menu'); if (m && !m.hidden && !m.contains(e.target) && !q('pest-mov').contains(e.target)) m.hidden = true; });
  if (primeraVez) sessionStorage.setItem('iso33020:arranque', '1');
}
function pintarMenuPos() { document.querySelectorAll('#pos-menu [data-pos]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pos === raiz().dataset.dock))); }

async function enrutar() {
  const id = (location.hash.match(/^#\/([a-z]+)/) || [])[1];
  const v = vistas.find((x) => x.id === id) || vistas[0];
  if (!id) history.replaceState(null, '', '#/' + v.id);
  document.querySelectorAll('.dk[data-vista]').forEach((a) => (a.dataset.vista === v.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const cont = document.getElementById('principal');
  if (limpiar) { try { limpiar(); } catch { /* vista ya desmontada */ } limpiar = null; }
  cont.innerHTML = '';
  const el = document.createElement('section');
  el.className = 'vista'; el.dataset.vista = v.id; el.setAttribute('aria-label', v.nombre);
  cont.append(el);
  try { const m = await import(v.modulo); limpiar = (await m.montar(el)) || null; }
  catch (e) {
    console.error(e);
    const u = new URL(location.href); u.searchParams.set('r', Date.now());
    el.innerHTML = `<div class="hoja"><section class="panel-i"><h2>No se pudo cargar «${esc(v.nombre)}»</h2><p class="mono" style="word-break:break-word">${esc(e?.message || e)}</p><p><a class="btn primario" href="${esc(u.toString())}" style="text-decoration:none;display:inline-block">Recargar con la versión más reciente</a></p></section></div>`;
  }
}

function atajosGlobales() {
  addEventListener('keydown', (e) => {
    const meta = e.metaKey || e.ctrlKey;
    if (!meta) return;
    const k = e.key.toLowerCase();
    if (k === 'k') { e.preventDefault(); paleta(); }
    else if (e.shiftKey && k === 'p') { e.preventDefault(); presentacion(); }
    else if (/^[1-8]$/.test(e.key)) { e.preventDefault(); ir(vistas[+e.key - 1].id); }
    else if (e.key === '\\') { e.preventDefault(); alternarLateral(); }
    else if (k === 'z' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); if (e.shiftKey ? store.rehacer() : store.deshacer()) toast(e.shiftKey ? 'Rehecho' : 'Deshecho'); }
  });
}

function pintarEstado() {
  const e = store.get();
  document.getElementById('est-nivel').textContent = 'NIVEL ' + nivelAlcanzado(e.ratings).nivel;
  document.getElementById('est-attr').textContent = contarCalificados(e.ratings) + '/9 atributos';
}

const hora = (ms) => new Date(ms).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
const dlGithub = () => {
  const s = github.estado, d = github.datos, u = d?.ci?.ultimo;
  return `<h4>GitHub</h4><dl><dt>Último run de CI</dt><dd>${u ? `<a href="${u.url}" target="_blank" rel="noopener">${u.conclusion}</a> · ${hace(new Date(u.fecha).getTime())}` : '–'}</dd>
    <dt>Límite restante</dt><dd>${s.restante ?? '–'}/${s.limite ?? '–'}</dd><dt>Reinicia</dt><dd>${s.reinicio ? hora(s.reinicio) : '–'}</dd>
    <dt>Estado</dt><dd>${s.estado}${s.error ? ' · ' + s.error : ''}</dd></dl>`;
};
const dlClickup = () => {
  const s = clickup.estado, d = clickup.datos;
  return `<h4>ClickUp</h4><dl><dt>Snapshot generado</dt><dd>${s.ultima ? hora(s.ultima) + ' · ' + hace(s.ultima) : '–'}</dd>
    <dt>Tareas (6 listas)</dt><dd>${d?.resumen?.total ?? '–'}</dd><dt>Revisado</dt><dd>${s.revisado ? hace(s.revisado) : '–'}</dd>
    <dt>Estado</dt><dd>${s.estado}${s.error ? ' · ' + s.error : ''}</dd></dl>`;
};
const dlAsistente = () => {
  const s = asistente.estado, d = s.datos;
  return `<h4>Asistente</h4><dl><dt>Puente local</dt><dd>${s.estado === 'error' ? 'no encontrado' : 'activo'}</dd><dt>Cuenta</dt><dd>${s.detalle}</dd>
    <dt>Contexto</dt><dd>${d?.archivos ? d.archivos + ' archivos' : '–'}</dd></dl><p style="margin:8px 0 0"><a href="#/asistente">Abrir asistente</a></p>`;
};
export const fuentesVivas = [
  { id: 'github', nombre: 'GitHub', fuente: github, detalle: dlGithub },
  { id: 'clickup', nombre: 'ClickUp', fuente: clickup, detalle: dlClickup },
  { id: 'asistente', nombre: 'Asistente', fuente: asistente, detalle: dlAsistente, texto: (s) => s.detalle },
];

recogerToken();
aplicarApariencia();
construir(); pintarMenuPos();
iniciarTooltips(); atajosGlobales();
pintarEstado(); store.suscribir(pintarEstado);
iniciarVivo(document.getElementById('est-vivos'), fuentesVivas);
github.iniciar(); clickup.iniciar(); asistente.iniciar();
addEventListener('hashchange', () => { github.cancelar(); github.refrescar(); });
addEventListener('hashchange', enrutar);
enrutar();
// Evaluación compartida por enlace: se pide confirmación antes de reemplazar la actual.
leerEnlace().then((ev) => {
  if (!ev || ev.version !== 1 || typeof ev.ratings !== 'object') return;
  const d = document.createElement('dialog'); d.className = 'ajustes';
  d.innerHTML = `<h2>Evaluación compartida</h2><p>Este enlace trae una evaluación (${Object.keys(ev.ratings).length}/9 atributos calificados). Si la abres, reemplaza la que tienes ahora; podrás deshacerlo con <kbd>⌘Z</kbd>.</p><div class="acciones"><button class="btn" type="button" id="cp-no">Cancelar</button><button class="btn primario" type="button" id="cp-si">Abrir</button></div>`;
  document.getElementById('ventana').append(d); d.showModal();
  d.querySelector('#cp-no').onclick = () => { d.close(); d.remove(); };
  d.querySelector('#cp-si').onclick = () => { store.importar(JSON.stringify(ev)); d.close(); d.remove(); toast('Evaluación importada'); };
});
