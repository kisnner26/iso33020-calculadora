import { tendencia } from '../js/mejora.js';

export const ESTADOS = { ok: 'En meta', alerta: 'Alerta', mal: 'Fuera de meta', sin: 'Sin datos o meta' };
const gravedad = ['mal', 'alerta', 'ok', 'sin'];
const compararNombre = new Intl.Collator('es', { sensitivity: 'base' }).compare;
const normalizar = (texto) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export function compararDebilidad(a, b) {
  return gravedad.indexOf(a.estado) - gravedad.indexOf(b.estado)
    || (a.cumple ?? 0) - (b.cumple ?? 0)
    || compararNombre(a.nombre, b.nombre);
}

export function seleccionarKpis(kpis, { buscar = '', car = '', fuente = '', estado = '', orden = 'debilidad' } = {}) {
  const consulta = normalizar(buscar);
  return kpis.filter((k) => (!consulta || normalizar(k.nombre).includes(consulta))
    && (!car || car === k.car) && (!fuente || fuente === k.fuente) && (!estado || estado === k.estado))
    .sort((a, b) => orden === 'caracteristica'
      ? compararNombre(a.car, b.car) || compararNombre(a.nombre, b.nombre)
      : compararDebilidad(a, b));
}

const DIA = 86_400_000;
const fechaUtc = (fecha) => Date.parse(fecha + 'T00:00:00Z');

export function puntosHistorial(historial, id, dias = 0, hoy = new Date().toISOString().slice(0, 10)) {
  const fin = fechaUtc(hoy);
  const inicio = dias ? fin - (dias - 1) * DIA : -Infinity;
  return historial
    .filter(({ f }) => fechaUtc(f) >= inicio && fechaUtc(f) <= fin)
    .map(({ f, v }) => ({ fecha: f, valor: Number.isFinite(v?.[id]) ? v[id] : null }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export function compararMediciones(puntos, mejor) {
  const valores = puntos.filter((p) => p.valor !== null);
  if (valores.length < 2) return null;
  const [anterior, ultima] = valores.slice(-2);
  const delta = Math.round((ultima.valor - anterior.valor) * 100) / 100;
  return { anterior, ultima, delta, sentido: tendencia([anterior.valor, ultima.valor], mejor) };
}

function csv(filas) {
  return '\uFEFF' + filas.map((fila) => fila.map((valor) => {
    const celda = typeof valor === 'string' && /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(valor) ? "'" + valor : String(valor ?? '');
    return '"' + celda.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n') + '\r\n';
}

export function csvKpis(kpis) {
  return csv([
    ['id', 'indicador', 'característica', 'fuente', 'valor', 'unidad', 'meta', 'sentido de la meta', 'estado'],
    ...kpis.map((k) => [k.id, k.nombre, k.car, k.fuente, k.valor, k.unidad, k.meta, k.mejor === 'menor' ? 'como máximo' : 'como mínimo', ESTADOS[k.estado]]),
  ]);
}

export function csvHistorial(historial, kpis) {
  const catalogo = new Map(kpis.map((k) => [k.id, k]));
  const filas = [];
  for (const { f, v } of [...historial].sort((a, b) => a.f.localeCompare(b.f))) {
    for (const [id, valor] of Object.entries(v ?? {})) {
      if (Number.isFinite(valor)) filas.push([f, id, catalogo.get(id)?.nombre, valor, catalogo.get(id)?.unidad]);
    }
  }
  return csv([['fecha utc', 'id', 'indicador', 'valor', 'unidad'], ...filas]);
}
