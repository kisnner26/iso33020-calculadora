// Gráficos SVG propios, sin librerías.
export function spark(valores, { w = 220, h = 46, color = 'currentColor', marcas = [] } = {}) {
  if (!valores?.length) return `<div class="sin-datos">sin datos</div>`;
  const max = Math.max(...valores), min = Math.min(...valores), rango = Math.max(1e-9, max - min);
  const X = (i) => 2 + (i * (w - 4)) / Math.max(1, valores.length - 1);
  const Y = (v) => h - 4 - ((v - min) / rango) * (h - 8);
  const pts = valores.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const pm = marcas.map((m, i) => (m ? `<circle cx="${X(i).toFixed(1)}" cy="${Y(valores[i]).toFixed(1)}" r="2.6" fill="#b2332f"/>` : '')).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${pm}</svg>`;
}

export const COLOR_ESTADO = (nombre) => {
  const n = nombre.toLowerCase();
  if (['closed', 'completed', 'complete', 'done'].includes(n)) return '#2fa57c';
  if (n === 'in review') return '#c58bd9';
  if (n === 'in progress') return '#7d8cff';
  if (n === 'blocked') return '#b2332f';
  return '#8a8983';
};

/** Barras apiladas horizontales, una por lista. listas: [{nombre, total, por_estado}] */
export function barrasApiladas(listas) {
  const max = Math.max(1, ...listas.map((l) => l.total));
  const fila = 26, ancho = 560, izq = 150;
  const filas = listas.map((l, i) => {
    let x = izq;
    const seg = Object.entries(l.por_estado).sort((a, b) => b[1] - a[1]).map(([est, n]) => {
      const wseg = (n / max) * (ancho - izq - 40); const r = `<rect x="${x.toFixed(1)}" y="${i * fila + 5}" width="${Math.max(wseg, 1).toFixed(1)}" height="16" fill="${COLOR_ESTADO(est)}"><title>${est}: ${n}</title></rect>`; x += wseg; return r;
    }).join('');
    return `<text x="0" y="${i * fila + 17}" class="t-lista">${l.nombre}</text>${seg}<text x="${x + 6}" y="${i * fila + 17}" class="t-num">${l.total}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${ancho} ${listas.length * fila + 4}" width="100%" role="img" aria-label="Tareas por estado en cada lista de ClickUp">${filas}</svg>`;
}

export function leyendaEstados(listas) {
  const set = new Set(listas.flatMap((l) => Object.keys(l.por_estado)));
  return [...set].map((e) => `<span class="ley"><i style="background:${COLOR_ESTADO(e)}"></i>${e}</span>`).join('');
}

export function burnupSVG(serie, total) {
  if (!serie?.length) return `<div class="sin-datos">sin datos</div>`;
  const w = 560, h = 120, max = Math.max(total, ...serie.map((s) => s.alcance), 1);
  const X = (i) => 28 + (i * (w - 64)) / Math.max(1, serie.length - 1);
  const Y = (v) => h - 18 - (v / max) * (h - 30);
  const l = (k) => serie.map((s, i) => `${X(i).toFixed(1)},${Y(s[k]).toFixed(1)}`).join(' ');
  const rot = serie.map((s, i) => (i % Math.ceil(serie.length / 6) === 0 ? `<text x="${X(i)}" y="${h - 3}" text-anchor="middle" class="t-eje">${s.d.slice(5)}</text>` : '')).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Burnup del Sprint 03: tareas cerradas contra alcance"><line x1="28" x2="${w - 12}" y1="${h - 18}" y2="${h - 18}" stroke="currentColor" stroke-opacity=".25"/><polyline points="${l('alcance')}" fill="none" stroke="#9a9993" stroke-width="1.5" stroke-dasharray="4 3"/><polyline points="${l('n')}" fill="none" stroke="#2fa57c" stroke-width="2"/><text x="2" y="${Y(max) + 4}" class="t-eje">${max}</text>${rot}</svg>`;
}

/** Radar genérico. items: [{ etq, v }] con v de 0 a 100 o null. */
export function radarGenerico(items, { tam = 240, tinta = '#25307a' } = {}) {
  const c = tam / 2, r = tam / 2 - 58, n = items.length;
  const pt = (i, k) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [c + Math.cos(a) * r * k, c + Math.sin(a) * r * k]; };
  const poli = (k) => items.map((_, i) => pt(i, k).join(',')).join(' ');
  const datos = items.map((it, i) => pt(i, Math.max(0.04, (it.v ?? 0) / 100)).join(',')).join(' ');
  const puntos = items.map((it, i) => { const [x, y] = pt(i, Math.max(0.04, (it.v ?? 0) / 100)); return `<circle cx="${x}" cy="${y}" r="3.5" fill="${tinta}"/>`; }).join('');
  const etq = items.map((it, i) => { const [x, y] = pt(i, 1.17); return `<text x="${x}" y="${y - 6}" text-anchor="middle" style="font:600 11px var(--fuente-ui);fill:#232427">${it.etq}</text><text x="${x}" y="${y + 9}" text-anchor="middle" style="font:700 12px var(--fuente-mono);fill:currentColor">${it.v === null ? '–' : Math.round(it.v)}</text>`; }).join('');
  const ejes = items.map((_, i) => { const [x, y] = pt(i, 1); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}"/>`; }).join('');
  return `<svg viewBox="0 0 ${tam} ${tam}" width="100%" role="img" aria-label="Cobertura por área" style="color:${tinta};max-height:${tam + 20}px"><g fill="none" stroke="rgba(37,48,122,.22)">${[.25, .5, .75, 1].map((k) => `<polygon points="${poli(k)}"/>`).join('')}${ejes}</g><polygon points="${datos}" fill="${tinta}" fill-opacity=".16" stroke="${tinta}" stroke-width="2" stroke-linejoin="round" class="radar-datos"/>${puntos}${etq}</svg>`;
}

/** Anillo de porcentaje. */
export function anillo(pct, { tam = 120, color = '#2fa57c', etq = '' } = {}) {
  const r = tam / 2 - 10, c = 2 * Math.PI * r, v = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  return `<svg viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}" role="img" aria-label="${etq} ${pct === null ? 'sin datos' : Math.round(v) + ' %'}"><circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="rgba(0,0,0,.1)" stroke-width="10"/>
    <circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(c * v) / 100} ${c}" transform="rotate(-90 ${tam / 2} ${tam / 2})" class="anillo-arco"/>
    <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" style="font:700 ${tam / 4.4}px var(--fuente-mono);fill:currentColor">${pct === null ? '–' : Math.round(v)}</text></svg>`;
}

/** Barras agrupadas por nivel: documentos frente a práctica. filas: [{ etq, doc, prac }] */
export function barrasDocPrac(filas) {
  const alto = 26, w = 420, izq = 74;
  const fila = (f, i) => {
    const y = i * (alto * 2 + 14);
    const b = (v, yy, col) => `<rect x="${izq}" y="${yy}" width="${w - izq - 38}" height="${alto - 6}" rx="4" fill="rgba(0,0,0,.07)"/><rect x="${izq}" y="${yy}" width="${((v ?? 0) / 100) * (w - izq - 38)}" height="${alto - 6}" rx="4" fill="${col}" class="barra-g"/><text x="${w - 30}" y="${yy + 14}" class="t-num">${v === null ? '–' : Math.round(v)}</text>`;
    return `<text x="0" y="${y + alto - 2}" class="t-lista" style="font-weight:600">${f.etq}</text>${b(f.doc, y, '#7d8cff')}${b(f.prac, y + alto, '#2fa57c')}`;
  };
  return `<svg viewBox="0 0 ${w} ${filas.length * (alto * 2 + 14)}" width="100%" role="img" aria-label="Documentos frente a práctica por nivel">${filas.map(fila).join('')}</svg>`;
}

/** Evolución en el tiempo de los niveles ISO (0-5) y CMMI (1-5). hitos: [{ t, iso, cmmi }] */
export function lineaEvolucion(hitos) {
  if (!hitos?.length) return '<div class="sin-datos">Aún no hay historial: calcula el nivel o usa el piloto automático.</div>';
  const w = 520, h = 190, izq = 28, der = 14, arr = 14, abj = 28;
  const X = (i) => izq + (hitos.length === 1 ? (w - izq - der) / 2 : (i * (w - izq - der)) / (hitos.length - 1));
  const Y = (v) => h - abj - (v / 5) * (h - abj - arr);
  const serie = (k, col) => { const pts = hitos.map((x, i) => `${X(i).toFixed(1)},${Y(x[k]).toFixed(1)}`).join(' '); return `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" class="ev-linea"/>${hitos.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x[k])}" r="4" fill="${col}"><title>${k === 'iso' ? 'ISO' : 'CMMI'} ${x[k]}</title></circle>`).join('')}`; };
  const rejilla = [0, 1, 2, 3, 4, 5].map((v) => `<line x1="${izq}" x2="${w - der}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(0,0,0,.1)"/><text x="6" y="${Y(v) + 4}" class="t-eje">${v}</text>`).join('');
  const fechas = hitos.map((x, i) => (i === 0 || i === hitos.length - 1 || hitos.length < 6 ? `<text x="${X(i)}" y="${h - 8}" text-anchor="middle" class="t-eje">${new Date(x.t).toLocaleDateString('es', { day: '2-digit', month: '2-digit' })}</text>` : '')).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Evolución del nivel ISO y CMMI">${rejilla}${serie('iso', '#25307a')}${serie('cmmi', '#e8577e')}${fechas}</svg><p class="leyenda-doc"><span style="color:#25307a">■</span> ISO 33020 <span style="color:#e8577e">■</span> CMMI declarado</p>`;
}
