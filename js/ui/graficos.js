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
