// Dashboard de KPI, una sección por cada punto de la práctica: herramienta, aspectos ISO/IEC 25010 y aspectos del proceso de software.
import { store } from '../js/store.js';
import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';
import { CRITERIOS_HERR, HERRAMIENTAS, puntaje, pasosConfiguracion, coberturaIso, coberturaProceso, propuestosTodos } from '../js/practica.js';
import { toast } from '../js/ui/toast.js';
import { anillo } from '../js/ui/graficos.js';
import { ASPECTO, DOC_KPI, criterioSemaforo, VISUALIZACIONES, RELACIONES } from '../js/documentacion.js';
import { fmt, CARACTERISTICAS } from '../js/mejora.js';
import { esc, COL, ET, mejora, mut, kpisActuales, autoMedir, chipKpi, tarjetaKpi, pulso, porCaracteristica, resumen, enlazarKpis, vivir } from './comun.js';

const cab = (marca, titulo, texto) => `<header class="tab-cab"><div><span class="marca-k">${marca}</span><h1>${titulo}</h1></div><p>${texto}</p></header>`;
const todos = () => propuestosTodos();
const yaEsta = (m, nombre) => m.propios.some((p) => p.nombre === nombre);
const botonProp = (m, x) => { const i = todos().findIndex((y) => y.nombre === x.nombre), ya = yaEsta(m, x.nombre); return `<button type="button" class="pr-prop ${ya ? 'ya' : ''}" data-prop="${i}" ${ya ? 'disabled' : ''} title="${esc(x.formula)}">${ya ? '✓' : '+'} ${esc(x.nombre)}</button>`; };
function enlazarProp(el) {
  el.querySelectorAll('[data-prop]').forEach((b) => (b.onclick = () => {
    const x = todos()[+b.dataset.prop]; if (!x) return;
    const v = window.prompt(`Valor actual de «${x.nombre}»${x.unidad ? ' (' + x.unidad + ')' : ''}. Déjalo vacío si todavía no lo mides.`, '');
    if (v === null) return;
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
        <div class="pr-hero-c">${ASPECTO.objetivos.map((o, i) => `<div class="pr-t"><span class="pr-t-n mono">${i + 1}</span><div class="pr-t-c" style="grid-column: 2 / -1"><b>${esc(o)}</b></div></div>`).join('')}</div></section>
      <div class="mj-dos mj-igual">
        <section class="panel-i mj-sec"><h2>Alcance: qué incluye</h2><ul class="dash-lista">${ASPECTO.incluye.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
        <section class="panel-i mj-sec"><h2>Alcance: qué no incluye</h2><ul class="dash-lista no">${ASPECTO.excluye.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section></div>
      <section class="panel-i mj-sec"><h2>Por qué es importante</h2><ul class="dash-lista">${ASPECTO.importancia.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${datos.length ? `<div class="pr-nota"><b>Evidencia con datos de hoy</b><span>${datos.join(' · ')}.</span></div>` : ''}</section>
      <section class="panel-i mj-sec"><h2>Características de ISO/IEC 25010 que se vigilan</h2><p class="mj-p">Cada KPI del dashboard se asocia a una característica del modelo de calidad del producto.</p>
        <div class="pr-mapa" role="img" aria-label="KPI por característica">${car.map(({ c, n }) => `<div class="pr-celda ${n ? 'cub' : ''}"><b>${n}</b><span>${c}</span></div>`).join('')}</div></section></div>`;
  }
  pintar();
  return vivir(el, pintar);
}

/* ---------- KPI y mediciones ---------- */
export async function montarKpis(el) {
  function pintar() {
    const kpis = kpisActuales().filter((k) => !k.propio), sem = (c) => c;
    const grupos = CARACTERISTICAS.map((c) => ({ c, lista: kpis.filter((k) => k.car === c) })).filter((g) => g.lista.length);
    const campo = (t, v) => `<div class="kd-c"><small>${t}</small><p>${v}</p></div>`;
    el.innerHTML = `<div class="hoja mj dash">${cab('KPI y mediciones', 'Definición y medición de cada KPI', 'Qué mide cada indicador, de dónde salen los datos, cómo se calcula, cada cuánto se mide y cómo interpretarlo.')}
      <section class="panel-i mj-sec"><h2>Resumen de los ${kpis.length} KPI <small class="mono">${grupos.length} características</small></h2>
        <div class="pr-tabla-w"><table class="pr-tabla kd-tabla"><thead><tr><th>KPI</th><th>Característica</th><th>Métrica</th><th>Fuente</th><th>Meta</th><th>Hoy</th></tr></thead><tbody>${kpis.map((k) => `<tr><th><b>${esc(k.nombre)}</b></th><td>${esc(k.car)}</td><td>${esc(k.formula)}</td><td>${k.fuente}</td><td class="mono">${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}</td><td class="mono"><i class="pt" style="background:${COL[k.estado]}"></i>${fmt(k.valor, k.unidad)}</td></tr>`).join('')}</tbody></table></div></section>
      ${grupos.map((g) => `<section class="panel-i mj-sec"><h2>${g.c} <small class="mono">${g.lista.length} KPI</small></h2><div class="kd-lista">${g.lista.map((k) => { const d = DOC_KPI[k.id] || {}, cr = criterioSemaforo(k); return `<article class="kd" style="--c:${COL[k.estado]}"><header><span class="mj-led" aria-hidden="true"></span><b>${esc(k.nombre)}</b><em class="mono">${fmt(k.valor, k.unidad)} · ${ET[k.estado]}</em></header>
          <div class="kd-g">${campo('Definición', esc(d.def))}${campo('Métrica', `<span class="mono">${esc(k.formula)}</span>${k.unidad ? ` · unidad: ${esc(k.unidad)}` : ''}`)}${campo('Dato requerido', esc(d.dato))}${campo('Procedimiento de medición', esc(d.proc))}${campo('Frecuencia', esc(d.frec))}${campo('Fuente', k.fuente)}${campo('Meta y justificación', `<b>${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}</b>. ${esc(d.porMeta)}`)}
            ${campo('Cómo interpretarlo', `<span class="kd-s ok">${cr.ok}</span> en meta · <span class="kd-s alerta">${cr.alerta}</span> alerta · <span class="kd-s mal">${cr.mal}</span> fuera. Alto: ${esc(d.alto)} Bajo: ${esc(d.bajo)}`)}</div></article>`; }).join('')}</div></section>`).join('')}</div>`;
  }
  pintar();
  return vivir(el, pintar);
}

/* ---------- Dashboard ---------- */
export async function montarDashboard(el) {
  autoMedir();
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), r = resumen(kpis);
    el.innerHTML = `<div class="hoja mj dash">${cab('Dashboard', 'Estado de la calidad del proceso', 'Los KPI con datos reales de GitHub y ClickUp. Más abajo se explica cada elemento y cómo se relacionan.')}
      <div class="mj-kpis">
        <div class="mj-k"><small>Salud de calidad</small><div class="mj-anillo">${anillo(r.salud ?? 0, { tam: 92, color: r.salud === null ? '#8b8b92' : r.salud >= 80 ? '#2fa57c' : r.salud >= 50 ? '#f0a33a' : '#d4513f', etq: '' })}</div><em class="mono">${r.salud === null ? '–' : r.salud + ' %'}</em></div>
        <div class="mj-k"><small>KPI en meta</small><b class="mono">${r.ok}/${r.medidos}</b><div class="mj-sem"><i style="background:${COL.ok}"></i>${r.ok}<i style="background:${COL.alerta}"></i>${r.alerta}<i style="background:${COL.mal}"></i>${r.mal}</div></div>
        <div class="mj-k"><small>En alerta</small><b class="mono">${r.alerta}</b><em class="mono">a menos de 20 % de la meta</em></div>
        <div class="mj-k"><small>Fuera de meta</small><b class="mono">${r.mal}</b><em class="mono">${r.peores[0] ? 'el más débil: ' + esc(r.peores[0].nombre) : 'ninguno'}</em></div>
        <div class="mj-k"><small>Mediciones</small><b class="mono">${m.historial.length}</b><em class="mono">${m.historial.length ? 'última ' + esc(m.historial[m.historial.length - 1].f) : 'sin historial'}</em></div></div>
      <section class="panel-i mj-sec"><h2>KPI de calidad <small class="mono">${kpis.length} indicadores</small></h2>
        <div class="mj-acciones"><button type="button" class="btn primario" id="d-medir">Registrar medición ahora</button><span class="mono mj-nota">Edita una meta y el semáforo cambia al instante.</span></div>
        <div class="mj-grid">${kpis.map((k) => tarjetaKpi(k, m.historial)).join('')}</div></section>
      ${pulso()}
      <div class="mj-dos mj-igual"><section class="panel-i mj-sec"><h2>Calidad por característica</h2>${porCaracteristica(kpis)}</section>
        <section class="panel-i mj-sec"><h2>Qué mejorar primero</h2>${r.peores.length ? r.peores.slice(0, 3).map((k, i) => `<div class="mj-peor"><span class="n mono">${i + 1}</span><div><b>${esc(k.nombre)}</b><small>${fmt(k.valor, k.unidad)} frente a la meta ${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}. ${esc(k.por)}</small></div></div>`).join('') : '<p class="mj-p">Todos los KPI medidos están en meta.</p>'}</section></div>
      <section class="panel-i mj-sec"><h2>Cómo leer el dashboard</h2><p class="mj-p">Qué representa cada elemento y cómo interpretarlo.</p>
        <div class="kd-vis">${VISUALIZACIONES.map((v) => `<div class="kd-v"><b>${esc(v.nombre)}</b><p>${esc(v.que)}</p><small>${esc(v.leer)}</small></div>`).join('')}</div></section>
      <section class="panel-i mj-sec"><h2>Relación entre los elementos</h2><p class="mj-p">Cada grupo de indicadores alimenta una característica de calidad y una decisión concreta.</p>
        <div class="kd-rel">${RELACIONES.map((x) => `<div class="kd-r"><span>${esc(x.de)}</span><i aria-hidden="true">→</i><b>${esc(x.a)}</b><i aria-hidden="true">→</i><em>${esc(x.para)}</em></div>`).join('')}</div></section></div>`;
    enlazarKpis(el, kpis, toast);
  }
  pintar();
  return vivir(el, pintar);
}

/* ---------- Herramienta ---------- */
export async function montarHerramienta(el) {
  autoMedir();
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), pr = m.practica, av = avances(kpis, m), elegida = HERRAMIENTAS.find((h) => h.id === pr.herramienta) || HERRAMIENTAS[0];
    const orden = [...HERRAMIENTAS].sort((a, b) => puntaje(b) - puntaje(a)), max = CRITERIOS_HERR.length * 5;
    const celda = (h, c) => `<td><span class="pr-p" data-v="${h.p[c.id]}">${h.p[c.id]}</span></td>`;
    el.innerHTML = `<div class="hoja mj dash">${cab('Punto 1', 'Herramienta para un dashboard de KPI del proceso de desarrollo de software', 'Investigada y configurada: la comparación de herramientas y los pasos con los que se configuró el dashboard.')}
      <section class="panel-i mj-sec"><h2>Comparación de herramientas</h2>
        <div class="pr-podio">${orden.slice(0, 3).map((h, i) => `<button type="button" class="pr-pod ${h.id === pr.herramienta ? 'sel' : ''}" data-herr="${h.id}"><span class="pr-pos mono">${i + 1}</span><b>${esc(h.nombre)}</b><small>${esc(h.tipo)}</small><div class="pr-pbar"><i style="width:${(100 * puntaje(h)) / max}%"></i></div><em class="mono">${puntaje(h)}/${max}</em></button>`).join('')}</div>
        <div class="pr-tabla-w"><table class="pr-tabla"><thead><tr><th>Herramienta</th>${CRITERIOS_HERR.map((c) => `<th>${c.nombre}</th>`).join('')}<th>Total</th></tr></thead><tbody>${orden.map((h) => `<tr class="${h.id === pr.herramienta ? 'sel' : ''}" data-herr="${h.id}"><th><span><b>${esc(h.nombre)}</b><small>${esc(h.tipo)}</small></span></th>${CRITERIOS_HERR.map((c) => celda(h, c)).join('')}<td class="mono pr-tot">${puntaje(h)}/${max}</td></tr>`).join('')}</tbody></table></div>
        <div class="pr-nota"><b>${esc(elegida.nombre)}</b><span>${esc(elegida.nota)}</span></div>
        <p class="mj-p">Puntajes de 1 a 5 según la documentación de cada herramienta. Pulsa una fila para ver su resumen.</p></section>
      <section class="panel-i mj-sec"><h2>Configuración realizada <small class="mono">${av.nPasos}/${av.pasos.length}</small></h2>
        <div class="pr-pasos">${av.pasos.map((x) => `<div class="pr-paso ${x.ok ? 'ok' : ''}"><i aria-hidden="true">${x.ok ? '✓' : '·'}</i><div><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div></div>`).join('')}</div></section></div>`;
    el.querySelectorAll('[data-herr]').forEach((r) => (r.onclick = () => mut((mm) => { mm.practica.herramienta = r.dataset.herr; })));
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
