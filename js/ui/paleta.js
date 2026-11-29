// Paleta de comandos (⌘K): saltar de vista, elegir atributo, calificar ("pa 2.2 l"), tema, exportar.
import { store } from '../store.js';
import { ATRIBUTOS, ESCALA, idsAtributos } from '../modelo.js';
import { construirMarkdown } from '../exportar.js';
import { descargar } from './descarga.js';
import { toast } from './toast.js';
import { abrirTutorial } from './tutorial.js';
import { abrirAutocompletar } from './auto.js';
import { abrirPiloto } from './piloto.js';
import { iniciarRecorrido } from './recorrido.js';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
let abierta = false;

export function abrirPaleta(api) {
  if (abierta) return;
  abierta = true;
  const prev = document.activeElement;
  const d = document.createElement('div');
  d.className = 'paleta-fondo';
  d.innerHTML = `<div class="paleta" role="dialog" aria-modal="true" aria-label="Paleta de comandos">
    <input type="text" id="pal-q" role="combobox" aria-expanded="true" aria-controls="pal-lista" aria-autocomplete="list" placeholder="Buscar comando, atributo o escribir «pa 2.2 l»" autocomplete="off" spellcheck="false">
    <ul id="pal-lista" role="listbox"></ul><div class="pal-pie"><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> ejecutar</span><span><kbd>Esc</kbd> cerrar</span></div></div>`;
  document.getElementById('ventana').append(d);
  const q = d.querySelector('#pal-q'), ul = d.querySelector('#pal-lista');
  let items = [], sel = 0;

  function comandos(texto) {
    const c = [];
    for (const v of api.vistas) c.push({ t: `Ir a ${v.nombre}`, k: `⌘${api.vistas.indexOf(v) + 1}`, f: () => api.ir(v.id) });
    for (const a of ATRIBUTOS) c.push({ t: `Atributo PA ${a.id} ${a.nombre}`, k: a.id, f: () => { store.mutar((s) => { s.seleccion = a.id; }, { historia: false }); api.ir('calculadora'); } });
    for (const [p, n] of [['left','izquierda'],['right','derecha'],['top','arriba'],['bottom','abajo']]) c.push({ t: `Mover la barra a ${n}`, f: () => api.mover(p) });
    c.push({ t: 'Cambiar fondo grafito o papel', f: api.tema }, { t: 'Modo presentación', k: '⌘⇧P', f: api.presentacion }, { t: 'Pantalla completa', f: api.pantallaCompleta },
      { t: 'Ocultar o mostrar la barra', k: '⌘\\', f: api.lateral }, { t: 'Ajustes', f: api.ajustes }, { t: 'Piloto automático: resolver la actividad paso por paso', f: abrirPiloto }, { t: 'Recorrido de presentación', f: iniciarRecorrido }, { t: 'Abrir tutorial', f: () => abrirTutorial() }, { t: 'Autocompletar calificaciones con datos en vivo', f: abrirAutocompletar },
      { t: 'Deshacer', k: '⌘Z', f: () => toast(store.deshacer() ? 'Deshecho' : 'Nada que deshacer') }, { t: 'Rehacer', k: '⌘⇧Z', f: () => toast(store.rehacer() ? 'Rehecho' : 'Nada que rehacer') },
      { t: 'Exportar informe en Markdown', f: () => descargar(`iso33020-verificacion-${store.get().fecha}.md`, construirMarkdown(store.get()), 'text/markdown') },
      { t: 'Exportar evaluación en JSON', f: () => descargar(`iso33020-verificacion-${store.get().fecha}.json`, store.exportar(), 'application/json') });
    // Calificar: "pa 2.2 l", "2.2 f", "pa22 p"
    const m = norm(texto).trim().match(/^(?:pa\s*)?([1-5])\.?([1-2])\s+([nplf])$/);
    if (m) {
      const id = `${m[1]}.${m[2]}`, letra = m[3].toUpperCase(), info = ESCALA.find((e) => e.letra === letra);
      if (idsAtributos.includes(id)) c.unshift({ t: `Calificar PA ${id} como ${letra} (${info.nombre})`, k: 'Enter', f: () => { store.mutar((s) => { s.ratings[id] = letra; s.seleccion = id; }); toast(`PA ${id} calificado ${letra}; escribe su justificación`); } });
    }
    const toks = norm(texto).split(/\s+/).filter(Boolean);
    return c.filter((x) => toks.every((t) => norm(x.t).includes(t)) || x.t.startsWith('Calificar'));
  }
  function pintar() {
    items = comandos(q.value).slice(0, 12); sel = Math.min(sel, Math.max(0, items.length - 1));
    ul.innerHTML = items.length ? items.map((x, i) => `<li role="option" id="pal-${i}" aria-selected="${i === sel}" class="${i === sel ? 'sel' : ''}" data-i="${i}"><span>${x.t}</span>${x.k ? `<kbd>${x.k}</kbd>` : ''}</li>`).join('') : '<li class="vacio" role="option" aria-selected="false">Sin resultados</li>';
    q.setAttribute('aria-activedescendant', items.length ? 'pal-' + sel : '');
  }
  function cerrar() { d.remove(); abierta = false; prev?.focus?.(); }
  function ejecutar(i) { const it = items[i]; if (!it) return; cerrar(); it.f(); }
  q.addEventListener('input', () => { sel = 0; pintar(); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); pintar(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); pintar(); }
    else if (e.key === 'Enter') { e.preventDefault(); ejecutar(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); }
    else if (e.key === 'Tab') e.preventDefault();
  });
  ul.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) ejecutar(+li.dataset.i); });
  d.addEventListener('pointerdown', (e) => { if (e.target === d) cerrar(); });
  pintar(); q.focus();
}
