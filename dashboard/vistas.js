// Dashboard de KPI, una sección por cada punto de la práctica: herramienta, aspectos ISO/IEC 25010 y aspectos del proceso de software.
import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';
import { CRITERIOS_HERR, HERRAMIENTAS, puntaje, pasosConfiguracion, coberturaIso, coberturaProceso, propuestosTodos } from '../js/practica.js';
import { toast } from '../js/ui/toast.js';
import { ASPECTO, DOC_KPI, criterioSemaforo } from '../js/documentacion.js';
import { fmt, CARACTERISTICAS } from '../js/mejora.js';
import { esc, COL, ET, mejora, mut, kpisActuales, chipKpi, vivir } from './comun.js';
import { montarTablero } from './tablero.js';

const cab = (marca, titulo, texto) => `<header class="tab-cab"><div><span class="marca-k">${marca}</span><h1>${titulo}</h1></div><p>${texto}</p></header>`;
const todos = () => propuestosTodos();
const yaEsta = (m, nombre) => m.propios.some((p) => p.nombre === nombre);
const botonProp = (m, x) => { const i = todos().findIndex((y) => y.nombre === x.nombre), ya = yaEsta(m, x.nombre); return `<button type="button" class="pr-prop ${ya ? 'ya' : ''}" data-prop="${i}" ${ya ? 'disabled' : ''} title="${esc(x.formula)}">${ya ? '✓' : '+'} ${esc(x.nombre)}</button>`; };
function enlazarProp(el) {
  el.querySelectorAll('[data-prop]').forEach((b) => (b.onclick = () => {
    const x = todos()[+b.dataset.prop]; if (!x) return;
    const v = window.prompt(`Valor actual de «${x.nombre}»${x.unidad ? ' (' + x.unidad + ')' : ''}. Déjalo vacío si todavía no lo mides.`, '');
    if (v === null) return;
    if (v.trim() && !Number.isFinite(+v)) { toast('Escribe un valor numérico válido'); return; }
    mut((m) => { m.propios.push({ id: 'p' + Date.now().toString(36), nombre: x.nombre, car: x.car, valor: v.trim() === '' ? null : +v, meta: x.meta, unidad: x.unidad, mejor: x.mejor, formula: x.formula }); }, true);
    toast('KPI agregado al dashboard');
  }));
}
function avances(kpis, m) {
  const pasos = pasosConfiguracion({ github: github.datos, clickup: clickup.datos, kpis, historial: m.historial });
  const iso = coberturaIso(kpis), proc = coberturaProceso(kpis);
  return { pasos, iso, proc, nPasos: pasos.filter((x) => x.ok).length, nIso: iso.filter((c) => c.cubierta).length, nProc: proc.filter((e) => e.activos.length).length };
}


/* ---------- Aspecto de calidad ---------- */
export async function montarAspecto(el) {
  function pintar() {
    const kpis = kpisActuales(), por = (id) => kpis.find((k) => k.id === id);
    const ci = por('ci-exito'), venc = por('tareas-vencidas'), pt = por('pr-testing');
    const datos = [ci, venc, pt].filter((k) => k && k.valor !== null).map((k) => `${k.nombre}: <b>${fmt(k.valor, k.unidad)}</b> frente a una meta de ${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}`);
    const car = CARACTERISTICAS.map((c) => ({ c, n: kpis.filter((k) => k.car === c).length }));
    el.innerHTML = `<div class="hoja mj dash">${cab('Aspecto de calidad', 'Qué se monitorea y por qué', 'El aspecto de calidad que vigila el dashboard, su alcance y su importancia.')}
      <section class="pr-hero"><div class="pr-hero-t"><span class="marca-k">${esc(ASPECTO.tipo)}</span><h2>${esc(ASPECTO.nombre)}</h2><p>${esc(ASPECTO.definicion)}</p></div>
        <div class="pr-hero-c">${ASPECTO.objetivos.map((o, i) => `<div class="pr-t"><span class="pr-t-n mono">${i + 1}</span><div class="pr-t-c"><b>${esc(o)}</b></div></div>`).join('')}</div></section>
      <div class="mj-dos mj-igual">
        <section class="panel-i mj-sec"><h2>Alcance: qué incluye</h2><ul class="dash-lista">${ASPECTO.incluye.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
        <section class="panel-i mj-sec"><h2>Alcance: qué no incluye</h2><ul class="dash-lista no">${ASPECTO.excluye.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section></div>
      <section class="panel-i mj-sec"><h2>Por qué es importante</h2><ul class="dash-lista">${ASPECTO.importancia.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${datos.length ? `<div class="pr-nota"><b>Evidencia con los últimos datos disponibles</b><span>${datos.join(' · ')}.</span></div>` : ''}</section>
      <section class="panel-i mj-sec"><h2>Características de ISO/IEC 25010 que se vigilan</h2><p class="mj-p">Cada KPI del dashboard se asocia a una característica del modelo de calidad del producto.</p>
        <div class="pr-mapa" role="img" aria-label="KPI por característica">${car.map(({ c, n }) => `<div class="pr-celda ${n ? 'cub' : ''}"><b>${n}</b><span>${c}</span></div>`).join('')}</div></section></div>`;
  }
  pintar();
  return vivir(el, pintar);
}

/* ---------- KPI y mediciones ---------- */
export async function montarKpis(el) {
  function pintar() {
    const kpis = kpisActuales().filter((k) => !k.propio);
    const grupos = CARACTERISTICAS.map((c) => ({ c, lista: kpis.filter((k) => k.car === c) })).filter((g) => g.lista.length);
    const campo = (t, v) => `<div class="kd-c"><small>${t}</small><p>${v}</p></div>`;
    el.innerHTML = `<div class="hoja mj dash">${cab('KPI y mediciones', 'Definición y medición de cada KPI', 'Qué mide cada indicador, de dónde salen los datos, cómo se calcula, cada cuánto se mide y cómo interpretarlo.')}
      <section class="panel-i mj-sec"><h2>Resumen de los ${kpis.length} KPI <small class="mono">${grupos.length} características</small></h2>
        <div class="pr-tabla-w"><table class="pr-tabla kd-tabla" aria-label="Resumen de KPI"><thead><tr><th>KPI</th><th>Característica</th><th>Métrica</th><th>Fuente</th><th>Meta</th><th>Valor actual</th></tr></thead><tbody>${kpis.map((k) => `<tr><th><b>${esc(k.nombre)}</b></th><td><span class="dash-etq-celda" aria-hidden="true">Característica</span>${esc(k.car)}</td><td><span class="dash-etq-celda" aria-hidden="true">Métrica</span>${esc(k.formula)}</td><td><span class="dash-etq-celda" aria-hidden="true">Fuente</span>${k.fuente}</td><td class="mono"><span class="dash-etq-celda" aria-hidden="true">Meta</span>${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}</td><td class="mono"><span class="dash-etq-celda" aria-hidden="true">Valor actual</span><i class="pt" style="background:${COL[k.estado]}"></i>${fmt(k.valor, k.unidad)}</td></tr>`).join('')}</tbody></table></div></section>
      ${grupos.map((g) => `<section class="panel-i mj-sec"><h2>${g.c} <small class="mono">${g.lista.length} KPI</small></h2><div class="kd-lista">${g.lista.map((k) => { const d = DOC_KPI[k.id] || {}, cr = criterioSemaforo(k); return `<article class="kd" style="--c:${COL[k.estado]}"><header><span class="mj-led" aria-hidden="true"></span><b>${esc(k.nombre)}</b><em class="mono">${fmt(k.valor, k.unidad)} · ${ET[k.estado]}</em></header>
          <div class="kd-g">${campo('Definición', esc(d.def))}${campo('Métrica', `<span class="mono">${esc(k.formula)}</span>${k.unidad ? ` · unidad: ${esc(k.unidad)}` : ''}`)}${campo('Dato requerido', esc(d.dato))}${campo('Procedimiento de medición', esc(d.proc))}${campo('Frecuencia', esc(d.frec))}${campo('Fuente', k.fuente)}${campo('Meta y justificación', `<b>${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}</b>. ${esc(d.porMeta)}`)}
            ${campo('Cómo interpretarlo', `<span class="kd-s ok">${cr.ok}</span> en meta · <span class="kd-s alerta">${cr.alerta}</span> alerta · <span class="kd-s mal">${cr.mal}</span> fuera. Alto: ${esc(d.alto)} Bajo: ${esc(d.bajo)}`)}</div></article>`; }).join('')}</div></section>`).join('')}</div>`;
  }
  pintar();
  return vivir(el, pintar);
}

/* ---------- Dashboard ---------- */
export const montarDashboard = (el) => montarTablero(el, cab);

/* ---------- Herramienta ---------- */
export async function montarHerramienta(el) {
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), pr = m.practica, av = avances(kpis, m), elegida = HERRAMIENTAS.find((h) => h.id === pr.herramienta) || HERRAMIENTAS[0];
    const orden = [...HERRAMIENTAS].sort((a, b) => puntaje(b) - puntaje(a)), max = CRITERIOS_HERR.length * 5;
    const celda = (h, c) => `<td><span class="dash-etq-celda" aria-hidden="true">${esc(c.nombre)}</span><span class="pr-p" data-v="${h.p[c.id]}">${h.p[c.id]}</span></td>`;
    el.innerHTML = `<div class="hoja mj dash">${cab('Punto 1', 'Herramienta para un dashboard de KPI del proceso de desarrollo de software', 'Investigada y configurada: la comparación de herramientas y los pasos con los que se configuró el dashboard.')}
      <section class="panel-i mj-sec"><h2>Comparación de herramientas</h2>
        <div class="pr-podio">${orden.slice(0, 3).map((h, i) => `<button type="button" class="pr-pod ${h.id === pr.herramienta ? 'sel' : ''}" aria-pressed="${h.id === pr.herramienta}" data-herr="${h.id}"><span class="pr-pos mono">${i + 1}</span><b>${esc(h.nombre)}</b><small>${esc(h.tipo)}</small><div class="pr-pbar"><i style="width:${(100 * puntaje(h)) / max}%"></i></div><em class="mono">${puntaje(h)}/${max}</em></button>`).join('')}</div>
        <div class="pr-tabla-w"><table class="pr-tabla dash-herr-tabla" aria-label="Comparación de herramientas"><thead><tr><th>Herramienta</th>${CRITERIOS_HERR.map((c) => `<th>${c.nombre}</th>`).join('')}<th>Total</th></tr></thead><tbody>${orden.map((h) => `<tr class="${h.id === pr.herramienta ? 'sel' : ''}"><th scope="row"><button type="button" class="dash-abrir" data-herr="${h.id}" aria-pressed="${h.id === pr.herramienta}">${esc(h.nombre)}</button><small>${esc(h.tipo)}</small></th>${CRITERIOS_HERR.map((c) => celda(h, c)).join('')}<td class="mono pr-tot"><span class="dash-etq-celda" aria-hidden="true">Total</span>${puntaje(h)}/${max}</td></tr>`).join('')}</tbody></table></div>
        <div class="pr-nota"><b>${esc(elegida.nombre)}</b><span>${esc(elegida.nota)}</span></div>
        <p class="mj-p">Puntajes de 1 a 5 según la documentación de cada herramienta. Selecciona una herramienta para ver su resumen.</p></section>
      <section class="panel-i mj-sec"><h2>Configuración realizada <small class="mono">${av.nPasos}/${av.pasos.length}</small></h2>
        <div class="pr-pasos">${av.pasos.map((x) => `<div class="pr-paso ${x.ok ? 'ok' : ''}"><i aria-hidden="true">${x.ok ? '✓' : '·'}</i><div><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div></div>`).join('')}</div></section></div>`;
    el.querySelectorAll('[data-herr]').forEach((b) => (b.onclick = () => {
      const desdeTabla = b.closest('table') !== null;
      mut((mm) => { mm.practica.herramienta = b.dataset.herr; });
      pintar();
      el.querySelector(`${desdeTabla ? 'table' : '.pr-podio'} [data-herr="${b.dataset.herr}"]`)?.focus({ preventScroll: true });
    }));
  }
  pintar();
  return vivir(el, pintar);
}

/* ---------- ISO/IEC 25010 ---------- */
export async function montarCalidad(el) {
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), iso = coberturaIso(kpis), n = iso.filter((c) => c.cubierta).length;
    el.innerHTML = `<div class="hoja mj dash">${cab('Punto 2', 'Aspectos de calidad (ISO/IEC 25010) que podrían requerir KPI', 'Las ocho características del modelo de calidad del producto y qué indicador las vigila.')}
      <section class="panel-i mj-sec"><h2>Cobertura por característica <small class="mono">${n}/${iso.length} con KPI</small></h2>
        <div class="pr-mapa" role="img" aria-label="Cobertura por característica">${iso.map((c) => `<div class="pr-celda ${c.cubierta ? 'cub' : ''}"><b>${c.activos.length}</b><span>${c.car}</span></div>`).join('')}</div>
        <div class="pr-grid">${iso.map((c) => `<article class="pr-card ${c.cubierta ? 'cub' : ''}"><header><b>${c.car}</b><em class="mono">${c.cubierta ? c.activos.length + ' KPI' : 'sin KPI'}</em></header><p>${esc(c.requiere)}</p><div class="pr-subs">${c.subs.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
          <div class="pr-bloque"><small>En el dashboard</small><div class="pr-chips">${c.activos.length ? c.activos.map(chipKpi).join('') : '<span class="pr-vacio">Todavía ninguno</span>'}</div></div>
          <div class="pr-bloque"><small>Conviene agregar</small><div class="pr-chips">${c.propuestos.map((x) => botonProp(m, x)).join('')}</div></div></article>`).join('')}</div></section></div>`;
    enlazarProp(el);
  }
  pintar();
  return vivir(el, pintar);
}

/* ---------- Proceso de ingeniería de software ---------- */
export async function montarProceso(el) {
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), proc = coberturaProceso(kpis), n = proc.filter((e) => e.activos.length).length;
    el.innerHTML = `<div class="hoja mj dash">${cab('Punto 3', 'Aspectos del proceso de ingeniería de software que podrían requerir KPI', 'Las etapas del proceso, su pregunta guía y los KPI que las vigilan.')}
      <section class="panel-i mj-sec"><h2>Etapas del proceso <small class="mono">${n}/${proc.length} con KPI</small></h2>
        <div class="pr-linea">${proc.map((e, i) => `<article class="pr-et ${e.activos.length ? 'cub' : ''}"><header><span class="pr-n mono">${i + 1}</span><b>${e.etapa}</b></header><small>${esc(e.pregunta)}</small>
          <div class="pr-bloque"><small>En el dashboard</small><div class="pr-chips">${e.activos.length ? e.activos.map(chipKpi).join('') : '<span class="pr-vacio">Todavía ninguno</span>'}</div></div>
          <div class="pr-bloque"><small>Conviene agregar</small><div class="pr-chips">${e.propuesto.map((x) => botonProp(m, x)).join('')}</div></div></article>`).join('')}</div></section></div>`;
    enlazarProp(el);
  }
  pintar();
  return vivir(el, pintar);
}
