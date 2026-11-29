import { ATRIBUTOS } from '../modelo.js';
const VALOR = { N: 0.08, P: 0.35, L: 0.68, F: 1 };

/** Radar SVG de los 9 atributos. opciones: { tam, punteado, tinta, fondo } */
export function radarSVG(ratings = {}, { tam = 220, punteado = true, tinta = '#25307a', rejilla = 'rgba(37,48,122,.25)', texto = '#25307a' } = {}) {
  const c = tam / 2, r = tam / 2 - 36, n = ATRIBUTOS.length;
  const punto = (i, k) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [c + Math.cos(a) * r * k, c + Math.sin(a) * r * k]; };
  const poli = (k) => ATRIBUTOS.map((_, i) => punto(i, k).join(',')).join(' ');
  const datos = ATRIBUTOS.map((a, i) => punto(i, VALOR[ratings[a.id]] ?? 0).join(',')).join(' ');
  const ejes = ATRIBUTOS.map((_, i) => { const [x, y] = punto(i, 1); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}"/>`; }).join('');
  const etqs = ATRIBUTOS.map((a, i) => { const [x, y] = punto(i, 1.2); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${a.id}</text>`; }).join('');
  return `<svg class="radar" viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}" role="img" aria-label="Radar de atributos de proceso">
    <g fill="none" stroke="${rejilla}" stroke-width="1">${[0.25, 0.5, 0.75, 1].map((k) => `<polygon points="${poli(k)}"/>`).join('')}${ejes}</g>
    <polygon class="radar-datos" points="${datos}" fill="${tinta}" fill-opacity=".14" stroke="${tinta}" stroke-width="1.8" ${punteado ? 'stroke-dasharray="5 4" pathLength="100"' : ''} stroke-linejoin="round"/>
    <g fill="${texto}" font-family="JetBrains Mono, monospace" font-size="10">${etqs}</g>
  </svg>`;
}
