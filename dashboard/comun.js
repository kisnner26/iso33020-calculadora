// Piezas compartidas del dashboard. Usa los mismos módulos y estilos que la calculadora.
import { store } from '../js/store.js';
import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';
import { nivelAlcanzado } from '../js/calculo.js';
import { medirKpis, resumenKpis, fmt, ctxClickUp, serieDe, tendencia, registrarMedicion, tasaAcumulada, rachaCi, CARACTERISTICAS } from '../js/mejora.js';
import { spark } from '../js/ui/graficos.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const COL = { ok: '#2fa57c', alerta: '#f0a33a', mal: '#d4513f', sin: '#8b8b92' };
export const ET = { ok: 'EN META', alerta: 'ALERTA', mal: 'FUERA', sin: 'SIN DATOS' };

/** Garantiza la estructura de «mejora» en el estado (compartido con la calculadora). */
export function asegurar(s) {
  s.mejora ||= {}; const m = s.mejora;
  m.metas ||= {}; m.propios ||= []; m.historial ||= [];
  m.practica ||= {}; m.practica.herramienta ||= 'propia'; m.practica.checks ||= {};
  return m;
}
export const mejora = () => asegurar(JSON.parse(JSON.stringify(store.get())));
export const mut = (fn, historia = false) => store.mutar((s) => fn(asegurar(s)), { historia });

export function kpisActuales() {
  const e = store.get(), m = mejora();
  return medirKpis({ g: github.datos, c: ctxClickUp(clickup.datos), e: { nivel: nivelAlcanzado(e.ratings).nivel } }, m.metas, m.propios);
}

/** Una medición por día, guardada sola cuando hay datos reales. */
export function autoMedir() {
  const kpis = kpisActuales(), h = mejora().historial;
  if (!kpis.some((k) => k.valor !== null && !k.propio)) return;
  const nuevo = registrarMedicion(h, kpis);
  if (JSON.stringify(nuevo) !== JSON.stringify(h)) mut((m) => { m.historial = nuevo; });
}

export const chipKpi = (k) => `<span class="pr-chip" style="--c:${COL[k.estado]}" title="${esc(k.formula)}"><i></i>${esc(k.nombre)} <b class="mono">${fmt(k.valor, k.unidad)}</b></span>`;

const serieReal = (k) => {
  const ci = github.datos?.ci?.serie;
  if (k.id === 'ci-dur' && ci?.length > 1) return ci.map((r) => r.dur);
  if (k.id === 'ci-exito' && ci?.length > 1) return tasaAcumulada(ci);
  return null;
};
export function tarjetaKpi(k, h) {
  const hist = serieDe(h, k.id), real = serieReal(k), serie = hist.filter((x) => x !== null).length > 1 ? hist : (real || hist), tnd = tendencia(hist, k.mejor);
  const flecha = tnd === 'mejora' ? '<span class="mj-tnd bien">▲ mejora</span>' : tnd === 'empeora' ? '<span class="mj-tnd mal">▼ empeora</span>' : tnd === 'igual' ? '<span class="mj-tnd">= igual</span>' : '';
  return `<article class="mj-card" data-e="${k.estado}" style="--c:${COL[k.estado]}">
    <header><span class="mj-led" aria-hidden="true"></span><b>${esc(k.nombre)}</b>${k.propio ? `<button type="button" class="mj-x" data-quitar="${esc(k.id)}" aria-label="Quitar KPI">×</button>` : ''}</header>
    <div class="mj-chips"><span>${esc(k.car)}</span><span>${k.fuente}</span></div>
    <div class="mj-valor"><b class="mono">${fmt(k.valor, k.unidad)}</b><em class="mono">${ET[k.estado]}</em></div>
    <div class="mj-meta"><label>Meta ${k.mejor === 'menor' ? '≤' : '≥'}<input type="number" step="any" value="${k.meta ?? ''}" data-meta="${esc(k.id)}" aria-label="Meta de ${esc(k.nombre)}"></label>${flecha}</div>
    <div class="mj-spark">${serie.filter((x) => x !== null).length > 1 ? spark(serie.map((x) => x ?? 0), { w: 220, h: 34, color: COL[k.estado] }) : '<small class="mono">sin historial todavía</small>'}</div>
    <div class="mj-cumple" aria-hidden="true"><i style="width:${k.cumple ?? 0}%"></i></div>
    <small class="mj-formula">${esc(k.formula)}</small></article>`;
}

export function pulso() {
  const ci = github.datos?.ci, racha = rachaCi(ci), pr = github.datos?.pr, cu = clickup.datos, rs = cu?.resumen;
  const estados = Object.entries(rs?.por_estado || {}).sort((a, b) => b[1] - a[1]), tot = rs?.total || 1;
  const PAL = ['#2fa57c', '#7d8cff', '#f0a33a', '#35c4c4', '#e8577e', '#d4513f', '#8b8b92'];
  const listas = Object.values(cu?.listas || {}).filter((l) => l.total > 0).sort((a, b) => b.total - a.total);
  return `<div class="mj-dos mj-igual">
    <section class="panel-i mj-sec"><h2>Pulso de GitHub <small class="mono">Nell16/sistema-evaluaciones</small></h2>
      ${racha.length ? `<p class="mj-sub">Últimos ${racha.length} runs del CI <em class="mono">${racha.filter((r) => r.ok).length} verdes · ${racha.filter((r) => !r.ok).length} rojos</em></p>
      <div class="mj-racha" role="img" aria-label="Historial de los últimos runs del CI">${racha.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener" class="${r.ok ? 'ok' : 'mal'}" title="${r.ok ? 'Verde' : 'Rojo'} · ${Math.round(r.dur)} s"></a>`).join('')}</div>` : '<p class="mj-p">Sin datos del CI todavía.</p>'}
      <div class="mj-mini"><div><small>Éxito del CI</small><b class="mono">${fmt(ci?.tasa, '%')}</b></div><div><small>Duración media</small><b class="mono">${fmt(ci?.durMedia, 's')}</b></div><div><small>PR abiertos</small><b class="mono">${fmt(pr?.abiertos)}</b></div><div><small>PR 30 días</small><b class="mono">${fmt(pr?.fusionados30d)}</b></div></div></section>
    <section class="panel-i mj-sec"><h2>Pulso de ClickUp <small class="mono">${rs ? rs.total + ' tareas' : 'sin datos'}</small></h2>
      ${rs ? `<p class="mj-sub">Estado de las tareas</p><div class="mj-apilada" role="img" aria-label="Tareas por estado">${estados.map(([n, v], i) => `<i style="width:${(100 * v) / tot}%;background:${PAL[i % PAL.length]}" title="${esc(n)}: ${v}"></i>`).join('')}</div>
      <div class="mj-ley">${estados.map(([n, v], i) => `<span><i style="background:${PAL[i % PAL.length]}"></i>${esc(n)} <b class="mono">${v}</b></span>`).join('')}</div>
      <table class="mj-lista-t"><thead><tr><th>Lista</th><th>Total</th><th>Abiertas</th><th>Cierre</th></tr></thead><tbody>${listas.map((l) => `<tr class="${/bug/i.test(l.nombre) ? 'bug' : ''}"><td>${esc(l.nombre)}</td><td class="mono">${l.total}</td><td class="mono">${l.abiertas}</td><td class="mono">${l.tiempo_medio_cierre_h == null ? '–' : Math.round(l.tiempo_medio_cierre_h) + ' h'}</td></tr>`).join('')}</tbody></table>` : '<p class="mj-p">Sin datos de ClickUp todavía.</p>'}</section></div>`;
}

export function porCaracteristica(kpis) {
  return `<div class="mj-car">${CARACTERISTICAS.map((c) => {
    const g = kpis.filter((k) => k.car === c && k.estado !== 'sin');
    const v = g.length ? Math.round(g.reduce((s, k) => s + (k.cumple ?? 0), 0) / g.length) : null;
    return `<div class="mj-car-f"><span>${c}</span><i class="mj-car-b"><b style="width:${v ?? 0}%;background:${v === null ? '#8b8b92' : v >= 80 ? COL.ok : v >= 50 ? COL.alerta : COL.mal}"></b></i><em class="mono">${v === null ? '–' : v + '%'}</em></div>`;
  }).join('')}</div>`;
}
export const resumen = (kpis) => resumenKpis(kpis);

/** Enlaza metas, quitar KPI propio y medición manual dentro de un contenedor. */
export function enlazarKpis(el, kpis, toast) {
  el.querySelectorAll('[data-quitar]').forEach((b) => (b.onclick = () => mut((m) => { m.propios = m.propios.filter((p) => p.id !== b.dataset.quitar); }, true)));
  el.querySelectorAll('[data-meta]').forEach((i) => {
    i.addEventListener('change', () => mut((m) => {
      const id = i.dataset.meta, p = m.propios.find((x) => x.id === id), v = i.value === '' ? null : +i.value;
      if (p) p.meta = v; else if (v === null) delete m.metas[id]; else m.metas[id] = v;
    }));
    i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') i.blur(); });
  });
  el.querySelector('#d-medir')?.addEventListener('click', () => { mut((m) => { m.historial = registrarMedicion(m.historial, kpis); }); toast('Medición registrada'); });
}

/** Repinta al cambiar el estado o los datos en vivo, salvo mientras se escribe. */
export function vivir(el, pintar) {
  const escribiendo = () => { const a = document.activeElement; return el.contains(a) && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['checkbox', 'radio'].includes(a.type))); };
  let sucio = false;
  const baja = store.suscribir(() => { sucio = true; if (!escribiendo()) { sucio = false; pintar(); } });
  const vivo = () => { autoMedir(); if (!escribiendo()) pintar(); };
  const fuera = () => setTimeout(() => { if (sucio && !escribiendo()) { sucio = false; pintar(); } }, 0);
  addEventListener('vivo', vivo); el.addEventListener('focusout', fuera);
  return () => { baja(); removeEventListener('vivo', vivo); };
}
