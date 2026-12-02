// Vistas del dashboard de KPI: panel, herramienta, calidad ISO/IEC 25010, proceso de software e informe.
import { store } from '../js/store.js';
import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';
import { fmt } from '../js/mejora.js';
import { CRITERIOS_HERR, HERRAMIENTAS, puntaje, pasosConfiguracion, coberturaIso, coberturaProceso, propuestosTodos, TAREAS_PRACTICA, construirMarkdownPractica } from '../js/practica.js';
import { anillo } from '../js/ui/graficos.js';
import { animarNumeros } from '../js/ui/animar.js';
import { descargar } from '../js/ui/descarga.js';
import { toast } from '../js/ui/toast.js';
import { AVISO } from '../js/exportar.js';
import { esc, COL, mejora, mut, kpisActuales, autoMedir, chipKpi, tarjetaKpi, pulso, porCaracteristica, resumen, enlazarKpis, vivir } from './comun.js';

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

/* ---------- Panel ---------- */
export async function montarPanel(el) {
  let listo = false;
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), r = resumen(kpis), av = avances(kpis, m);
    el.innerHTML = `<div class="hoja mj dash">${cab('Dashboard de KPI', 'Proceso de desarrollo de software', 'Calidad del producto (ISO/IEC 25010) y del proceso, con datos reales de GitHub y ClickUp.')}
      <div class="mj-kpis">
        <div class="mj-k"><small>Salud de calidad</small><div class="mj-anillo">${anillo(r.salud ?? 0, { tam: 92, color: r.salud === null ? '#8b8b92' : r.salud >= 80 ? '#2fa57c' : r.salud >= 50 ? '#f0a33a' : '#d4513f', etq: '' })}</div><em class="mono">${r.salud === null ? '–' : r.salud + ' %'}</em></div>
        <div class="mj-k"><small>KPI en meta</small><b class="mono"><span data-cuenta="${r.ok}">${r.ok}</span>/${r.medidos}</b><div class="mj-sem"><i style="background:${COL.ok}"></i>${r.ok}<i style="background:${COL.alerta}"></i>${r.alerta}<i style="background:${COL.mal}"></i>${r.mal}</div></div>
        <div class="mj-k"><small>ISO/IEC 25010</small><b class="mono">${av.nIso}/${av.iso.length}</b><div class="mj-barra"><i style="width:${(100 * av.nIso) / av.iso.length}%"></i></div></div>
        <div class="mj-k"><small>Etapas con KPI</small><b class="mono">${av.nProc}/${av.proc.length}</b><div class="mj-barra"><i style="width:${(100 * av.nProc) / av.proc.length}%"></i></div></div>
        <div class="mj-k"><small>Mediciones</small><b class="mono">${m.historial.length}</b><em class="mono">${m.historial.length ? 'última ' + esc(m.historial[m.historial.length - 1].f) : 'sin historial'}</em></div></div>
      <section class="panel-i mj-sec"><h2>KPI de calidad <small class="mono">${kpis.length} indicadores</small></h2>
        <div class="mj-acciones"><button type="button" class="btn primario" id="d-medir">Registrar medición ahora</button><span class="mono mj-nota">Edita una meta y el semáforo cambia al instante. La medición del día se guarda sola.</span></div>
        <div class="mj-grid">${kpis.map((k) => tarjetaKpi(k, m.historial)).join('')}</div></section>
      ${pulso()}
      <div class="mj-dos mj-igual"><section class="panel-i mj-sec"><h2>Calidad por característica</h2>${porCaracteristica(kpis)}</section>
        <section class="panel-i mj-sec"><h2>Qué mejorar primero</h2>${r.peores.length ? r.peores.slice(0, 3).map((k, i) => `<div class="mj-peor"><span class="n mono">${i + 1}</span><div><b>${esc(k.nombre)}</b><small>${fmt(k.valor, k.unidad)} frente a la meta ${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}. ${esc(k.por)}</small></div></div>`).join('') : '<p class="mj-p">Todos los KPI medidos están en meta.</p>'}</section></div></div>`;
    if (!listo) { animarNumeros(el.querySelector('.mj-kpis')); listo = true; }
    enlazarKpis(el, kpis, toast);
  }
  autoMedir(); pintar();
  return vivir(el, pintar);
}

/* ---------- Herramienta ---------- */
export async function montarHerramienta(el) {
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), pr = m.practica, av = avances(kpis, m), elegida = HERRAMIENTAS.find((h) => h.id === pr.herramienta) || HERRAMIENTAS[0];
    const orden = [...HERRAMIENTAS].sort((a, b) => puntaje(b) - puntaje(a)), max = CRITERIOS_HERR.length * 5;
    const celda = (h, c) => `<td><span class="pr-p" data-v="${h.p[c.id]}">${h.p[c.id]}</span></td>`;
    el.innerHTML = `<div class="hoja mj dash">${cab('Tarea 1 · Herramienta', 'Herramienta para el dashboard', 'Se compararon siete herramientas con seis criterios. La elegida se configuró con datos reales.')}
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
    el.innerHTML = `<div class="hoja mj dash">${cab('Tarea 2 · ISO/IEC 25010', 'Calidad que requiere KPI', 'Las ocho características del modelo de calidad del producto y qué indicador las vigila.')}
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
    el.innerHTML = `<div class="hoja mj dash">${cab('Tarea 3 · Proceso', 'Proceso de ingeniería de software', 'Las etapas del proceso, su pregunta guía y los KPI que las vigilan.')}
      <section class="panel-i mj-sec"><h2>Etapas del proceso <small class="mono">${n}/${proc.length} con KPI</small></h2>
        <div class="pr-linea">${proc.map((e, i) => `<article class="pr-et ${e.activos.length ? 'cub' : ''}"><header><span class="pr-n mono">${i + 1}</span><b>${e.etapa}</b></header><small>${esc(e.pregunta)}</small>
          <div class="pr-bloque"><small>En el dashboard</small><div class="pr-chips">${e.activos.length ? e.activos.map(chipKpi).join('') : '<span class="pr-vacio">Todavía ninguno</span>'}</div></div>
          <div class="pr-bloque"><small>Conviene agregar</small><div class="pr-chips">${e.propuesto.map((x) => botonProp(m, x)).join('')}</div></div></article>`).join('')}</div></section></div>`;
    enlazarProp(el);
  }
  pintar();
  return vivir(el, pintar);
}

/* ---------- Informe ---------- */
export async function montarInforme(el) {
  function pintar() {
    const kpis = kpisActuales(), m = mejora(), e = store.get(), pr = m.practica, av = avances(kpis, m), elegida = HERRAMIENTAS.find((h) => h.id === pr.herramienta) || HERRAMIENTAS[0];
    const pareja = [e.pareja?.a, e.pareja?.b].filter(Boolean).join(' y ') || 'Pareja sin registrar';
    const kp = (k) => `${esc(k.nombre)} <b>${fmt(k.valor, k.unidad)}</b>`;
    el.innerHTML = `<div class="hoja informe dash dash-doc" data-modo="doc">${cab('Entregable', 'Informe del dashboard de KPI', 'El documento de la práctica. Descárgalo en Markdown o imprímelo a PDF.')}
      <div class="mj-acciones"><button type="button" class="btn primario" id="d-md">Descargar .md</button><button type="button" class="btn" id="d-print">Imprimir o guardar PDF</button>
        <span class="pr-tareas" style="display:contents">${TAREAS_PRACTICA.map((t, i) => `<label class="btn" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" data-tarea="${t.id}" ${pr.checks[t.id] ? 'checked' : ''}> Tarea ${i + 1} revisada</label>`).join('')}</span></div>
      <div class="hojas">
        <section class="pag portada"><p class="uni">Universidad Americana · UAM</p><p class="curso">Ingeniería de Software II</p><h1>Dashboard de KPI del proceso de desarrollo de software</h1><p class="sub-p">Calidad según ISO/IEC 25010 y proceso de ingeniería de software · sistema-evaluaciones</p>
          <dl class="firma"><dt>Pareja</dt><dd>${esc(pareja)}</dd><dt>Fecha</dt><dd>${esc(e.fecha)}</dd><dt>KPI medidos</dt><dd class="mono">${kpis.filter((k) => k.estado !== 'sin').length} de ${kpis.length}</dd></dl><p class="aviso-p">${AVISO}</p></section>
        <section class="pag"><h2>1. Herramienta investigada y configurada</h2>
          <table><thead><tr><th>Herramienta</th>${CRITERIOS_HERR.map((c) => `<th>${c.nombre}</th>`).join('')}<th>Total</th></tr></thead><tbody>${[...HERRAMIENTAS].sort((a, b) => puntaje(b) - puntaje(a)).map((h) => `<tr><td><b>${esc(h.nombre)}</b></td>${CRITERIOS_HERR.map((c) => `<td>${h.p[c.id]}</td>`).join('')}<td>${puntaje(h)}/${CRITERIOS_HERR.length * 5}</td></tr>`).join('')}</tbody></table>
          <p><b>Herramienta elegida:</b> ${esc(elegida.nombre)}. ${esc(elegida.nota)}</p>
          <ul>${av.pasos.map((p) => `<li>${p.ok ? '✓' : '·'} <b>${esc(p.t)}.</b> ${esc(p.d)}</li>`).join('')}</ul>
          <h2>KPI del dashboard</h2>
          <table><thead><tr><th>KPI</th><th>Característica</th><th>Valor</th><th>Meta</th><th>Estado</th></tr></thead><tbody>${kpis.map((k) => `<tr><td>${esc(k.nombre)}</td><td>${esc(k.car)}</td><td>${fmt(k.valor, k.unidad)}</td><td>${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}</td><td><i class="pt" style="background:${COL[k.estado]}"></i>${({ ok: 'En meta', alerta: 'Alerta', mal: 'Fuera de meta', sin: 'Sin datos' })[k.estado]}</td></tr>`).join('')}</tbody></table></section>
        <section class="pag"><h2>2. Aspectos de calidad (ISO/IEC 25010) que requieren KPI</h2>
          <table><thead><tr><th>Característica</th><th>Subcaracterísticas</th><th>KPI en el dashboard</th><th>KPI propuestos</th></tr></thead><tbody>${av.iso.map((c) => `<tr><td><b>${c.car}</b></td><td>${c.subs.map(esc).join(', ')}</td><td>${c.activos.map(kp).join('; ') || '–'}</td><td>${c.propuestos.map((x) => esc(x.nombre)).join('; ')}</td></tr>`).join('')}</tbody></table>
          <h2>3. Aspectos del proceso de ingeniería de software que requieren KPI</h2>
          <table><thead><tr><th>Etapa</th><th>Pregunta guía</th><th>KPI en el dashboard</th><th>KPI propuestos</th></tr></thead><tbody>${av.proc.map((x) => `<tr><td><b>${x.etapa}</b></td><td>${esc(x.pregunta)}</td><td>${x.activos.map(kp).join('; ') || '–'}</td><td>${x.propuesto.map((y) => esc(y.nombre)).join('; ')}</td></tr>`).join('')}</tbody></table>
          <p class="aviso-p fin">${AVISO}</p></section></div></div>`;
    el.querySelector('#d-md').onclick = () => { descargar('dashboard-kpi.md', construirMarkdownPractica(store.get(), kpis, { github: github.datos, clickup: clickup.datos }, AVISO), 'text/markdown'); toast('Informe descargado'); };
    el.querySelector('#d-print').onclick = () => window.print();
    el.querySelectorAll('[data-tarea]').forEach((c) => c.addEventListener('change', () => mut((mm) => { mm.practica.checks[c.dataset.tarea] = c.checked; })));
  }
  pintar();
  return vivir(el, pintar);
}
