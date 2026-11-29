// Funciones puras de cálculo. Sin DOM ni almacenamiento.
import { NIVELES, ATRIBUTOS } from './modelo.js';

/** Porcentaje de logro (0 a 100) a letra. Límites: 15 -> N, 50 -> P, 85 -> L. */
export function ratingDePorcentaje(p) {
  if (!Number.isFinite(p) || p < 0 || p > 100) throw new RangeError('porcentaje fuera de 0 a 100');
  if (p <= 15) return 'N';
  if (p <= 50) return 'P';
  if (p <= 85) return 'L';
  return 'F';
}

const cumple = (r) => r === 'L' || r === 'F';

/**
 * Nivel k si los atributos de k son L o F y todos los de niveles menores son F.
 * Devuelve { nivel, bloqueadoPor, razon } donde bloqueadoPor es el primer atributo que impide subir.
 */
export function nivelAlcanzado(ratings = {}) {
  let nivel = 0;
  for (const n of NIVELES.slice(1)) {
    const previos = NIVELES.filter((x) => x.nivel < n.nivel).flatMap((x) => x.atributos);
    const ok = n.atributos.every((a) => cumple(ratings[a])) && previos.every((a) => ratings[a] === 'F');
    if (!ok) break;
    nivel = n.nivel;
  }
  if (nivel === 5) return { nivel, bloqueadoPor: null, razon: null };
  const sig = NIVELES[nivel + 1];
  const previos = NIVELES.filter((x) => x.nivel < sig.nivel).flatMap((x) => x.atributos);
  const noF = previos.find((a) => ratings[a] !== 'F');
  if (noF) return { nivel, bloqueadoPor: noF, razon: `PA ${noF} debe ser F para subir al nivel ${sig.nivel}` };
  const noL = sig.atributos.find((a) => !cumple(ratings[a]));
  return { nivel, bloqueadoPor: noL, razon: `PA ${noL} debe ser L o F para alcanzar el nivel ${sig.nivel}` };
}

export const ORDEN = { N: 0, P: 1, L: 2, F: 3 };

/** Brechas: atributos por debajo de F, con la letra actual y el objetivo. */
export function brechas(ratings = {}) {
  return ATRIBUTOS.filter((a) => ratings[a.id] !== 'F').map((a) => ({
    id: a.id, actual: ratings[a.id] || null, objetivo: 'F', nombre: a.nombre, nivel: a.nivel, rol: a.rol,
  }));
}

/** Atributos calificados con letra pero sin justificación suficiente (mínimo 40 caracteres). */
export const MIN_JUSTIFICACION = 40;
export function sinJustificacion(ratings = {}, justificaciones = {}) {
  return Object.keys(ratings).filter((id) => ratings[id] && (justificaciones[id] || '').trim().length < MIN_JUSTIFICACION);
}

export const contarCalificados = (ratings = {}) => ATRIBUTOS.filter((a) => ratings[a.id]).length;

/** Mediana de una lista de números; null si está vacía. */
export function mediana(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
