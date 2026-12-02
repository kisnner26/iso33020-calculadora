// Dashboard de KPI: aplicación aparte, con el mismo diseño, datos y módulos que la calculadora.
import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';
import { iconos } from '../js/ui/iconos.js';
import { iniciarVivo, hace } from '../js/ui/vivo.js';
import { aplicarApariencia, leerApariencia, guardarApariencia } from '../js/apariencia.js';
import { toast } from '../js/ui/toast.js';

const vistas = [
  { id: 'panel', nombre: 'Panel', icono: 'evidencia', fn: 'montarPanel' },
  { id: 'herramienta', nombre: 'Herramienta', icono: 'calculadora', fn: 'montarHerramienta' },
  { id: 'calidad', nombre: 'ISO 25010', icono: 'mejora', fn: 'montarCalidad' },
  { id: 'proceso', nombre: 'Proceso', icono: 'proceso', fn: 'montarProceso' },
  { id: 'informe', nombre: 'Informe', icono: 'informe', fn: 'montarInforme' },
];
const POSICIONES = [['left', 'posIzq', 'Izquierda'], ['top', 'posArr', 'Arriba'], ['bottom', 'posAbj', 'Abajo'], ['right', 'posDer', 'Derecha']];
const CLAVE_DOCK = 'iso33020:dash-dock';
const AVISO = 'dashboard académico · KPI de calidad ISO/IEC 25010 y del proceso de software · datos de GitHub y ClickUp';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const guardado = (() => { try { return JSON.parse(localStorage.getItem(CLAVE_DOCK)) || {}; } catch { return {}; } })();
let limpiar = null;
const raiz = () => document.getElementById('ventana');
const guardarDock = () => localStorage.setItem(CLAVE_DOCK, JSON.stringify({ pos: raiz().dataset.dock, oculto: raiz().dataset.oculto === 'true' }));
const herr = (id, icono, tip, i) => `<button type="button" class="dk herr-k oscura" id="${id}" data-tip="${tip}" aria-label="${tip}" style="--i:${i}">${iconos[icono]}</button>`;
const alternarLateral = () => { raiz().dataset.oculto = String(raiz().dataset.oculto !== 'true'); guardarDock(); };
const moverDock = (pos) => { raiz().dataset.dock = pos; raiz().dataset.oculto = 'false'; guardarDock(); pintarMenuPos(); };
const pintarMenuPos = () => document.querySelectorAll('#pos-menu [data-pos]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pos === raiz().dataset.dock)));
function alternarTema() { const a = leerApariencia(); a.fondo = a.fondo === 'papel' ? 'grafito' : 'papel'; guardarApariencia(a); aplicarApariencia(a); }
const pantallaCompleta = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => toast('El navegador no permitió pantalla completa')); };
const build = () => { const m = document.querySelector('meta[name=build]')?.content || ''; return m.startsWith('__') ? 'dev' : m.slice(0, 7); };

function construir() {
  document.getElementById('app').innerHTML = `
  <div class="app entrando" id="ventana" data-dock="${guardado.pos || 'left'}" data-oculto="${guardado.oculto ? 'true' : 'false'}">
    <nav class="dock" aria-label="Secciones">
      <div class="dock-in">
        <div class="dock-marca"><span class="linea"></span><div><b>KPI</b><small class="dash-marca-sub">PROCESO DE SOFTWARE</small></div></div>
        <div class="dock-grupo items">
          ${vistas.map((v, i) => `<a class="dk" href="#/${v.id}" data-vista="${v.id}" data-tip="${v.nombre} (⌘${i + 1})" style="--i:${i}">${iconos[v.icono]}<span class="etq">${v.nombre}</span><kbd>⌘${i + 1}</kbd><i class="led"></i></a>`).join('')}
          <a class="dk" href="../#/mejora" data-tip="Abrir la calculadora ISO/IEC 33020" style="--i:${vistas.length}">${iconos.calculadora}<span class="etq">Calculadora</span><kbd>↗</kbd><i class="led"></i></a>
        </div>
        <div class="dock-grupo herr">${herr('btn-max', 'pantalla', 'Pantalla completa', 5)}${herr('btn-tema', 'tema', 'Cambiar entre fondo oscuro y claro', 6)}</div>
      </div>
      <div class="pestana" role="group" aria-label="Barra de navegación">
        <button type="button" class="chev" id="pest-col" data-tip="Ocultar o mostrar (⌘\\)" aria-label="Ocultar o mostrar la barra">${iconos.chev}</button>
        <button type="button" class="mov" id="pest-mov" data-tip="Mover la barra" aria-label="Mover la barra" aria-haspopup="true">${iconos.mover}</button>
      </div>
      <div class="pos-menu" id="pos-menu" hidden role="group" aria-label="Posición de la barra"><small>Posición</small>${POSICIONES.map(([p, ic, n]) => `<button type="button" data-pos="${p}" data-tip="${n}" aria-label="${n}">${iconos[ic]}</button>`).join('')}</div>
    </nav>
    <main class="principal" id="principal" tabindex="-1"></main>
    <footer class="estado"><span class="nivel">KPI</span><span class="aviso">${AVISO}</span><span class="build mono" title="Versión publicada">${esc(build())}</span><span class="vivos" id="est-vivos"></span></footer>
    <div class="toast-zona"></div>
  </div>`;
  const q = (id) => document.getElementById(id);
  q('btn-max').onclick = pantallaCompleta; q('btn-tema').onclick = alternarTema; q('pest-col').onclick = alternarLateral;
  q('pest-mov').onclick = (e) => { e.stopPropagation(); const m = q('pos-menu'); m.hidden = !m.hidden; pintarMenuPos(); };
  q('pos-menu').addEventListener('click', (e) => { const b = e.target.closest('[data-pos]'); if (b) { moverDock(b.dataset.pos); q('pos-menu').hidden = true; } });
  document.addEventListener('pointerdown', (e) => { const m = q('pos-menu'); if (m && !m.hidden && !m.contains(e.target) && !q('pest-mov').contains(e.target)) m.hidden = true; });
}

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
  try { const m = await import('./vistas.js'); limpiar = (await m[v.fn](el)) || null; }
  catch (e) { console.error(e); el.innerHTML = `<div class="hoja"><section class="panel-i"><h2>No se pudo cargar «${esc(v.nombre)}»</h2><p class="mono">${esc(e?.message || e)}</p></section></div>`; }
}

addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey)) return;
  if (/^[1-5]$/.test(e.key)) { e.preventDefault(); location.hash = '#/' + vistas[+e.key - 1].id; }
  else if (e.key === '\\') { e.preventDefault(); alternarLateral(); }
});

aplicarApariencia();
construir(); pintarMenuPos();
const hora = (ms) => new Date(ms).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
iniciarVivo(document.getElementById('est-vivos'), [
  { id: 'github', nombre: 'GitHub', fuente: github, detalle: () => `<h4>GitHub</h4><dl><dt>Estado</dt><dd>${github.estado.estado}</dd><dt>Límite restante</dt><dd>${github.estado.restante ?? '–'}/${github.estado.limite ?? '–'}</dd></dl>` },
  { id: 'clickup', nombre: 'ClickUp', fuente: clickup, detalle: () => `<h4>ClickUp</h4><dl><dt>Snapshot</dt><dd>${clickup.estado.ultima ? hora(clickup.estado.ultima) + ' · ' + hace(clickup.estado.ultima) : '–'}</dd><dt>Tareas</dt><dd>${clickup.datos?.resumen?.total ?? '–'}</dd></dl>` },
]);
github.iniciar(); clickup.iniciar();
addEventListener('hashchange', enrutar);
enrutar();
