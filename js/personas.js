// Índice de personas del proyecto: colaboradores de GitHub (en vivo) y miembros de ClickUp (solo vía puente local,
// nunca se publican en el repositorio).
import { leer } from './github.js';
import { personasPuente } from './puente.js';
import { PROCESO } from './modelo.js';

let cache = null;
export async function personas(forzar = false) {
  if (cache && !forzar) return cache;
  const [gh, cu] = await Promise.all([leer(`/contributors?per_page=50`), personasPuente()]);
  const lista = [];
  const visto = new Set();
  const agregar = (nombre, origen, avatar, extra) => { const k = nombre.toLowerCase(); if (!nombre || visto.has(k)) return; visto.add(k); lista.push({ nombre, origen, avatar, extra }); };
  for (const c of gh || []) agregar(c.login, 'GitHub', c.avatar_url, `${c.contributions} commits`);
  for (const m of cu) agregar(m.nombre, 'ClickUp', null, m.iniciales);
  cache = lista;
  return lista;
}
export const repoDe = () => PROCESO.repo;
