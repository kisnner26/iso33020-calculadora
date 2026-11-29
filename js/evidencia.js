// Cruza datos de GitHub y ClickUp con los atributos. (Se amplía en la fase 8.)
import { github } from './github.js';

/** Datos que consume el LCD (modos CI y SPRINT). */
export function datosLcd() {
  const d = github.datos;
  return { ci: d?.ci ? { tasa: d.ci.tasa, serie: d.ci.serie } : null };
}
