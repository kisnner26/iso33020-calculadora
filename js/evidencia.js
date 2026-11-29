// Cruza datos de GitHub y ClickUp con los atributos. (Se amplía en la fase 8.)
import { github } from './github.js';
import { clickup } from './clickup.js';

/** Datos que consume el LCD (modos CI y SPRINT). */
export function datosLcd() {
  const d = github.datos;
  const sp = clickup.datos?.sprint03;
  return {
    ci: d?.ci ? { tasa: d.ci.tasa, serie: d.ci.serie } : null,
    sprint: sp ? { cerradas: sp.cerradas, total: sp.total, serie: sp.serie } : null,
  };
}
