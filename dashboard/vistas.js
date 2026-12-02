// Dashboard de KPI, una sección por cada punto de la práctica: herramienta, aspectos ISO/IEC 25010 y aspectos del proceso de software.
import { store } from '../js/store.js';
import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';
import { CRITERIOS_HERR, HERRAMIENTAS, puntaje, pasosConfiguracion, coberturaIso, coberturaProceso, propuestosTodos } from '../js/practica.js';
import { toast } from '../js/ui/toast.js';
import { esc, mejora, mut, kpisActuales, autoMedir, chipKpi, tarjetaKpi, pulso, enlazarKpis, vivir } from './comun.js';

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

/* ---------- Herramienta ---------- */
export async function montarHerramienta(el) {
  autoMedir();
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), pr = m.practica, av = avances(kpis, m), elegida = HERRAMIENTAS.find((h) => h.id === pr.herramienta) || HERRAMIENTAS[0];
    const orden = [...HERRAMIENTAS].sort((a, b) => puntaje(b) - puntaje(a)), max = CRITERIOS_HERR.length * 5;
    const celda = (h, c) => `<td><span class="pr-p" data-v="${h.p[c.id]}">${h.p[c.id]}</span></td>`;
    el.innerHTML = `<div class="hoja mj dash">${cab('Punto 1', 'Herramienta para un dashboard de KPI del proceso de desarrollo de software', 'Investigada y configurada: la comparación de herramientas y el dashboard resultante con datos reales de GitHub y ClickUp.')}
      <section class="panel-i mj-sec"><h2>Comparación de herramientas</h2>
        <div class="pr-podio">${orden.slice(0, 3).map((h, i) => `<button type="button" class="pr-pod ${h.id === pr.herramienta ? 'sel' : ''}" data-herr="${h.id}"><span class="pr-pos mono">${i + 1}</span><b>${esc(h.nombre)}</b><small>${esc(h.tipo)}</small><div class="pr-pbar"><i style="width:${(100 * puntaje(h)) / max}%"></i></div><em class="mono">${puntaje(h)}/${max}</em></button>`).join('')}</div>
        <div class="pr-tabla-w"><table class="pr-tabla"><thead><tr><th>Herramienta</th>${CRITERIOS_HERR.map((c) => `<th>${c.nombre}</th>`).join('')}<th>Total</th></tr></thead><tbody>${orden.map((h) => `<tr class="${h.id === pr.herramienta ? 'sel' : ''}" data-herr="${h.id}"><th><span><b>${esc(h.nombre)}</b><small>${esc(h.tipo)}</small></span></th>${CRITERIOS_HERR.map((c) => celda(h, c)).join('')}<td class="mono pr-tot">${puntaje(h)}/${max}</td></tr>`).join('')}</tbody></table></div>
        <div class="pr-nota"><b>${esc(elegida.nombre)}</b><span>${esc(elegida.nota)}</span></div>
        <p class="mj-p">Puntajes de 1 a 5 según la documentación de cada herramienta. Pulsa una fila para ver su resumen.</p></section>
      <section class="panel-i mj-sec"><h2>Configuración realizada <small class="mono">${av.nPasos}/${av.pasos.length}</small></h2>
        <div class="pr-pasos">${av.pasos.map((x) => `<div class="pr-paso ${x.ok ? 'ok' : ''}"><i aria-hidden="true">${x.ok ? '✓' : '·'}</i><div><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div></div>`).join('')}</div></section>
      <section class="panel-i mj-sec"><h2>Dashboard configurado <small class="mono">${kpis.length} KPI</small></h2>
        <div class="mj-grid">${kpis.map((k) => tarjetaKpi(k, m.historial)).join('')}</div></section>
      ${pulso()}</div>`;
    enlazarKpis(el, kpis, toast);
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
