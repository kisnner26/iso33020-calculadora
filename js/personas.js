// Índice de personas del proyecto. Siempre hay lista: caché del navegador, respaldo de GitHub generado por la Action,
// y, si hay credenciales, ClickUp (token propio o puente local). Los nombres de ClickUp nunca se publican en el repositorio.
import { github, leer } from './github.js';
import { personasPuente } from './puente.js';
import { miembrosClickUp, tokenCu } from './clickup-api.js';

const CACHE = 'iso33020:personas';
const leerCache = () => { try { return JSON.parse(localStorage.getItem(CACHE)) || []; } catch { return []; } };
const info = { error: null, fuentes: [] };
export const estadoPersonas = () => info;

function unir(...listas) {
  const visto = new Map();
  for (const l of listas) for (const p of l) { const k = p.nombre.toLowerCase(); if (!visto.has(k)) visto.set(k, p); }
  return [...visto.values()];
}

/** Lista inmediata desde la caché y lo que ya haya cargado GitHub. */
export function personasRapido() {
  const gh = (github.datos?.contribuyentes || []).map((c) => ({ nombre: c.login, origen: 'GitHub', avatar: c.avatar, extra: `${c.n} commits` }));
  return unir(gh, leerCache());
}

export async function personas() {
  const fuentes = [];
  let gh = (github.datos?.contribuyentes || []).map((c) => ({ nombre: c.login, origen: 'GitHub', avatar: c.avatar, extra: `${c.n} commits` }));
  if (!gh.length) {
    const api = await leer('/contributors?per_page=50');
    if (Array.isArray(api)) gh = api.filter((c) => c.type !== 'Bot').map((c) => ({ nombre: c.login, origen: 'GitHub', avatar: c.avatar_url, extra: `${c.contributions} commits` }));
  }
  if (gh.length) fuentes.push('GitHub');
  let cu = [];
  if (tokenCu.get()) { const r = await miembrosClickUp(); cu = r.personas.map((m) => ({ nombre: m.nombre, origen: 'ClickUp', avatar: null, extra: m.iniciales })); info.error = r.error; if (cu.length) fuentes.push('ClickUp'); }
  else { const p = await personasPuente(); cu = p.map((m) => ({ nombre: m.nombre, origen: 'ClickUp', avatar: null, extra: m.iniciales })); info.error = cu.length ? null : 'sin token'; if (cu.length) fuentes.push('ClickUp'); }
  const lista = unir(gh, cu, leerCache());
  if (lista.length) { try { localStorage.setItem(CACHE, JSON.stringify(lista.map(({ nombre, origen, extra }) => ({ nombre, origen, extra })))); } catch { /* lleno */ } }
  info.fuentes = fuentes;
  return lista;
}
