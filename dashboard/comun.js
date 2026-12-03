// Piezas compartidas del dashboard. Usa los mismos módulos y estilos que la calculadora.
import { store } from '../js/store.js';
import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';
import { nivelAlcanzado } from '../js/calculo.js';
import { medirKpis, fmt, ctxClickUp, registrarMedicion, rachaCi, CARACTERISTICAS } from '../js/mejora.js';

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
export const mejora = () => asegurar({ mejora: structuredClone(store.get().mejora) });
export const mut = (fn, historia = false) => store.mutar((s) => fn(asegurar(s)), { historia });

export function kpisActuales() {
  const e = store.get(), m = mejora();
  return medirKpis({ g: github.datos, c: ctxClickUp(clickup.datos), e: { nivel: Object.keys(e.ratings ?? {}).length ? nivelAlcanzado(e.ratings).nivel : null } }, m.metas, m.propios);
}

/** Conserva los valores guardados del día si una actualización trae datos parciales. */
export function registrarActual(kpis) {
  const historial = mejora().historial;
  const fecha = new Date().toISOString().slice(0, 10);
  const medidos = kpis.filter((k) => Number.isFinite(k.valor));
  if (!medidos.length) return false;
  const previo = historial.find((punto) => punto.f === fecha)?.v;
  const valores = new Map(Object.entries(previo ?? {})
    .filter(([, valor]) => Number.isFinite(valor))
    .map(([id, valor]) => [id, { id, valor }]));
  for (const k of medidos) valores.set(k.id, k);
  const nuevo = registrarMedicion(historial, [...valores.values()], fecha);
  if (JSON.stringify(nuevo) !== JSON.stringify(historial)) mut((m) => { m.historial = nuevo; });
  return true;
}

/** Solo toma automáticamente muestras de fuentes actualizadas en el día UTC. */
export function autoMedir() {
  const hoy = new Date().toISOString().slice(0, 10);
  const fresca = (fuente) => Number.isFinite(fuente.estado.ultima) && new Date(fuente.estado.ultima).toISOString().slice(0, 10) === hoy;
  const habilitadas = [fresca(github) && 'GitHub', fresca(clickup) && 'ClickUp'];
  registrarActual(kpisActuales().filter((k) => habilitadas.includes(k.fuente)));
}

export const chipKpi = (k) => `<span class="pr-chip dash-chip" style="--c:${COL[k.estado]}" title="${esc(k.formula)}"><i></i>${esc(k.nombre)} <b class="mono">${esc(fmt(k.valor, k.unidad))}</b></span>`;

export function pulso() {
  const ci = github.datos?.ci, racha = rachaCi(ci), pr = github.datos?.pr, cu = clickup.datos, rs = cu?.resumen;
  const estados = Object.entries(rs?.por_estado || {}).sort((a, b) => b[1] - a[1]), tot = rs?.total || 1;
  const PAL = ['#2fa57c', '#7d8cff', '#f0a33a', '#35c4c4', '#e8577e', '#d4513f', '#8b8b92'];
  const listas = Object.values(cu?.listas || {}).filter((l) => l.total > 0).sort((a, b) => b.total - a.total);
  return `<div class="mj-dos mj-igual">
    <section class="panel-i mj-sec"><h2>Pulso de GitHub <small class="mono">Nell16/sistema-evaluaciones</small></h2>
      ${racha.length ? `<p class="mj-sub">Últimos ${racha.length} runs del CI <em class="mono">${racha.filter((r) => r.ok).length} verdes · ${racha.filter((r) => !r.ok).length} rojos</em></p>
      <div class="mj-racha" role="group" aria-label="Historial de los últimos runs del CI">${racha.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener" class="${r.ok ? 'ok' : 'mal'}" aria-label="Ejecución ${r.ok ? 'exitosa' : 'fallida'} · ${Math.round(r.dur)} s" title="${r.ok ? 'Exitosa' : 'Fallida'} · ${Math.round(r.dur)} s"></a>`).join('')}</div>` : '<p class="mj-p">Sin datos del CI todavía.</p>'}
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
/** Repinta al cambiar el estado o los datos en vivo, salvo mientras se escribe. */
export function vivir(el, pintar) {
  const tieneFoco = () => el.contains(document.activeElement);
  let cuadro = 0;
  const programar = () => {
    if (cuadro) return;
    cuadro = requestAnimationFrame(() => {
      cuadro = 0;
      if (!tieneFoco()) pintar();
    });
  };
  const baja = store.suscribir(programar);
  addEventListener('vivo', programar);
  el.addEventListener('focusout', programar);
  return () => {
    baja();
    cancelAnimationFrame(cuadro);
    removeEventListener('vivo', programar);
    el.removeEventListener('focusout', programar);
  };
}
