// Dashboard de KPI: aplicación aparte, con el mismo diseño, datos y módulos que la calculadora.
import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';
import { iconos } from '../js/ui/iconos.js';
import { iniciarVivo, hace } from '../js/ui/vivo.js';
import { aplicarApariencia, leerApariencia, guardarApariencia } from '../js/apariencia.js';
import { toast } from '../js/ui/toast.js';
import { autoMedir } from './comun.js';
import { leerCopia, desdeCopiaLocal } from './fuentes.js';

const vistas = [
  { id: 'aspecto', nombre: 'Aspecto', icono: 'proceso', fn: 'montarAspecto' },
  { id: 'kpis', nombre: 'KPI y medición', icono: 'brechas', fn: 'montarKpis' },
  { id: 'dashboard', nombre: 'Dashboard', icono: 'evidencia', fn: 'montarDashboard' },
  { id: 'herramienta', nombre: 'Herramienta', icono: 'calculadora', fn: 'montarHerramienta' },
  { id: 'calidad', nombre: 'ISO 25010', icono: 'mejora', fn: 'montarCalidad' },
  { id: 'proceso', nombre: 'Proceso', icono: 'informe', fn: 'montarProceso' },
];
const POSICIONES = [['left', 'posIzq', 'Izquierda'], ['top', 'posArr', 'Arriba'], ['bottom', 'posAbj', 'Abajo'], ['right', 'posDer', 'Derecha']];
const CLAVE_DOCK = 'iso33020:dash-dock';
const AVISO = 'autoevaluación académica simplificada';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const guardado = (() => { try { return JSON.parse(localStorage.getItem(CLAVE_DOCK)) || {}; } catch { return {}; } })();
let limpiar = null;
let ruta = 0;
const raiz = () => document.getElementById('ventana');
const guardarDock = () => localStorage.setItem(CLAVE_DOCK, JSON.stringify({ pos: raiz().dataset.dock, oculto: raiz().dataset.oculto === 'true' }));
const herr = (id, icono, tip, i) => `<button type="button" class="dk herr-k oscura" id="${id}" data-tip="${tip}" aria-label="${tip}" style="--i:${i}">${iconos[icono]}</button>`;
function sincronizarDock() {
  const oculto = raiz().dataset.oculto === 'true';
  document.querySelector('.dock-in').inert = oculto;
  document.getElementById('pest-col').setAttribute('aria-expanded', String(!oculto));
}
const alternarLateral = () => { raiz().dataset.oculto = String(raiz().dataset.oculto !== 'true'); guardarDock(); sincronizarDock(); };
const moverDock = (pos) => { raiz().dataset.dock = pos; raiz().dataset.oculto = 'false'; guardarDock(); pintarMenuPos(); sincronizarDock(); };
const pintarMenuPos = () => document.querySelectorAll('#pos-menu [data-pos]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pos === raiz().dataset.dock)));
function aplicarTema(a = leerApariencia()) {
  aplicarApariencia(a);
  document.documentElement.dataset.tema = a.fondo === 'papel' ? 'papel' : 'oscuro';
  document.getElementById('btn-tema')?.setAttribute('aria-pressed', String(a.fondo === 'papel'));
}
function alternarTema() {
  const a = leerApariencia();
  a.fondo = a.fondo === 'papel' ? 'grafito' : 'papel';
  guardarApariencia(a);
  aplicarTema(a);
}
const pantallaCompleta = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => toast('El navegador no permitió pantalla completa')); };
const build = () => { const m = document.querySelector('meta[name=build]')?.content || ''; return m.startsWith('__') ? 'dev' : m.slice(0, 7); };

function construir() {
  document.getElementById('app').innerHTML = `
  <div class="app entrando" id="ventana" data-dock="${POSICIONES.some(([p]) => p === guardado.pos) ? guardado.pos : 'left'}" data-oculto="${guardado.oculto ? 'true' : 'false'}">
    <nav class="dock" aria-label="Secciones">
      <div class="dock-in">
        <div class="dock-marca"><span class="linea"></span><div><b>KPI</b><small class="dash-marca-sub">PROCESO DE SOFTWARE</small></div></div>
        <div class="dock-grupo items">
          ${vistas.map((v, i) => `<a class="dk" href="#/${v.id}" data-vista="${v.id}" aria-label="${v.nombre} ⌘${i + 1}" aria-keyshortcuts="Meta+${i + 1} Control+${i + 1}" data-tip="${v.nombre} (⌘${i + 1})" style="--i:${i}">${iconos[v.icono]}<span class="etq">${v.nombre}</span> <kbd aria-hidden="true">⌘${i + 1}</kbd><i class="led"></i></a>`).join('')}
        </div>
        <div class="dock-grupo herr">${herr('btn-max', 'pantalla', 'Pantalla completa', 5)}${herr('btn-tema', 'tema', 'Cambiar entre fondo oscuro y claro', 6)}</div>
      </div>
      <div class="pestana" role="group" aria-label="Barra de navegación">
        <button type="button" class="chev" id="pest-col" data-tip="Ocultar o mostrar (⌘\\)" aria-label="Ocultar o mostrar la barra">${iconos.chev}</button>
        <button type="button" class="mov" id="pest-mov" aria-controls="pos-menu" aria-expanded="false" data-tip="Mover la barra" aria-label="Mover la barra">${iconos.mover}</button>
      </div>
      <div class="pos-menu" id="pos-menu" hidden role="group" aria-label="Posición de la barra"><small>Posición</small>${POSICIONES.map(([p, ic, n]) => `<button type="button" data-pos="${p}" data-tip="${n}" aria-label="${n}">${iconos[ic]}</button>`).join('')}</div>
    </nav>
    <main class="principal" id="principal" tabindex="-1"></main>
    <footer class="estado"><span class="nivel">KPI</span><span class="aviso">${AVISO}</span><span class="build mono" title="Versión publicada">${esc(build())}</span><span class="vivos" id="est-vivos"></span></footer>
    <div class="toast-zona"></div>
  </div>`;
  const q = (id) => document.getElementById(id);
  q('btn-max').onclick = pantallaCompleta; q('btn-tema').onclick = alternarTema; q('pest-col').onclick = alternarLateral;
  const menu = q('pos-menu'), botonMenu = q('pest-mov');
  const mostrarMenu = (mostrar) => {
    menu.hidden = !mostrar;
    botonMenu.setAttribute('aria-expanded', String(mostrar));
  };
  botonMenu.onclick = () => mostrarMenu(menu.hidden);
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pos]');
    if (b) { moverDock(b.dataset.pos); mostrarMenu(false); botonMenu.focus(); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !botonMenu.contains(e.target)) mostrarMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { mostrarMenu(false); botonMenu.focus(); }
  });
}

async function enrutar() {
  const turno = ++ruta;
  const id = (location.hash.match(/^#\/([a-z]+)/) || [])[1];
  const v = vistas.find((x) => x.id === id) || vistas.find((x) => x.id === 'dashboard');
  if (id !== v.id) history.replaceState(null, '', '#/' + v.id);
  document.querySelectorAll('.dk[data-vista]').forEach((a) => (a.dataset.vista === v.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const cont = document.getElementById('principal');
  if (limpiar) { try { limpiar(); } catch { /* vista ya desmontada */ } limpiar = null; }
  cont.innerHTML = '';
  const el = document.createElement('section');
  el.className = 'vista'; el.dataset.vista = v.id; el.tabIndex = 0; el.setAttribute('aria-label', v.nombre);
  cont.append(el);
  try {
    const m = await import('./vistas.js');
    if (turno !== ruta) return;
    const desmontar = await m[v.fn](el);
    if (turno !== ruta) { desmontar?.(); return; }
    limpiar = desmontar || null;
    if (turno > 1) el.focus({ preventScroll: true });
  }
  catch (e) { if (turno !== ruta) return; console.error(e); el.innerHTML = `<div class="hoja"><section class="panel-i"><h2>No se pudo cargar «${esc(v.nombre)}»</h2><p class="mono">${esc(e?.message || e)}</p></section></div>`; }
}

addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || !(e.metaKey || e.ctrlKey)) return;
  if (/^[1-6]$/.test(e.key)) { e.preventDefault(); location.hash = '#/' + vistas[+e.key - 1].id; }
  else if (e.key === '\\') { e.preventDefault(); alternarLateral(); }
});

construir(); aplicarTema(); pintarMenuPos(); sincronizarDock();
const hora = (ms) => new Date(ms).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
iniciarVivo(document.getElementById('est-vivos'), [
  { id: 'github', nombre: 'GitHub', fuente: github, detalle: () => `<h4>GitHub</h4><dl><dt>Estado</dt><dd>${github.estado.estado}</dd><dt>Límite restante</dt><dd>${github.estado.restante ?? '–'}/${github.estado.limite ?? '–'}</dd></dl>` },
  { id: 'clickup', nombre: 'ClickUp', fuente: clickup, detalle: () => `<h4>ClickUp</h4><dl><dt>Copia publicada</dt><dd>${clickup.estado.ultima ? hora(clickup.estado.ultima) + ' · ' + hace(clickup.estado.ultima) : '–'}</dd><dt>Tareas</dt><dd>${clickup.datos?.resumen?.total ?? '–'}</dd></dl>` },
]);
addEventListener('vivo', autoMedir);
const opcionesFuentes = { leerCopia, esCopiaLocal: desdeCopiaLocal };
github.iniciar(opcionesFuentes);
clickup.iniciar(opcionesFuentes);
addEventListener('hashchange', enrutar);
enrutar();
