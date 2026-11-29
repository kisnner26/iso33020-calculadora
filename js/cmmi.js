// Guía de autoevaluación CMMI para el proceso de verificación, con preguntas observables y evidencia verificable.
// Funciones puras: reciben los porcentajes ya medidos (de GitHub o ClickUp) y devuelven el análisis.
import { ratingDePorcentaje } from './calculo.js';

export const AREAS = [
  { id: 'req', nombre: 'Requisitos' }, { id: 'dis', nombre: 'Diseño y UML' },
  { id: 'pru', nombre: 'Pruebas' }, { id: 'ges', nombre: 'Gestión' },
];
export const NIVELES_CMMI = [
  { nivel: 2, nombre: 'Gestionado' }, { nivel: 3, nombre: 'Definido' },
  { nivel: 4, nombre: 'Cuantitativo' }, { nivel: 5, nombre: 'Optimizado' },
];
// tipo: doc = existe un documento o herramienta; practica = se ve en la práctica; manual = lo confirma la persona.
// fuente: de dónde sale la evidencia. clave: métrica que resuelve evidencia.js.
const q = (id, nivel, area, tipo, texto, fuente, clave, mejora) => ({ id, nivel, area, tipo, texto, fuente, clave, mejora });
export const GUIA = [
  q('q1', 2, 'req', 'doc', 'Requisitos versionados', 'github', 'repo.area.req', 'Versionar los requisitos en docs/requisitos.'),
  q('q2', 2, 'req', 'practica', 'Requisitos en el tablero', 'clickup', 'clickup.area.req', 'Crear tareas de requisitos con criterio de aceptación.'),
  q('q3', 2, 'ges', 'practica', 'Tareas con fecha y responsable', 'clickup', 'clickup.fecha', 'Exigir fecha y responsable al crear la tarea.'),
  q('q4', 2, 'ges', 'practica', 'Avance del sprint', 'clickup', 'clickup.cierre', 'Revisar el burnup en la reunión diaria.'),
  q('q5', 2, 'ges', 'practica', 'Cambios con revisión', 'github', 'pr.revision', 'Exigir al menos una revisión por PR.'),
  q('q6', 2, 'pru', 'practica', 'CI verde por cambio', 'github', 'ci.tasa', 'No fusionar con el CI en rojo y arreglar runs pendientes.'),
  q('q7', 3, 'ges', 'doc', 'Flujo estándar documentado', 'github', 'repo.flujo', 'Unificar FLUJO.md y CONTRIBUTING.md.'),
  q('q8', 3, 'ges', 'doc', 'Plantilla de PR', 'github', 'repo.plantillaPr', 'Agregar checklist de pruebas a la plantilla.'),
  q('q9', 3, 'pru', 'doc', 'Casos de prueba escritos', 'github', 'repo.pruebas', 'Escribir casos en docs/pruebas.'),
  q('q10', 3, 'dis', 'doc', 'Diseño y UML versionados', 'github', 'repo.area.dis', 'Versionar los diagramas UML junto al código.'),
  q('q11', 3, 'dis', 'practica', 'Diseño en el tablero', 'clickup', 'clickup.area.dis', 'Planificar el diseño como tareas del sprint.'),
  q('q12', 3, 'pru', 'practica', 'PR con testing-ok', 'github', 'pr.testingok', 'Exigir el check testing-ok antes de fusionar.'),
  q('q13', 4, 'ges', 'practica', 'Tiempo de cierre medido', 'clickup', 'clickup.tiempo', 'Publicar el tiempo de cierre por sprint.'),
  q('q14', 4, 'pru', 'manual', 'Métricas usadas para decidir', 'manual', null, 'Citar la tasa del CI en la retrospectiva.'),
  q('q15', 4, 'pru', 'manual', 'Metas con acción ante desvíos', 'manual', null, 'Fijar un umbral y definir qué hacer si se incumple.'),
  q('q16', 5, 'ges', 'manual', 'Mejoras propuestas y medidas', 'manual', null, 'Registrar una mejora por sprint con objetivo medible.'),
  q('q17', 5, 'ges', 'manual', 'Lecciones aprendidas', 'manual', null, 'Documentar lecciones al cerrar cada sprint.'),
];

const prom = (xs) => { const v = xs.filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const letra = (p) => (p === null ? null : ratingDePorcentaje(Math.max(0, Math.min(100, p))));

/**
 * valores: { clave: pct|null } medidos en vivo. manual: { id: true|false }.
 * alcance: { area: bool } (áreas incluidas en la delimitación; por defecto todas).
 */
export function analizar(valores = {}, manual = {}, alcance = {}) {
  const dentro = (a) => alcance[a] !== false;
  const preguntas = GUIA.filter((x) => dentro(x.area)).map((x) => {
    const pct = x.tipo === 'manual' ? (manual[x.id] === undefined ? null : manual[x.id] ? 100 : 0) : (valores[x.clave] ?? null);
    return { ...x, pct, letra: letra(pct) };
  });
  const porNivel = {};
  for (const n of NIVELES_CMMI) {
    const g = preguntas.filter((x) => x.nivel === n.nivel);
    const cob = prom(g.map((x) => x.pct));
    porNivel[n.nivel] = { cob, letra: letra(cob), doc: prom(g.filter((x) => x.tipo === 'doc').map((x) => x.pct)), prac: prom(g.filter((x) => x.tipo !== 'doc').map((x) => x.pct)), total: g.length, medidas: g.filter((x) => x.pct !== null).length };
  }
  const porArea = Object.fromEntries(AREAS.filter((a) => dentro(a.id)).map((a) => [a.id, prom(preguntas.filter((x) => x.area === a.id).map((x) => x.pct))]));
  // Nivel sugerido: el más alto cuyos niveles 2..k tienen cobertura de L o F (más de 50 %). Sin datos, 1.
  let sugerido = 1;
  for (const n of NIVELES_CMMI) { const c = porNivel[n.nivel].cob; if (c !== null && c > 50) sugerido = n.nivel; else break; }
  const doc = prom(preguntas.filter((x) => x.tipo === 'doc').map((x) => x.pct));
  const prac = prom(preguntas.filter((x) => x.tipo !== 'doc').map((x) => x.pct));
  const medidas = preguntas.filter((x) => x.pct !== null);
  return {
    preguntas, porNivel, porArea, sugerido, doc, prac, global: prom(preguntas.map((x) => x.pct)),
    // Regla de la actividad: no asignar un nivel solo por tener documentos o herramientas.
    soloDocumentos: doc !== null && prac !== null && doc - prac > 30,
    fortalezas: [...medidas].filter((x) => x.pct >= 70).sort((a, b) => b.pct - a.pct).slice(0, 4),
    brechas: [...preguntas].filter((x) => x.pct === null || x.pct < 50).sort((a, b) => (a.pct ?? -1) - (b.pct ?? -1) || a.nivel - b.nivel).slice(0, 6),
  };
}

/** Nivel declarado por la persona: el más alto k con todos los niveles 2..k marcados como alcanzados. */
export function nivelDeclarado(juicios = {}) {
  let n = 1;
  for (const x of NIVELES_CMMI) { if (juicios[x.nivel]?.est === 'alcanzado') n = x.nivel; else break; }
  return n;
}
export const MIN_JUST = 40;
export const juiciosSinTexto = (juicios = {}) => NIVELES_CMMI.filter((x) => juicios[x.nivel]?.est && (juicios[x.nivel].just || '').trim().length < MIN_JUST).map((x) => x.nivel);
