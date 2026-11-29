import { github } from '../github.js';
import { clickup } from '../clickup.js';
import { store } from '../store.js';
import { spark, barrasApiladas, leyendaEstados, burnupSVG } from '../ui/graficos.js';
import { hace } from '../ui/vivo.js';
import { ir } from '../main.js';

const SPRINT = '1800450000002285';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nf = (n, d = 0) => (n === null || n === undefined || Number.isNaN(n) ? '–' : Number(n).toFixed(d));
const chips = (...ids) => `<div class="chips">${ids.map((i) => `<button type="button" class="chip" data-pa="${i}" aria-label="Ir a PA ${i} en la calculadora">PA ${i}</button>`).join('')}</div>`;
const num = (valor, unidad, etiqueta, cls = '') => `<div class="medida ${cls}"><b class="mono">${valor}</b><small>${unidad}</small><span>${etiqueta}</span></div>`;

function tarjetaCi(d) {
  const c = d.ci, u = c.ultimo;
  return `<article class="tarjeta"><header><h2>CI</h2><span class="fuente">github · ci.yml</span></header>
    <div class="medidas">${num(nf(c.tasa), '%', 'runs verdes')}${num(nf(c.durMedia / 60, 1), 'min', 'duración media')}${num(u ? u.conclusion : '–', '', u ? 'último ' + hace(new Date(u.fecha).getTime()) : '', 'texto')}</div>
    <div class="graf">${spark(c.serie.map((s) => s.dur), { marcas: c.serie.map((s) => !s.ok), h: 54 })}<small>duración de los últimos ${c.serie.length} runs concluidos; punto rojo = fallo</small></div>${chips('1.1', '4.1')}</article>`;
}
function tarjetaPr(d) {
  const p = d.pr, m = d.main;
  return `<article class="tarjeta"><header><h2>Pull requests</h2><span class="fuente">github · pulls</span></header>
    <div class="medidas">${num(p.abiertos, '', 'abiertos')}${num(p.fusionados30d, '', 'fusionados en 30 días')}${num(nf(p.revisionPct), '%', `con revisión (últimos ${p.muestra})`)}${num(nf(p.medianaHoras, 1), 'h', 'mediana hasta fusión')}${num(nf(p.testingOkPct), '%', 'con testing-ok')}</div>
    <p class="nota-t">En main: <span class="mono">ci-ok</span> ${m.ciOk || 'sin dato'} · <span class="mono">testing-ok</span> ${m.testingOk || 'sin dato'}</p>${chips('2.2', '3.2')}</article>`;
}
function tarjetaClickup(c) {
  const listas = Object.values(c.listas), sp = c.listas[SPRINT];
  return `<article class="tarjeta ancho3"><header><h2>ClickUp</h2><span class="fuente">snapshot · ${hace(new Date(c.generado).getTime())}</span></header>
    <div class="dos-col"><div>${barrasApiladas(listas)}<div class="leyenda">${leyendaEstados(listas)}</div></div>
    <div><div class="medidas">${num(nf(sp.con_fecha_limite_pct), '%', 'Sprint 03 con fecha')}${num(nf(sp.con_asignado_pct), '%', 'con responsable')}${num(sp.vencidas_abiertas, '', 'vencidas abiertas')}</div>
    <div class="graf">${burnupSVG(c.sprint03.serie, c.sprint03.total)}<small>burnup Sprint 03: cerradas (verde) contra alcance (gris)</small></div></div></div>${chips('2.1', '4.1', '5.1')}</article>`;
}
function tarjetaRepo(d) {
  const r = d.repo;
  const items = [['docs/pruebas', r.pruebas > 0, r.pruebas + ' archivos'], ['docs/evidencias', r.evidencias > 0, r.evidencias + ' archivos'], ['CONTRIBUTING.md', r.contributing], ['Plantilla de PR', r.plantillaPr], ['CODEOWNERS', r.codeowners], ['FLUJO.md', r.flujo], ['ROTACION.md', r.rotacion], ['TRASPASO.md', r.traspaso], ['agregar-un-test.md', r.guiaTest]];
  return `<article class="tarjeta ancho3"><header><h2>Repositorio</h2><span class="fuente">github · árbol de main</span></header>
    <ul class="lista-chk">${items.map(([n, ok, x]) => `<li class="${ok ? 'si' : 'no'}"><i aria-hidden="true">${ok ? '■' : '□'}</i><span>${n}</span><small>${ok ? x || 'presente' : 'ausente'}</small><span class="sr">${ok ? 'presente' : 'ausente'}</span></li>`).join('')}</ul>${chips('2.2', '3.1')}</article>`;
}

function sinGithub() {
  const e = github.estado;
  const t = e.estado === 'pausa' ? 'GitHub en pausa por el límite de solicitudes; se reanuda solo.' : e.estado === 'error' ? 'No se pudo leer GitHub: ' + esc(e.error || '') : 'Cargando datos de GitHub…';
  return `<article class="tarjeta ancho3"><h2>GitHub</h2><p class="sin-datos">${t}</p></article>`;
}

export async function montar(el) {
  function pintar() {
    const d = github.datos, c = clickup.datos;
    el.innerHTML = `<div class="tablero"><header class="tab-cab"><div><span class="marca-k">Datos en vivo</span><h1>Evidencia</h1></div><p>Cada tarjeta indica a qué atributos alimenta. Los datos de GitHub se piden desde el navegador; los de ClickUp llegan por un snapshot anonimizado.</p></header>
      <div class="rejilla-tab">${d ? tarjetaCi(d) + tarjetaPr(d) : sinGithub()}
      ${c ? tarjetaClickup(c) : '<article class="tarjeta ancho3"><h2>ClickUp</h2><p class="sin-datos">Aún no hay snapshot de ClickUp. La Action lo genera cada 15 minutos.</p></article>'}
      ${d ? tarjetaRepo(d) : ''}</div></div>`;
    el.querySelectorAll('[data-pa]').forEach((b) => (b.onclick = () => { store.mutar((s) => { s.seleccion = b.dataset.pa; }, { historia: false }); ir('calculadora'); }));
  }
  pintar();
  const f = () => pintar();
  addEventListener('vivo', f);
  return () => removeEventListener('vivo', f);
}
