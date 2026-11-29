// Acciones de mejora prellenadas por atributo (editables en la pantalla Brechas).
import { ATRIBUTOS } from './modelo.js';

export const ACCIONES_BASE = {
  '1.1': ['Estabilizar el CI: revisar los runs en rojo o pendientes de aprobación y no fusionar ningún PR con ci-ok en rojo.', 'testing', 'M', 'alto'],
  '2.1': ['Exigir fecha límite y responsable en toda tarea de pruebas del sprint y repasar las vencidas en la reunión semanal.', 'integración', 'S', 'alto'],
  '2.2': ['Hacer obligatorios la revisión y el check testing-ok en la regla de rama de main y archivar la evidencia de cada PR en docs/evidencias.', 'documentación', 'M', 'alto'],
  '3.1': ['Unificar FLUJO.md y CONTRIBUTING.md en un solo flujo de verificación y agregar docs/agregar-un-test.md.', 'documentación', 'S', 'medio'],
  '3.2': ['Agregar un checklist de testing-ok obligatorio en la plantilla de PR y medir cuántos de los últimos 20 PR lo cumplen.', 'integración', 'S', 'alto'],
  '4.1': ['Convertir la tasa de fallo del CI en una meta del sprint y revisarla en cada retrospectiva.', 'testing', 'M', 'medio'],
  '4.2': ['Fijar un umbral (por ejemplo 85 % de runs verdes) y definir qué se hace cuando no se cumple.', 'testing', 'M', 'medio'],
  '5.1': ['Proponer una mejora del proceso de pruebas por sprint, con objetivo medible, y registrarla como tarea.', 'desarrollo', 'L', 'bajo'],
  '5.2': ['Desplegar una mejora aprobada y comparar la tasa del CI antes y después de aplicarla.', 'desarrollo', 'L', 'bajo'],
};
export function accionDe(id, guardada) {
  const b = ACCIONES_BASE[id];
  return { accion: b[0], rol: b[1], esfuerzo: b[2], impacto: b[3], ...(guardada || {}) };
}

export function textoTarea(id, a, actual) {
  const at = ATRIBUTOS.find((x) => x.id === id);
  return `Mejorar PA ${id} ${at.nombre} (${actual || 'sin calificar'} a F)\n\nAcción: ${a.accion}\nResponsable sugerido: ${a.rol}\nEsfuerzo: ${a.esfuerzo} · Impacto: ${a.impacto}\nProceso: Verificación (pruebas), autoevaluación ISO/IEC 33020`;
}

