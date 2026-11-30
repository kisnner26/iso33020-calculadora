// Mejora continua y monitoreo: KPI de calidad, DPMO/Six Sigma, ciclos PDCA/DMAIC y plan de aseguramiento de calidad.
import { store } from '../store.js';
import { github } from '../github.js';
import { clickup } from '../clickup.js';
import { nivelAlcanzado } from '../calculo.js';
import {
  CARACTERISTICAS, CASOS_DPMO, CICLOS, CASOS_CICLO, ESTANDARES, ACTIVIDADES_SQA, TABLA_SIGMA, SQA_INICIAL,
  dpmo, nivelSigma, rendimiento, medirKpis, resumenKpis, fmt, tendencia, registrarMedicion, serieDe,
  borradorCiclo, avanceCiclo, borradorSqa, construirMarkdownMejora, ctxClickUp, dpmoDeClickUp, FRECUENCIAS, SQA_PASOS, riesgosDe, actividadesDe, frecuenciaDe, puertasSqa, completitudSqa, rachaCi, tasaAcumulada, lineaBase, compararBase,
} from '../mejora.js';
import { AVISO } from '../exportar.js';
import { CRITERIOS_HERR, HERRAMIENTAS, puntaje, pasosConfiguracion, coberturaIso, coberturaProceso, propuestosTodos, TAREAS_PRACTICA, construirMarkdownPractica } from '../practica.js';
import { spark, anillo } from '../ui/graficos.js';
import { animarNumeros } from '../ui/animar.js';
import { toast } from '../ui/toast.js';
import { descargar } from '../ui/descarga.js';
import { ir } from '../main.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SECCIONES = [['kpis', 'Monitoreo de KPI'], ['dpmo', 'DPMO · Six Sigma'], ['ciclo', 'Ciclo PDCA / DMAIC'], ['sqa', 'Plan SQA'], ['practica', 'Dashboard KPI']];
const ET = { ok: 'EN META', alerta: 'ALERTA', mal: 'FUERA', sin: 'SIN DATOS' };
const COL = { ok: '#2fa57c', alerta: '#f0a33a', mal: '#d4513f', sin: '#8b8b92' };
let seccion = 'kpis';
let pasoSqa = 'proposito';

const M = (e) => e.mejora || {};
const asegurar = (s) => {
  s.mejora ||= {}; const m = s.mejora;
  m.metas ||= {}; m.propios ||= []; m.historial ||= [];
  m.dpmo ||= { caso: 'form', defectos: 42, unidades: 500, oportunidades: 6 };
  m.ciclo ||= { metodo: 'PDCA', caso: 'form' }; m.ciclo.texto ||= { PDCA: {}, DMAIC: {} }; m.ciclo.lista ||= { PDCA: {}, DMAIC: {} };
  m.ciclo.texto.PDCA ||= {}; m.ciclo.texto.DMAIC ||= {}; m.ciclo.lista.PDCA ||= {}; m.ciclo.lista.DMAIC ||= {};
  m.practica ||= {}; m.practica.herramienta ||= 'propia'; m.practica.checks ||= {};
  m.sqa = { ...SQA_INICIAL(), ...(m.sqa || {}) }; m.sqa.roles = { calidad: '', desarrollo: '', pruebas: '', ...(m.sqa.roles || {}) };
  m.sqa.extra ||= []; m.sqa.frec ||= {}; m.sqa.resp ||= {}; m.sqa.kpis ||= []; if (!Array.isArray(m.sqa.riesgos)) m.sqa.riesgos = riesgosDe(m.sqa);
  return m;
};
let sucio = false;
const mut = (fn, historia = false) => { sucio = true; store.mutar((s) => fn(asegurar(s)), { historia }); };

function kpisActuales() {
  const e = store.get();
  const m = M(e);
  return medirKpis({ g: github.datos, c: ctxClickUp(clickup.datos), e: { nivel: nivelAlcanzado(e.ratings).nivel } }, m.metas || {}, m.propios || []);
}

export async function montar(el) {
  let kpis = kpisActuales();
  const pedida = new URLSearchParams(location.search).get('sec'); if (SECCIONES.some(([k]) => k === pedida)) seccion = pedida;

  function resultadoDpmo(d) {
    const v = dpmo(d.defectos, d.unidades, d.oportunidades), s = nivelSigma(v);
    return { v, s, r: rendimiento(v) };
  }
  const lectura = (s) => (s === null ? 'Completa los tres datos para calcular.' : s < 2 ? 'Crítico: el proceso falla más de lo que acierta.' : s < 3 ? 'Muy deficiente: hay mucho margen de mejora.' : s < 4 ? 'Promedio de la industria: aceptable pero con defectos visibles.' : s < 5 ? 'Bueno: pocos defectos, ideal sostenerlo con control.' : 'Excelente: casi sin defectos.');

  /* ---------- Cabecera ---------- */
  function resumen() {
    const e = store.get(), m = asegurar(JSON.parse(JSON.stringify(e))), r = resumenKpis(kpis), d = resultadoDpmo(m.dpmo);
    const av = avanceCiclo(m.ciclo.metodo, m.ciclo);
    const sqa = completitudSqa(m.sqa).hechas;
    return `<div class="mj-kpis">
      <div class="mj-k"><small>Salud de calidad</small><div class="mj-anillo">${anillo(r.salud ?? 0, { tam: 92, color: r.salud === null ? '#8b8b92' : r.salud >= 80 ? '#2fa57c' : r.salud >= 50 ? '#f0a33a' : '#d4513f', etq: '' })}</div><em class="mono">${r.salud === null ? '–' : r.salud + ' %'}</em></div>
      <div class="mj-k"><small>KPI en meta</small><b class="mono"><span data-cuenta="${r.ok}">${r.ok}</span>/${r.medidos}</b><div class="mj-sem"><i style="background:${COL.ok}"></i>${r.ok}<i style="background:${COL.alerta}"></i>${r.alerta}<i style="background:${COL.mal}"></i>${r.mal}</div></div>
      <div class="mj-k"><small>Nivel sigma</small><b class="mono">${d.s === null || !Number.isFinite(d.s) ? '–' : d.s.toFixed(1)}</b><em class="mono">${d.v === null ? '' : Math.round(d.v).toLocaleString('es') + ' DPMO'}</em></div>
      <div class="mj-k"><small>Ciclo ${m.ciclo.metodo}</small><b class="mono"><span data-cuenta="${av}">${av}</span>%</b><div class="mj-barra"><i style="width:${av}%"></i></div></div>
      <div class="mj-k"><small>Plan SQA</small><b class="mono">${sqa}/7</b><div class="mj-barra"><i style="width:${(sqa * 100) / 7}%"></i></div></div>
    </div>`;
  }

  /* ---------- 1. Monitoreo ---------- */
  const serieReal = (k) => {
    const ci = github.datos?.ci?.serie;
    if (k.id === 'ci-dur' && ci?.length > 1) return ci.map((r) => r.dur);
    if (k.id === 'ci-exito' && ci?.length > 1) return tasaAcumulada(ci);
    return null;
  };
  function tarjetaKpi(k, h) {
    const hist = serieDe(h, k.id), real = serieReal(k), serie = hist.filter((x) => x !== null).length > 1 ? hist : (real || hist), tnd = tendencia(hist, k.mejor);
    const flecha = tnd === 'mejora' ? '<span class="mj-tnd bien" title="Mejoró frente a la medición anterior">▲ mejora</span>' : tnd === 'empeora' ? '<span class="mj-tnd mal" title="Empeoró frente a la medición anterior">▼ empeora</span>' : tnd === 'igual' ? '<span class="mj-tnd">= igual</span>' : '';
    return `<article class="mj-card" data-e="${k.estado}" style="--c:${COL[k.estado]}">
      <header><span class="mj-led" aria-hidden="true"></span><b>${esc(k.nombre)}</b>${k.propio ? `<button type="button" class="mj-x" data-quitar="${esc(k.id)}" aria-label="Quitar KPI">×</button>` : ''}</header>
      <div class="mj-chips"><span>${esc(k.car)}</span><span>${k.fuente}</span></div>
      <div class="mj-valor"><b class="mono">${fmt(k.valor, k.unidad)}</b><em class="mono">${ET[k.estado]}</em></div>
      <div class="mj-meta"><label>Meta ${k.mejor === 'menor' ? '≤' : '≥'}<input type="number" step="any" value="${k.meta ?? ''}" data-meta="${esc(k.id)}" aria-label="Meta de ${esc(k.nombre)}"></label>${flecha}</div>
      <div class="mj-spark">${serie.filter((x) => x !== null).length > 1 ? spark(serie.map((x) => x ?? 0), { w: 220, h: 34, color: COL[k.estado] }) : '<small class="mono">sin historial todavía</small>'}</div>
      <div class="mj-cumple" aria-hidden="true"><i style="width:${k.cumple ?? 0}%"></i></div>
      <small class="mj-formula">${esc(k.formula)}</small>
    </article>`;
  }
  function porCaracteristica() {
    return `<div class="mj-car">${CARACTERISTICAS.map((c) => {
      const g = kpis.filter((k) => k.car === c && k.estado !== 'sin');
      const v = g.length ? Math.round(g.reduce((s, k) => s + (k.cumple ?? 0), 0) / g.length) : null;
      return `<div class="mj-car-f"><span>${c}</span><i class="mj-car-b"><b style="width:${v ?? 0}%;background:${v === null ? '#8b8b92' : v >= 80 ? COL.ok : v >= 50 ? COL.alerta : COL.mal}"></b></i><em class="mono">${v === null ? '–' : v + '%'}</em></div>`;
    }).join('')}</div>`;
  }
  function pulso() {
    const ci = github.datos?.ci, racha = rachaCi(ci), pr = github.datos?.pr, cu = clickup.datos, rs = cu?.resumen;
    const estados = Object.entries(rs?.por_estado || {}).sort((a, b) => b[1] - a[1]), tot = rs?.total || 1;
    const PAL = ['#2fa57c', '#7d8cff', '#f0a33a', '#35c4c4', '#e8577e', '#d4513f', '#8b8b92'];
    const listas = Object.values(cu?.listas || {}).filter((l) => l.total > 0).sort((a, b) => b.total - a.total);
    return `<div class="mj-dos mj-igual">
      <section class="panel-i mj-sec"><h2>Pulso de GitHub <small class="mono">Nell16/sistema-evaluaciones</small></h2>
        ${racha.length ? `<p class="mj-sub">Últimos ${racha.length} runs del CI <em class="mono">${racha.filter((r) => r.ok).length} verdes · ${racha.filter((r) => !r.ok).length} rojos</em></p>
        <div class="mj-racha" role="img" aria-label="Historial de los últimos runs del CI">${racha.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener" class="${r.ok ? 'ok' : 'mal'}" title="${r.ok ? 'Verde' : 'Rojo'} · ${Math.round(r.dur)} s"></a>`).join('')}</div>` : '<p class="mj-p">Sin datos del CI todavía.</p>'}
        <div class="mj-mini">
          <div><small>Éxito del CI</small><b class="mono">${fmt(ci?.tasa, '%')}</b></div>
          <div><small>Duración media</small><b class="mono">${fmt(ci?.durMedia, 's')}</b></div>
          <div><small>PR abiertos</small><b class="mono">${fmt(pr?.abiertos)}</b></div>
          <div><small>PR 30 días</small><b class="mono">${fmt(pr?.fusionados30d)}</b></div>
        </div></section>
      <section class="panel-i mj-sec"><h2>Pulso de ClickUp <small class="mono">${rs ? rs.total + ' tareas' : 'sin datos'}</small></h2>
        ${rs ? `<p class="mj-sub">Estado de las tareas</p><div class="mj-apilada" role="img" aria-label="Tareas por estado">${estados.map(([n, v], i) => `<i style="width:${(100 * v) / tot}%;background:${PAL[i % PAL.length]}" title="${esc(n)}: ${v}"></i>`).join('')}</div>
        <div class="mj-ley">${estados.map(([n, v], i) => `<span><i style="background:${PAL[i % PAL.length]}"></i>${esc(n)} <b class="mono">${v}</b></span>`).join('')}</div>
        <table class="mj-lista-t"><thead><tr><th>Lista</th><th>Total</th><th>Abiertas</th><th>Cierre</th></tr></thead><tbody>${listas.map((l) => `<tr class="${/bug/i.test(l.nombre) ? 'bug' : ''}"><td>${esc(l.nombre)}</td><td class="mono">${l.total}</td><td class="mono">${l.abiertas}</td><td class="mono">${l.tiempo_medio_cierre_h == null ? '–' : Math.round(l.tiempo_medio_cierre_h) + ' h'}</td></tr>`).join('')}</tbody></table>` : '<p class="mj-p">Sin datos de ClickUp todavía.</p>'}
      </section></div>`;
  }
  function seccionKpis(m) {
    const r = resumenKpis(kpis), h = m.historial;
    const ult = h.length ? h[h.length - 1].f : null;
    return `<section class="panel-i mj-sec"><h2>Monitoreo de KPI de calidad <small class="mono">ISO/IEC 25010</small></h2>
      <p class="mj-p">Cada KPI se calcula solo con datos reales de GitHub y ClickUp. Edita la meta y mira el semáforo cambiar. La medición del día se guarda sola, así se ve la tendencia.</p>
      <div class="mj-acciones"><button type="button" class="btn primario" id="mj-medir">Registrar medición ahora</button><button type="button" class="btn" id="mj-nuevo">Agregar KPI propio</button><span class="mono mj-nota">${h.length} medición${h.length === 1 ? '' : 'es'}${ult ? ' · última ' + esc(ult) : ''}</span></div>
      <form class="mj-form" id="mj-form" hidden>
        <input name="nombre" placeholder="Nombre del KPI" required maxlength="60">
        <select name="car" aria-label="Característica">${CARACTERISTICAS.map((c) => `<option>${c}</option>`).join('')}</select>
        <input name="valor" type="number" step="any" placeholder="Valor actual" required>
        <input name="meta" type="number" step="any" placeholder="Meta" required>
        <input name="unidad" placeholder="Unidad (% h s)" maxlength="6">
        <select name="mejor" aria-label="Sentido"><option value="mayor">Mayor es mejor</option><option value="menor">Menor es mejor</option></select>
        <button class="btn primario" type="submit">Agregar</button></form>
      <div class="mj-grid">${kpis.map((k) => tarjetaKpi(k, h)).join('')}</div></section>
      ${pulso()}
      <div class="mj-dos mj-igual">
        <section class="panel-i mj-sec"><h2>Calidad por característica</h2>${porCaracteristica()}</section>
        <section class="panel-i mj-sec"><h2>Qué mejorar primero</h2>${r.peores.length ? r.peores.slice(0, 3).map((k, i) => `<div class="mj-peor"><span class="n mono">${i + 1}</span><div><b>${esc(k.nombre)}</b><small>${fmt(k.valor, k.unidad)} frente a la meta ${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}. ${esc(k.por)}</small></div><button type="button" class="btn" data-ciclo-kpi="${esc(k.id)}">Abrir ciclo</button></div>`).join('') : '<p class="mj-p">Todos los KPI medidos están en meta.</p>'}</section>
      </div>`;
  }

  /* ---------- 2. DPMO ---------- */
  function panelResultado(d) {
    const { v, s, r } = resultadoDpmo(d), p = s === null || !Number.isFinite(s) ? null : Math.max(0, Math.min(1, (s - 1) / 5));
    return `<div class="mj-lcd"><small class="mono">DPMO</small><b class="mono">${v === null ? '–' : Math.round(v).toLocaleString('es')}</b></div>
      <div class="mj-res"><div><small>Nivel sigma</small><b class="mono">${s === null ? '–' : Number.isFinite(s) ? s.toFixed(2) : '< 0'}</b></div><div><small>Rendimiento</small><b class="mono">${r === null ? '–' : r.toFixed(2) + ' %'}</b></div><div><small>Defectos por unidad</small><b class="mono">${v === null ? '–' : (v * d.oportunidades / 1e6).toFixed(3)}</b></div></div>
      <div class="mj-escala" role="img" aria-label="Nivel sigma ${s === null ? 'sin calcular' : s}"><div class="mj-escala-b">${[1, 2, 3, 4, 5, 6].map((n) => `<span class="${s !== null && s >= n ? 'on' : ''}">${n}σ</span>`).join('')}</div>${p === null ? '' : `<i class="mj-marca" style="left:${p * 100}%"></i>`}</div>
      <p class="mj-lectura">${esc(lectura(s))}</p>
      <p class="mj-formula-p mono">${v === null ? 'DPMO = defectos × 1.000.000 / (unidades × oportunidades)' : `DPMO = ${d.defectos} × 1.000.000 / (${d.unidades} × ${d.oportunidades}) = ${Math.round(v).toLocaleString('es')}`}</p>`;
  }
  function seccionDpmo(m) {
    const d = m.dpmo, caso = CASOS_DPMO[d.caso] || (d.caso === 'ci' ? { unidad: 'runs válidos del CI en GitHub', oportunidad: 'un resultado por run' } : d.caso === 'bugs' ? { unidad: 'tareas de ClickUp que no son bugs', oportunidad: 'una por tarea' } : null);
    return `<section class="panel-i mj-sec"><h2>Calculadora de DPMO <small class="mono">Six Sigma</small></h2>
      <p class="mj-p">Defects Per Million Opportunities mide cuántos defectos habría si el proceso se repitiera un millón de veces. Elige un caso o escribe tus propios datos.</p>
      <div class="mj-dpmo"><div class="mj-entrada">
        <div class="mj-casos" role="group" aria-label="Caso">${Object.entries(CASOS_DPMO).map(([k, c]) => `<button type="button" class="btn" data-caso="${k}" aria-pressed="${d.caso === k}">${esc(c.nombre)}</button>`).join('')}<button type="button" class="btn" data-caso="ci" aria-pressed="${d.caso === 'ci'}">CI de GitHub (real)</button><button type="button" class="btn" data-caso="bugs" aria-pressed="${d.caso === 'bugs'}">Bugs de ClickUp (real)</button><button type="button" class="btn" data-caso="libre" aria-pressed="${d.caso === 'libre'}">Libre</button></div>
        <label>Defectos encontrados<input type="number" min="0" step="any" data-d="defectos" value="${d.defectos}"></label>
        <label>Unidades revisadas<small>${esc(caso?.unidad || 'unidades del proceso')}</small><input type="number" min="1" step="any" data-d="unidades" value="${d.unidades}"></label>
        <label>Oportunidades de error por unidad<small>${esc(caso?.oportunidad || 'puntos donde puede haber un defecto')}</small><input type="number" min="1" step="any" data-d="oportunidades" value="${d.oportunidades}"></label>
      </div><div class="mj-salida" id="mj-salida">${panelResultado(d)}</div></div>
      <table class="mj-tabla"><caption>Referencia: nivel sigma frente a DPMO</caption><thead><tr><th>Sigma</th>${TABLA_SIGMA.map((t) => `<th>${t.s}σ</th>`).join('')}</tr></thead><tbody><tr><th>DPMO</th>${TABLA_SIGMA.map((t) => `<td class="mono">${t.dpmo.toLocaleString('es')}</td>`).join('')}</tr></tbody></table></section>`;
  }

  /* ---------- 3. Ciclo ---------- */
  function lineaBasePanel(c) {
    const cmp = compararBase(c.base, kpis), ic = { mejora: '▲', empeora: '▼', igual: '=' };
    return `<div class="mj-base"><div class="mj-base-cab"><div><b>Antes y después</b><small>${c.base ? `Línea base del ${esc(c.base.f)}. Compárala con los datos de hoy en la fase Check.` : 'Fija la línea base al empezar el ciclo para medir si la mejora funcionó.'}</small></div><div class="mj-base-b"><button type="button" class="btn primario" id="mj-base">${c.base ? 'Actualizar línea base' : 'Fijar línea base de hoy'}</button>${c.base ? '<button type="button" class="btn" id="mj-base-x">Quitar</button>' : ''}</div></div>
      ${cmp.length ? `<div class="mj-cmp">${cmp.map((x) => `<div class="mj-cmp-f ${x.mejora}"><span>${esc(x.nombre)}</span><b class="mono">${fmt(x.antes, x.unidad)} → ${fmt(x.ahora, x.unidad)}</b><em class="mono">${ic[x.mejora]}</em></div>`).join('')}</div>` : ''}</div>`;
  }
  function seccionCiclo(m) {
    const c = m.ciclo, def = CICLOS[c.metodo], av = avanceCiclo(c.metodo, c), textos = c.texto[c.metodo], listas = c.lista[c.metodo];
    return `<section class="panel-i mj-sec"><h2>Ciclo de mejora continua</h2>
      <p class="mj-p">Aplica PDCA o DMAIC a una situación real y completa la lista de cotejo de cada fase.</p>
      <div class="mj-ciclo-barra"><div class="mj-casos" role="group" aria-label="Método">${Object.keys(CICLOS).map((k) => `<button type="button" class="btn" data-metodo="${k}" aria-pressed="${c.metodo === k}">${k}</button>`).join('')}</div>
        <label class="mj-sel">Caso<select id="mj-caso-c">${Object.entries(CASOS_CICLO).map(([k, x]) => `<option value="${k}" ${c.caso === k ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}<option value="libre" ${c.caso === 'libre' ? 'selected' : ''}>Libre (escribo yo)</option></select></label>
        <button type="button" class="btn primario" id="mj-borrador">Cargar borrador con mis datos</button>
        <div class="mj-av"><b class="mono">${av}%</b><i><b style="width:${av}%"></b></i></div></div>
      ${lineaBasePanel(c)}
      <p class="mj-p mono">${esc(def.nombre)}</p>
      <div class="mj-fases">${def.fases.map((f, i) => `<article class="mj-fase" style="--i:${i}"><header><span class="hex mono">${f.id}</span><div><b>${f.nombre}</b><small>${esc(f.guia)}</small></div></header>
        <textarea data-fase="${f.id}" rows="4" maxlength="900" placeholder="Describe esta fase con tu caso...">${esc(textos[f.id] || '')}</textarea>
        <ul class="mj-lista">${f.lista.map((t, j) => `<li><label><input type="checkbox" data-lista="${f.id}:${j}" ${listas[f.id]?.[j] ? 'checked' : ''}> ${esc(t)}</label></li>`).join('')}</ul>
        ${c.metodo === 'DMAIC' && f.id === 'M' ? '<button type="button" class="btn" data-seccion="dpmo">Abrir calculadora de DPMO</button>' : ''}</article>`).join('')}</div></section>`;
  }

  /* ---------- 4. SQA ---------- */
  const equipo = () => { const e = store.get(); return [...new Set([e.pareja?.a, e.pareja?.b, ...(github.datos?.contribuyentes || []).map((c) => c.login)].filter(Boolean))]; };
  const SIN = '<em class="mj-pend">Pendiente</em>';
  const lista = (v) => (v && String(v).trim() ? esc(v) : SIN);

  /** Documento en papel: se ve como quedará el plan y resalta la sección que estás editando. */
  function papelSqa(q) {
    const e = store.get(), pu = puertasSqa(q, kpis), rs = riesgosDe(q), comp = completitudSqa(q), act = actividadesDe(q).filter((x) => (q.actividades || []).includes(x.id) || (q.extra || []).some((y) => y.id === x.id));
    const sec = (id, n, t, c) => `<section class="mj-ps ${pasoSqa === id ? 'activa' : ''} ${comp.lista.find((x) => x.id === id)?.ok ? 'ok' : ''}" data-ps="${id}"><h4><span class="mono">${n}</span> ${t}</h4>${c}</section>`;
    return `<header class="mj-pp"><small class="mono">PLAN DE ASEGURAMIENTO DE CALIDAD · SQA</small><h3>${esc('sistema-evaluaciones')}</h3><p>${esc([e.pareja?.a, e.pareja?.b].filter(Boolean).join(' y ') || 'Pareja sin registrar')} · ${esc(e.fecha)}</p></header>
      ${sec('proposito', 1, 'Propósito y alcance', `<p><b>Objetivo.</b> ${lista(q.objetivo)}</p><p><b>Alcance.</b> ${lista(q.alcance)}</p>`)}
      ${sec('estandares', 2, 'Estándares', ESTANDARES.filter((x) => (q.estandares || []).includes(x.id)).length ? `<ul>${ESTANDARES.filter((x) => (q.estandares || []).includes(x.id)).map((x) => `<li><b>${esc(x.nombre)}</b>: ${esc(x.uso)}</li>`).join('')}</ul>` : SIN)}
      ${sec('actividades', 3, 'Actividades de aseguramiento', act.length ? `<table><thead><tr><th>Actividad</th><th>Frecuencia</th><th>Responsable</th></tr></thead><tbody>${act.map((x) => `<tr><td>${esc(x.texto)}</td><td>${esc(frecuenciaDe(q, x))}</td><td>${q.resp?.[x.id] ? esc(q.resp[x.id]) : '<em class="mj-pend">por asignar</em>'}</td></tr>`).join('')}</tbody></table>` : SIN)}
      ${sec('roles', 4, 'Roles', `<ul><li><b>Calidad:</b> ${lista(q.roles?.calidad)}</li><li><b>Desarrollo:</b> ${lista(q.roles?.desarrollo)}</li><li><b>Pruebas:</b> ${lista(q.roles?.pruebas)}</li></ul>`)}
      ${sec('metricas', 5, 'Métricas y puertas de calidad', pu.total ? `<table><thead><tr><th>KPI</th><th>Hoy</th><th>Umbral</th><th></th></tr></thead><tbody>${pu.lista.map((k) => `<tr><td>${esc(k.nombre)}</td><td class="mono">${fmt(k.valor, k.unidad)}</td><td class="mono">${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}</td><td><i class="mj-pt" style="background:${COL[k.estado]}"></i></td></tr>`).join('')}</tbody></table>` : SIN)}
      ${sec('riesgos', 6, 'Riesgos y mitigación', rs.length ? `<table><thead><tr><th>Riesgo</th><th>Nivel</th><th>Mitigación</th></tr></thead><tbody>${rs.map((r) => `<tr><td>${esc(r.t)}</td><td>${esc(r.n || 'medio')}</td><td>${r.m ? esc(r.m) : '<em class="mj-pend">por definir</em>'}</td></tr>`).join('')}</tbody></table>` : SIN)}
      ${sec('criterios', 7, 'Criterios de aceptación', `<p>${lista(q.criterios)}</p>`)}`;
  }

  /** Editor del paso activo. */
  function editorSqa(q) {
    const team = equipo(), opcionesResp = (v) => `<option value="">por asignar</option>${[...new Set([...team, v].filter(Boolean))].map((n) => `<option ${n === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}`;
    const ayuda = { proposito: 'Qué quieres asegurar y hasta dónde llega el plan.', estandares: 'Elige los marcos en los que se apoya el plan. Pasa el cursor para ver para qué sirve cada uno.', actividades: 'Marca lo que el equipo hace para asegurar la calidad, con qué frecuencia y quién responde.', roles: 'Asigna a una persona real a cada rol. Pulsa un nombre para asignarlo rápido.', metricas: 'Elige los KPI que vigilará el plan. Cada uno es una puerta que hoy está en meta o no.', riesgos: 'Qué puede salir mal y cómo se evita. Detecta los riesgos desde los KPI que hoy fallan.', criterios: 'Cuándo se considera aceptado un cambio o una entrega.' }[pasoSqa];
    let cuerpo = '';
    if (pasoSqa === 'proposito') cuerpo = `<label>Objetivo<textarea data-q="objetivo" rows="4" maxlength="500" placeholder="Asegurar que el producto cumple...">${esc(q.objetivo)}</textarea></label><label>Alcance<textarea data-q="alcance" rows="4" maxlength="500" placeholder="El plan cubre...">${esc(q.alcance)}</textarea></label><div class="mj-acciones"><button type="button" class="btn primario" data-sug="proposito">Sugerir con mis datos</button></div>`;
    if (pasoSqa === 'estandares') cuerpo = `<div class="mj-est">${ESTANDARES.map((x) => { const on = (q.estandares || []).includes(x.id); return `<button type="button" class="mj-est-k ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-est="${x.id}" title="${esc(x.uso)}"><b>${esc(x.nombre)}</b><small>${esc(x.uso)}</small><i aria-hidden="true">${on ? '✓' : '+'}</i></button>`; }).join('')}</div>`;
    if (pasoSqa === 'actividades') cuerpo = `<div class="mj-act">${actividadesDe(q).map((x) => { const on = (q.actividades || []).includes(x.id) || (q.extra || []).some((y) => y.id === x.id); const propia = (q.extra || []).some((y) => y.id === x.id); return `<div class="mj-act-f ${on ? 'on' : ''}"><label class="mj-act-t"><input type="checkbox" data-act="${x.id}" ${on ? 'checked' : ''}> <span>${esc(x.texto)}</span></label><select data-frec="${x.id}" aria-label="Frecuencia">${FRECUENCIAS.map((f) => `<option ${f === frecuenciaDe(q, x) ? 'selected' : ''}>${f}</option>`).join('')}</select><select data-resp="${x.id}" aria-label="Responsable">${opcionesResp(q.resp?.[x.id])}</select>${propia ? `<button type="button" class="mj-x" data-quitar-act="${x.id}" aria-label="Quitar actividad">×</button>` : '<span></span>'}</div>`; }).join('')}</div>
      <form class="mj-add" id="mj-add-act"><input name="t" placeholder="Agregar otra actividad (ej. revisión de accesibilidad)" maxlength="120" required><button class="btn" type="submit">Agregar</button></form>`;
    if (pasoSqa === 'roles') cuerpo = `<div class="mj-roles-g">${[['calidad', 'Responsable de calidad', 'Vigila el plan, los KPI y las puertas de calidad.'], ['desarrollo', 'Desarrollo', 'Implementa, corrige defectos y mantiene el CI verde.'], ['pruebas', 'Pruebas', 'Diseña, ejecuta y documenta las pruebas.']].map(([k, n, d]) => `<div class="mj-rol"><b>${n}</b><small>${d}</small><input list="mj-personas" data-rol="${k}" value="${esc(q.roles?.[k] || '')}" maxlength="60" placeholder="Nombre o usuario de GitHub"><div class="mj-chips-p">${team.slice(0, 6).map((n2) => `<button type="button" data-asignar="${k}:${esc(n2)}" class="${q.roles?.[k] === n2 ? 'on' : ''}">${esc(n2)}</button>`).join('')}</div></div>`).join('')}</div><datalist id="mj-personas">${team.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`;
    if (pasoSqa === 'metricas') { const pu = puertasSqa(q, kpis); cuerpo = `<div class="mj-puertas-r"><b class="mono">${pu.ok}/${pu.medidas}</b><span>puertas en meta hoy${pu.total > pu.medidas ? ` · ${pu.total - pu.medidas} sin datos` : ''}</span><i><b style="width:${pu.medidas ? (100 * pu.ok) / pu.medidas : 0}%"></b></i></div><div class="mj-kpi-sel">${kpis.map((k) => { const on = (q.kpis || []).includes(k.id); return `<button type="button" class="mj-kpi-k ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-kpi-sqa="${esc(k.id)}" style="--c:${COL[k.estado]}"><i aria-hidden="true"></i><span><b>${esc(k.nombre)}</b><small>${fmt(k.valor, k.unidad)} · ${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}</small></span><em class="mono">${on ? '✓' : '+'}</em></button>`; }).join('')}</div>`; }
    if (pasoSqa === 'riesgos') cuerpo = `<div class="mj-acciones"><button type="button" class="btn primario" data-sug="riesgos">Detectar desde mis KPI</button><button type="button" class="btn" id="mj-add-riesgo">Agregar riesgo</button></div><div class="mj-riesgos">${riesgosDe(q).map((r, i) => `<div class="mj-riesgo" data-n="${r.n || 'medio'}"><div class="mj-riesgo-c"><input data-r="${i}:t" value="${esc(r.t)}" placeholder="Riesgo" maxlength="200" aria-label="Riesgo"><select data-r="${i}:n" aria-label="Nivel">${['alto', 'medio', 'bajo'].map((n) => `<option ${n === (r.n || 'medio') ? 'selected' : ''}>${n}</option>`).join('')}</select><button type="button" class="mj-x" data-quitar-r="${i}" aria-label="Quitar riesgo">×</button></div><input data-r="${i}:m" value="${esc(r.m)}" placeholder="Cómo se evita o se reduce" maxlength="240" aria-label="Mitigación"></div>`).join('') || '<p class="mj-p">Aún no hay riesgos. Detéctalos desde tus KPI o agrégalos a mano.</p>'}</div>`;
    if (pasoSqa === 'criterios') cuerpo = `<label>Criterios de aceptación<textarea data-q="criterios" rows="5" maxlength="500" placeholder="Un cambio se acepta si...">${esc(q.criterios)}</textarea></label><div class="mj-acciones"><button type="button" class="btn primario" data-sug="criterios">Sugerir criterios</button></div>`;
    return `<div class="mj-ed"><h3>${SQA_PASOS.find((x) => x.id === pasoSqa).nombre}</h3><p class="mj-p">${ayuda}</p>${cuerpo}</div>`;
  }

  function seccionSqa(m) {
    const q = m.sqa, comp = completitudSqa(q), idx = SQA_PASOS.findIndex((x) => x.id === pasoSqa);
    return `<section class="panel-i mj-sec"><h2>Plan de aseguramiento de calidad <small class="mono">SQA Plan</small></h2>
      <div class="mj-sqa-top"><nav class="mj-pasos" aria-label="Pasos del plan">${comp.lista.map((x, i) => `<button type="button" class="${pasoSqa === x.id ? 'sel' : ''} ${x.ok ? 'ok' : ''}" data-paso="${x.id}" aria-current="${pasoSqa === x.id}"><span class="mono">${x.ok ? '✓' : i + 1}</span><b>${x.nombre}</b><small>${x.corto}</small></button>`).join('')}</nav>
        <div class="mj-sqa-meta"><div class="mj-av"><b class="mono">${comp.pct}%</b><i><b style="width:${comp.pct}%"></b></i></div><div class="mj-acciones"><button type="button" class="btn primario" id="mj-sqa-gen">Generar plan completo</button><button type="button" class="btn" id="mj-sqa-copiar">Copiar</button><button type="button" class="btn" id="mj-sqa-bajar">Descargar .md</button></div></div></div>
      <div class="mj-sqa"><div class="mj-sqa-f">${editorSqa(q)}<div class="mj-nav"><button type="button" class="btn" data-ir-paso="-1" ${idx === 0 ? 'disabled' : ''}>← Anterior</button><span class="mono">${idx + 1} / ${SQA_PASOS.length}</span><button type="button" class="btn primario" data-ir-paso="1" ${idx === SQA_PASOS.length - 1 ? 'disabled' : ''}>Siguiente →</button></div></div>
        <aside class="mj-papel" aria-label="Vista previa del documento"><div class="mj-papel-in" id="mj-papel">${papelSqa(q)}</div></aside></div></section>`;
  }

  /* ---------- 5. Práctica: dashboard de KPI ---------- */
  const chipKpi = (k) => `<span class="pr-chip" style="--c:${COL[k.estado]}" title="${esc(k.formula)}"><i></i>${esc(k.nombre)} <b class="mono">${fmt(k.valor, k.unidad)}</b></span>`;
  const yaEnDashboard = (m, nombre) => (m.propios || []).some((p) => p.nombre === nombre);
  function seccionPractica(m) {
    const pr = m.practica, elegida = HERRAMIENTAS.find((h) => h.id === pr.herramienta) || HERRAMIENTAS[0];
    const pasos = pasosConfiguracion({ github: github.datos, clickup: clickup.datos, kpis, historial: m.historial });
    const iso = coberturaIso(kpis), proc = coberturaProceso(kpis);
    const nIso = iso.filter((c) => c.cubierta).length, nProc = proc.filter((e) => e.activos.length).length, nPasos = pasos.filter((x) => x.ok).length;
    const avance = [Math.round((100 * nPasos) / pasos.length), Math.round((100 * nIso) / iso.length), Math.round((100 * nProc) / proc.length)];
    const celdaP = (h, c) => { const v = h.p[c.id]; return `<td><span class="pr-p" data-v="${v}">${v}</span></td>`; };
    const prop = (x, n) => `<button type="button" class="pr-prop ${yaEnDashboard(m, x.nombre) ? 'ya' : ''}" data-prop="${n}" ${yaEnDashboard(m, x.nombre) ? 'disabled' : ''} title="${esc(x.formula)}">${yaEnDashboard(m, x.nombre) ? '✓' : '+'} ${esc(x.nombre)}</button>`;
    const todos = propuestosTodos(), idx = (x) => todos.findIndex((y) => y.nombre === x.nombre);
    const tarjetas = [
      ['t1', 'Herramienta', 'Investigada y configurada', `${nPasos}/${pasos.length} pasos listos`, '#pr-s1'],
      ['t2', 'Calidad ISO/IEC 25010', 'Aspectos que requieren KPI', `${nIso}/${iso.length} características con KPI`, '#pr-s2'],
      ['t3', 'Proceso de software', 'Aspectos que requieren KPI', `${nProc}/${proc.length} etapas con KPI`, '#pr-s3'],
    ];
    return `<section class="pr-hero">
      <div class="pr-hero-t"><span class="marca-k">Dashboard de KPI</span><h2>Del proceso de desarrollo de software</h2><p>La herramienta, la calidad que se mide y las etapas del proceso que necesitan indicadores. Todo se calcula con los datos reales de GitHub y ClickUp.</p>
        <div class="mj-acciones"><button type="button" class="btn primario" id="pr-bajar">Descargar resumen .md</button><button type="button" class="btn" data-seccion="kpis">Ver los KPI en vivo</button></div></div>
      <div class="pr-hero-c">${tarjetas.map(([id, t, d, est, ancla], i) => `<a class="pr-t ${pr.checks[id] ? 'ok' : ''}" href="${ancla}" data-ancla="${ancla.slice(1)}"><span class="pr-t-n mono">${i + 1}</span><div class="pr-t-anillo">${anillo(avance[i], { tam: 64, color: avance[i] >= 70 ? '#2fa57c' : avance[i] >= 40 ? '#f0a33a' : '#d4513f' })}</div><div class="pr-t-c"><b>${t}</b><small>${d}</small><em class="mono">${est}</em></div><label class="pr-t-ok" title="Marcar como revisada"><input type="checkbox" data-tarea="${id}" ${pr.checks[id] ? 'checked' : ''}><span>Revisada</span></label></a>`).join('')}</div></section>
    <section class="panel-i mj-sec" id="pr-s1"><h2><span class="n-paso mono">1</span> Herramienta investigada y configurada</h2>
      <p class="mj-p">Se compararon siete herramientas con seis criterios. Pulsa una para ver su resumen; la mejor para este proyecto sale primero.</p>
      <div class="pr-podio">${[...HERRAMIENTAS].sort((a, b) => puntaje(b) - puntaje(a)).slice(0, 3).map((h, i) => `<button type="button" class="pr-pod ${h.id === pr.herramienta ? 'sel' : ''}" data-herr="${h.id}"><span class="pr-pos mono">${i + 1}</span><b>${esc(h.nombre)}</b><small>${esc(h.tipo)}</small><div class="pr-pbar"><i style="width:${(100 * puntaje(h)) / (CRITERIOS_HERR.length * 5)}%"></i></div><em class="mono">${puntaje(h)}/${CRITERIOS_HERR.length * 5}</em></button>`).join('')}</div>
      <div class="pr-tabla-w"><table class="pr-tabla"><thead><tr><th>Herramienta</th>${CRITERIOS_HERR.map((c) => `<th>${c.nombre}</th>`).join('')}<th>Total</th></tr></thead><tbody>${[...HERRAMIENTAS].sort((a, b) => puntaje(b) - puntaje(a)).map((h) => `<tr class="${h.id === pr.herramienta ? 'sel' : ''}" data-herr="${h.id}"><th><span><b>${esc(h.nombre)}</b><small>${esc(h.tipo)}</small></span></th>${CRITERIOS_HERR.map((c) => celdaP(h, c)).join('')}<td class="mono pr-tot">${puntaje(h)}/${CRITERIOS_HERR.length * 5}</td></tr>`).join('')}</tbody></table></div>
      <div class="pr-nota"><b>${esc(elegida.nombre)}</b><span>${esc(elegida.nota)}</span></div>
      <h3 class="pr-sub">Configuración realizada</h3>
      <div class="pr-pasos">${pasos.map((x) => `<div class="pr-paso ${x.ok ? 'ok' : ''}"><i aria-hidden="true">${x.ok ? '✓' : '·'}</i><div><b>${esc(x.t)}</b><small>${esc(x.d)}</small></div></div>`).join('')}</div></section>
    <section class="panel-i mj-sec" id="pr-s2"><h2><span class="n-paso mono">2</span> Calidad ISO/IEC 25010 que requiere KPI <small class="mono">${nIso}/${iso.length}</small></h2>
      <div class="pr-mapa" role="img" aria-label="Cobertura por característica">${iso.map((c) => `<div class="pr-celda ${c.cubierta ? 'cub' : ''}"><b>${c.activos.length}</b><span>${c.car}</span></div>`).join('')}</div>
      <div class="pr-grid">${iso.map((c) => `<article class="pr-card ${c.cubierta ? 'cub' : ''}"><header><b>${c.car}</b><em class="mono">${c.cubierta ? c.activos.length + ' KPI' : 'sin KPI'}</em></header><p>${esc(c.requiere)}</p><div class="pr-subs">${c.subs.map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        <div class="pr-bloque"><small>En el dashboard</small><div class="pr-chips">${c.activos.length ? c.activos.map(chipKpi).join('') : '<span class="pr-vacio">Todavía ninguno</span>'}</div></div>
        <div class="pr-bloque"><small>Conviene agregar</small><div class="pr-chips">${c.propuestos.map((x) => prop(x, idx(x))).join('')}</div></div></article>`).join('')}</div></section>
    <section class="panel-i mj-sec" id="pr-s3"><h2><span class="n-paso mono">3</span> Proceso de ingeniería de software que requiere KPI <small class="mono">${nProc}/${proc.length}</small></h2>
      <div class="pr-linea">${proc.map((e, i) => `<article class="pr-et ${e.activos.length ? 'cub' : ''}"><header><span class="pr-n mono">${i + 1}</span><b>${e.etapa}</b></header><small>${esc(e.pregunta)}</small>
        <div class="pr-bloque"><small>En el dashboard</small><div class="pr-chips">${e.activos.length ? e.activos.map(chipKpi).join('') : '<span class="pr-vacio">Todavía ninguno</span>'}</div></div>
        <div class="pr-bloque"><small>Conviene agregar</small><div class="pr-chips">${e.propuesto.map((x) => prop(x, idx(x))).join('')}</div></div></article>`).join('')}</div></section>`;
  }

  /* ---------- Pintado ---------- */
  function pintar() {
    kpis = kpisActuales();
    const m = asegurar(JSON.parse(JSON.stringify(store.get())));
    const cuerpo = seccion === 'kpis' ? seccionKpis(m) : seccion === 'dpmo' ? seccionDpmo(m) : seccion === 'ciclo' ? seccionCiclo(m) : seccion === 'practica' ? seccionPractica(m) : seccionSqa(m);
    el.innerHTML = `<div class="hoja mj"><header class="tab-cab"><div><span class="marca-k">Unidad IV · Mejora continua</span><h1>Mejora continua y monitoreo</h1></div><p>KPI de calidad, DPMO, ciclos PDCA/DMAIC y plan SQA con tus datos reales.</p></header>
      ${resumen()}
      <nav class="mj-tabs vista-sel" role="tablist" aria-label="Secciones de mejora continua">${SECCIONES.map(([k, n], i) => `<button type="button" role="tab" class="btn" data-seccion="${k}" aria-selected="${seccion === k}" aria-pressed="${seccion === k}"><span class="mono">${i + 1}</span> ${n}</button>`).join('')}<span class="mj-espacio"></span><button type="button" class="btn" id="mj-informe">Descargar informe .md</button><button type="button" class="btn" data-ir="informe">Ver informe</button></nav>
      <div class="mj-cuerpo" data-sec="${seccion}">${cuerpo}</div></div>`;
    if (!el._mjListo) { animarNumeros(el.querySelector('.mj-kpis')); el._mjListo = true; }
    enlazar();
  }

  function enlazar() {
    el.querySelectorAll('[data-seccion]').forEach((b) => (b.onclick = () => { seccion = b.dataset.seccion; pintar(); el.scrollTop = 0; }));
    el.querySelectorAll('[data-ir]').forEach((b) => (b.onclick = () => ir(b.dataset.ir)));
    el.querySelector('#mj-informe')?.addEventListener('click', () => { descargar('mejora-continua.md', construirMarkdownMejora(store.get(), kpis, AVISO), 'text/markdown'); toast('Informe de mejora descargado'); });
    // KPI
    el.querySelector('#mj-medir')?.addEventListener('click', () => { mut((m) => { m.historial = registrarMedicion(m.historial, kpis); }); toast('Medición registrada'); });
    el.querySelector('#mj-nuevo')?.addEventListener('click', () => { const f = el.querySelector('#mj-form'); f.hidden = !f.hidden; f.querySelector('input')?.focus(); });
    el.querySelector('#mj-form')?.addEventListener('submit', (ev) => { ev.preventDefault(); const f = new FormData(ev.target); mut((m) => { m.propios.push({ id: 'p' + Date.now().toString(36), nombre: f.get('nombre'), car: f.get('car'), valor: +f.get('valor'), meta: +f.get('meta'), unidad: f.get('unidad'), mejor: f.get('mejor') }); }, true); toast('KPI agregado'); });
    el.querySelectorAll('[data-quitar]').forEach((b) => (b.onclick = () => mut((m) => { m.propios = m.propios.filter((p) => p.id !== b.dataset.quitar); }, true)));
    el.querySelectorAll('[data-meta]').forEach((i) => i.addEventListener('change', () => mut((m) => {
      const id = i.dataset.meta, p = m.propios.find((x) => x.id === id), v = i.value === '' ? null : +i.value;
      if (p) p.meta = v; else if (v === null) delete m.metas[id]; else m.metas[id] = v;
    })));
    el.querySelectorAll('[data-meta]').forEach((i) => i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') i.blur(); }));
    el.querySelectorAll('[data-ciclo-kpi]').forEach((b) => (b.onclick = () => { mut((m) => { m.ciclo.caso = 'ci'; m.ciclo.texto[m.ciclo.metodo] = borradorCiclo(m.ciclo.metodo, 'ci', kpis); }); seccion = 'ciclo'; pintar(); toast('Ciclo creado con el KPI más débil'); }));
    // DPMO
    el.querySelectorAll('[data-caso]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.caso;
      mut((m) => {
        m.dpmo.caso = k;
        if (CASOS_DPMO[k]) Object.assign(m.dpmo, { defectos: CASOS_DPMO[k].defectos, unidades: CASOS_DPMO[k].unidades, oportunidades: CASOS_DPMO[k].oportunidades });
        else if (k === 'bugs') { const b = dpmoDeClickUp(clickup.datos); if (b) Object.assign(m.dpmo, b); else toast('Aún no hay datos de ClickUp'); }
        else if (k === 'ci') { const ci = github.datos?.ci; if (ci?.validos) Object.assign(m.dpmo, { defectos: ci.validos - ci.exitosos, unidades: ci.validos, oportunidades: 1 }); else toast('Aún no hay datos del CI'); }
      });
    }));
    el.querySelectorAll('[data-d]').forEach((i) => i.addEventListener('input', () => {
      mut((m) => { m.dpmo[i.dataset.d] = i.value === '' ? '' : +i.value; if (m.dpmo.caso !== 'libre') m.dpmo.caso = 'libre'; });
      const o = el.querySelector('#mj-salida'); if (o) o.innerHTML = panelResultado(M(store.get()).dpmo);
      el.querySelectorAll('[data-caso]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.caso === 'libre')));
    }));
    // Ciclo
    el.querySelectorAll('[data-metodo]').forEach((b) => (b.onclick = () => mut((m) => { m.ciclo.metodo = b.dataset.metodo; })));
    el.querySelector('#mj-caso-c')?.addEventListener('change', (ev) => mut((m) => { m.ciclo.caso = ev.target.value; }));
    el.querySelector('#mj-base')?.addEventListener('click', () => { mut((m) => { m.ciclo.base = lineaBase(kpis); }, true); toast('Línea base fijada con los KPI de hoy'); });
    el.querySelector('#mj-base-x')?.addEventListener('click', () => mut((m) => { delete m.ciclo.base; }, true));
    el.querySelector('#mj-borrador')?.addEventListener('click', () => { mut((m) => { m.ciclo.texto[m.ciclo.metodo] = borradorCiclo(m.ciclo.metodo, m.ciclo.caso === 'libre' ? 'form' : m.ciclo.caso, kpis); }, true); toast('Borrador cargado: edítalo con tu caso'); });
    el.querySelectorAll('[data-fase]').forEach((t) => t.addEventListener('input', () => mut((m) => { m.ciclo.texto[m.ciclo.metodo][t.dataset.fase] = t.value; })));
    el.querySelectorAll('[data-lista]').forEach((c) => c.addEventListener('change', () => mut((m) => { const [f, j] = c.dataset.lista.split(':'); ((m.ciclo.lista[m.ciclo.metodo] ||= {})[f] ||= [])[+j] = c.checked; })));
    // Práctica
    el.querySelectorAll('[data-tarea]').forEach((c) => c.addEventListener('change', () => mut((m) => { m.practica.checks[c.dataset.tarea] = c.checked; })));
    el.querySelectorAll('[data-herr]').forEach((r) => (r.onclick = () => mut((m) => { m.practica.herramienta = r.dataset.herr; })));
    el.querySelectorAll('[data-ancla]').forEach((a) => (a.onclick = (ev) => { if (ev.target.closest('.pr-t-ok')) return; ev.preventDefault(); el.querySelector('#' + a.dataset.ancla)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
    el.querySelectorAll('[data-prop]').forEach((b) => (b.onclick = () => {
      const x = propuestosTodos()[+b.dataset.prop]; if (!x) return;
      const v = window.prompt(`Valor actual de «${x.nombre}»${x.unidad ? ' (' + x.unidad + ')' : ''}. Déjalo vacío si todavía no lo mides.`, '');
      if (v === null) return;
      mut((m) => { m.propios.push({ id: 'p' + Date.now().toString(36), nombre: x.nombre, car: x.car, valor: v.trim() === '' ? null : +v, meta: x.meta, unidad: x.unidad, mejor: x.mejor, formula: x.formula }); }, true);
      toast('KPI agregado al dashboard');
    }));
    el.querySelector('#pr-bajar')?.addEventListener('click', () => { descargar('practica-dashboard-kpi.md', construirMarkdownPractica(store.get(), kpis, { github: github.datos, clickup: clickup.datos }, AVISO), 'text/markdown'); toast('Práctica descargada'); });
    // SQA
    const refrescarPapel = () => { const p = el.querySelector('#mj-papel'); if (p) p.innerHTML = papelSqa(asegurar(JSON.parse(JSON.stringify(store.get()))).sqa); };
    const qActual = () => asegurar(JSON.parse(JSON.stringify(store.get()))).sqa;
    el.querySelectorAll('[data-paso]').forEach((b) => (b.onclick = () => { pasoSqa = b.dataset.paso; pintar(); }));
    el.querySelectorAll('[data-ir-paso]').forEach((b) => (b.onclick = () => { const i = SQA_PASOS.findIndex((x) => x.id === pasoSqa) + +b.dataset.irPaso; if (SQA_PASOS[i]) { pasoSqa = SQA_PASOS[i].id; pintar(); } }));
    el.querySelectorAll('[data-q]').forEach((t) => t.addEventListener('input', () => { mut((m) => { m.sqa[t.dataset.q] = t.value; }); refrescarPapel(); }));
    el.querySelectorAll('[data-rol]').forEach((t) => t.addEventListener('input', () => { mut((m) => { m.sqa.roles[t.dataset.rol] = t.value; }); refrescarPapel(); }));
    el.querySelectorAll('[data-asignar]').forEach((b) => (b.onclick = () => { const [k, n] = b.dataset.asignar.split(/:(.+)/); mut((m) => { m.sqa.roles[k] = n; }); pintar(); }));
    el.querySelectorAll('[data-est]').forEach((c) => (c.onclick = () => mut((m) => { const s2 = new Set(m.sqa.estandares); s2.has(c.dataset.est) ? s2.delete(c.dataset.est) : s2.add(c.dataset.est); m.sqa.estandares = [...s2]; })));
    el.querySelectorAll('[data-act]').forEach((c) => c.addEventListener('change', () => mut((m) => { const id = c.dataset.act, propia = m.sqa.extra.some((y) => y.id === id); if (propia) { if (!c.checked) m.sqa.extra = m.sqa.extra.filter((y) => y.id !== id); } else { const s2 = new Set(m.sqa.actividades); c.checked ? s2.add(id) : s2.delete(id); m.sqa.actividades = [...s2]; } })));
    el.querySelectorAll('[data-frec]').forEach((c) => c.addEventListener('change', () => { mut((m) => { m.sqa.frec[c.dataset.frec] = c.value; }); refrescarPapel(); }));
    el.querySelectorAll('[data-resp]').forEach((c) => c.addEventListener('change', () => { mut((m) => { m.sqa.resp[c.dataset.resp] = c.value; }); refrescarPapel(); }));
    el.querySelector('#mj-add-act')?.addEventListener('submit', (ev) => { ev.preventDefault(); const t = new FormData(ev.target).get('t').trim(); if (t) mut((m) => { const id = 'x' + Date.now().toString(36); m.sqa.extra.push({ id, texto: t, cuando: 'cada sprint' }); }, true); });
    el.querySelectorAll('[data-quitar-act]').forEach((b) => (b.onclick = () => mut((m) => { m.sqa.extra = m.sqa.extra.filter((y) => y.id !== b.dataset.quitarAct); }, true)));
    el.querySelectorAll('[data-kpi-sqa]').forEach((b) => (b.onclick = () => mut((m) => { const s2 = new Set(m.sqa.kpis); s2.has(b.dataset.kpiSqa) ? s2.delete(b.dataset.kpiSqa) : s2.add(b.dataset.kpiSqa); m.sqa.kpis = [...s2]; })));
    el.querySelector('#mj-add-riesgo')?.addEventListener('click', () => mut((m) => { m.sqa.riesgos = [...riesgosDe(m.sqa), { t: '', m: '', n: 'medio' }]; }, true));
    el.querySelectorAll('[data-quitar-r]').forEach((b) => (b.onclick = () => mut((m) => { m.sqa.riesgos = riesgosDe(m.sqa).filter((_, i) => i !== +b.dataset.quitarR); }, true)));
    el.querySelectorAll('[data-r]').forEach((i) => { const ev = i.tagName === 'SELECT' ? 'change' : 'input'; i.addEventListener(ev, () => { const [n, c] = i.dataset.r.split(':'); mut((m) => { const r = riesgosDe(m.sqa).map((x) => ({ ...x })); r[+n][c] = i.value; m.sqa.riesgos = r; }); if (c === 'n') i.closest('.mj-riesgo').dataset.n = i.value; refrescarPapel(); }); });
    el.querySelectorAll('[data-sug]').forEach((b) => (b.onclick = () => { const bd = borradorSqa(store.get(), kpis, equipo()); const k = b.dataset.sug; mut((m) => { if (k === 'proposito') { m.sqa.objetivo = bd.objetivo; m.sqa.alcance = bd.alcance; } else if (k === 'riesgos') m.sqa.riesgos = bd.riesgos; else if (k === 'criterios') m.sqa.criterios = bd.criterios; }, true); pintar(); toast('Sugerencia cargada: edítala con tu caso'); }));
    el.querySelector('#mj-sqa-gen')?.addEventListener('click', () => { mut((m) => { Object.assign(m.sqa, borradorSqa(store.get(), kpis, equipo())); }, true); toast('Plan generado con tus datos: revisa cada paso'); });
    el.querySelector('#mj-sqa-copiar')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(sqaTexto()); toast('Plan copiado'); } catch { toast('El navegador bloqueó el portapapeles'); } });
    el.querySelector('#mj-sqa-bajar')?.addEventListener('click', () => { descargar('plan-sqa.md', '# Plan de aseguramiento de calidad (SQA)\n' + sqaTexto() + `\n---\n\n_${AVISO}_\n`, 'text/markdown'); toast('Plan SQA descargado'); });
  }
  const sqaTexto = () => construirMarkdownMejora({ ...store.get(), mejora: { sqa: asegurar(JSON.parse(JSON.stringify(store.get()))).sqa } }, kpis).split('## 4. Plan de aseguramiento de calidad (SQA)')[1] || '';

  /** Una medición por día, guardada sola cuando hay datos. */
  function autoMedir() {
    kpis = kpisActuales();
    const hoy = new Date().toISOString().slice(0, 10), h = M(store.get()).historial || [];
    if (!kpis.some((k) => k.valor !== null && !k.propio)) return;
    const nuevo = registrarMedicion(h, kpis, hoy);
    if (JSON.stringify(nuevo) !== JSON.stringify(h)) mut((m) => { m.historial = nuevo; });
  }

  const escribiendo = () => { const a = document.activeElement; return el.contains(a) && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['checkbox', 'radio'].includes(a.type))); };
  el.addEventListener('focusout', () => setTimeout(() => { if (sucio && !escribiendo()) { sucio = false; pintar(); } }, 0));
  autoMedir();
  pintar();
  const baja = store.suscribir(() => { if (!escribiendo()) pintar(); });
  const vivo = () => { autoMedir(); if (!escribiendo()) pintar(); };
  addEventListener('vivo', vivo);
  return () => { baja(); removeEventListener('vivo', vivo); };
}
