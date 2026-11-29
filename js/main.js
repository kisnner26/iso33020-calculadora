import { iconos } from './ui/iconos.js';
import { iniciarTooltips } from './ui/tooltip.js';
import { toast } from './ui/toast.js';
import { store } from './store.js';
import { github } from './github.js';
import { clickup } from './clickup.js';
import { iniciarVivo, hace } from './ui/vivo.js';
import { abrirAjustes } from './ui/ajustes.js';
import { abrirPaleta } from './ui/paleta.js';
import { nivelAlcanzado, contarCalificados } from './calculo.js';

export const vistas = [
  { id: 'proceso', nombre: 'Proceso', icono: 'proceso', modulo: './vistas/proceso.js' },
  { id: 'calculadora', nombre: 'Calculadora', icono: 'calculadora', modulo: './vistas/calculadora.js' },
  { id: 'evidencia', nombre: 'Evidencia', icono: 'evidencia', modulo: './vistas/evidencia.js' },
  { id: 'brechas', nombre: 'Brechas', icono: 'brechas', modulo: './vistas/brechas.js' },
  { id: 'informe', nombre: 'Informe', icono: 'informe', modulo: './vistas/informe.js' },
];

const AVISO = 'autoevaluación académica simplificada · no equivale a evaluación de conformidad ISO/IEC 33002 ni a certificación';
let limpiar = null;
let primeraVez = !sessionStorage.getItem('iso33020:arranque');

export function ir(id) { location.hash = '#/' + id; }

export function aplicarTema(t) {
  document.documentElement.dataset.tema = t;
  localStorage.setItem('iso33020:tema', t);
}
export function alternarTema() { aplicarTema(document.documentElement.dataset.tema === 'claro' ? 'oscuro' : 'claro'); }

function temaInicial() {
  const g = localStorage.getItem('iso33020:tema');
  if (g) return g;
  return matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'oscuro';
}

function construir() {
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="ventana ${primeraVez ? 'entrando' : ''}" id="ventana">
    <header class="titulo">
      <div class="semaforo"><button class="c" aria-label="Cerrar (decorativo)" tabindex="-1"></button><button class="m" aria-label="Minimizar (decorativo)" tabindex="-1"></button><button class="x" id="btn-max" aria-label="Pantalla completa" data-tip="Pantalla completa"></button></div>
      <div class="titulo-txt">ISO/IEC 33020 · Verificación · sistema-evaluaciones</div>
      <div class="titulo-acciones"><button class="btn-icono" id="btn-paleta" aria-label="Abrir paleta de comandos">${iconos.paleta}<kbd>⌘K</kbd></button></div>
    </header>
    <div class="cuerpo">
      <nav class="lateral" aria-label="Secciones">
        ${vistas.map((v, i) => `<a href="#/${v.id}" data-vista="${v.id}">${iconos[v.icono]}<span class="etq">${v.nombre}</span><span class="atajo">⌘${i + 1}</span></a>`).join('')}
        <div class="espacio"></div>
        <div class="pie-lateral">
          <button class="item" id="btn-ajustes" data-tip="Ajustes">${iconos.ajustes}<span class="etq">Ajustes</span></button>
          <button class="item" id="btn-tema" data-tip="Cambiar tema">${iconos.tema}<span class="etq">Tema</span></button>
          <button class="item" id="btn-lateral" data-tip="Colapsar barra (⌘\\)">${iconos.colapsar}<span class="etq">Colapsar</span></button>
        </div>
      </nav>
      <main class="principal" id="principal" tabindex="-1"></main>
    </div>
    <footer class="estado">
      <span class="nivel" id="est-nivel">Nivel –</span>
      <span id="est-attr">0/9 atributos</span>
      <span class="aviso">${AVISO}</span>
      <span class="vivos" id="est-vivos"></span>
    </footer>
    <button type="button" class="btn salir-pres" id="btn-salir-pres">Salir de presentación</button>
    <div class="toast-zona"></div>
  </div>`;
  document.getElementById('btn-tema').onclick = alternarTema;
  document.getElementById('btn-ajustes').onclick = abrirAjustes;
  document.getElementById('btn-paleta').onclick = paleta;
  document.getElementById('btn-salir-pres').onclick = presentacion;
  document.getElementById('btn-lateral').onclick = alternarLateral;
  document.getElementById('btn-max').onclick = pantallaCompleta;
  if (primeraVez) sessionStorage.setItem('iso33020:arranque', '1');
}

export function presentacion() {
  const on = document.getElementById('ventana').classList.toggle('presentacion');
  toast(on ? 'Modo presentación activado' : 'Modo presentación desactivado');
}
export function paleta() { abrirPaleta({ vistas, ir, tema: alternarTema, presentacion, pantallaCompleta, lateral: alternarLateral, ajustes: abrirAjustes }); }

export function alternarLateral() { document.getElementById('ventana').classList.toggle('lateral-min'); }
export function pantallaCompleta() {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => toast('El navegador no permitió pantalla completa'));
}

async function enrutar() {
  const id = (location.hash.match(/^#\/([a-z]+)/) || [])[1];
  const v = vistas.find((x) => x.id === id) || vistas[0];
  if (!id) { history.replaceState(null, '', '#/' + v.id); }
  document.querySelectorAll('.lateral a').forEach((a) => (a.dataset.vista === v.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const cont = document.getElementById('principal');
  if (limpiar) { try { limpiar(); } catch {} limpiar = null; }
  cont.innerHTML = '';
  const el = document.createElement('section');
  el.className = 'vista'; el.dataset.vista = v.id; el.setAttribute('aria-label', v.nombre);
  cont.append(el);
  try {
    const m = await import(v.modulo);
    limpiar = (await m.montar(el)) || null;
  } catch (e) {
    console.error(e);
    el.textContent = 'No se pudo cargar la vista.';
  }
}

function atajosGlobales() {
  addEventListener('keydown', (e) => {
    const meta = e.metaKey || e.ctrlKey;
    if (!meta) return;
    if (e.key.toLowerCase() === 'k') { e.preventDefault(); paleta(); return; }
    if (e.shiftKey && e.key.toLowerCase() === 'p') { e.preventDefault(); presentacion(); return; }
    if (/^[1-5]$/.test(e.key)) { e.preventDefault(); ir(vistas[+e.key - 1].id); }
    else if (e.key === '\\') { e.preventDefault(); alternarLateral(); }
    else if (e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); if (e.shiftKey ? store.rehacer() : store.deshacer()) toast(e.shiftKey ? 'Rehecho' : 'Deshecho'); }
  });
}

function pintarEstado() {
  const e = store.get();
  document.getElementById('est-nivel').textContent = 'Nivel ' + nivelAlcanzado(e.ratings).nivel;
  document.getElementById('est-attr').textContent = contarCalificados(e.ratings) + '/9 atributos';
}

aplicarTema(temaInicial());
construir();
iniciarTooltips();
atajosGlobales();
pintarEstado();
store.suscribir(pintarEstado);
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
export const fuentesVivas = [
  { id: 'github', nombre: 'GitHub', fuente: github, detalle: dlGithub },
  { id: 'clickup', nombre: 'ClickUp', fuente: clickup, detalle: dlClickup },
];
iniciarVivo(document.getElementById('est-vivos'), fuentesVivas);
github.iniciar();
clickup.iniciar();
addEventListener('hashchange', () => { github.cancelar(); github.refrescar(); });
addEventListener('hashchange', enrutar);
enrutar();
