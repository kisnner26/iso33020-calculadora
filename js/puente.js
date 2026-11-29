// Cliente del puente del asistente. Cada persona ejecuta el suyo con su propia cuenta; sin puente la app funciona igual.
const K_URL = 'iso33020:puente', K_TOK = 'iso33020:puente-token';
const BASE_DEFECTO = 'http://127.0.0.1:8787';
export const urlPuente = () => localStorage.getItem(K_URL) || BASE_DEFECTO;
export const token = () => localStorage.getItem(K_TOK) || '';
export const proveedor = () => localStorage.getItem('iso33020:proveedor') || 'claude';
export const fijarProveedor = (p) => localStorage.setItem('iso33020:proveedor', p);
export const olvidarToken = () => localStorage.removeItem(K_TOK);
/** Si la app se sirve desde el propio puente, la dirección es el mismo origen. */
export const servidaPorPuente = () => location.origin === BASE_DEFECTO || location.pathname.startsWith('/app/');
export const baseApi = () => (servidaPorPuente() ? location.origin : urlPuente());

/** Guarda el token que vuelve en la dirección (#/asistente?puente=...) y limpia la barra. */
export function recogerToken() {
  const m = location.hash.match(/[?&]puente=([a-f0-9]{32,})/);
  if (!m) return false;
  localStorage.setItem(K_TOK, m[1]);
  history.replaceState(null, '', location.pathname + location.search + location.hash.replace(/[?&]puente=[a-f0-9]+/, ''));
  return true;
}
export const urlEmparejar = () => `${baseApi()}/emparejar?origen=${encodeURIComponent(location.origin)}&volver=${encodeURIComponent(location.origin + location.pathname + '#/asistente')}`;

async function pedir(ruta, opciones = {}, ms = 4000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(baseApi() + ruta, { ...opciones, headers: { ...(opciones.headers || {}), 'X-Puente-Token': token() }, signal: ctl.signal });
    const cuerpo = await res.json().catch(() => ({}));
    if (res.status === 401) olvidarToken();
    if (!res.ok) throw new Error(cuerpo.error || 'HTTP ' + res.status);
    return cuerpo;
  } finally { clearTimeout(t); }
}
/** null si no hay puente; si lo hay: { emparejado, ... } */
export const estadoPuente = () => pedir('/estado').catch(() => null);
export const personasPuente = () => (token() ? pedir('/personas').then((d) => d.personas || []).catch(() => []) : Promise.resolve([]));
export const preguntar = (cuerpo) => pedir('/preguntar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cuerpo, proveedor: proveedor() }) }, 180_000);
/** Solo cuando la app la sirve el propio puente: se empareja sin ventana extra. */
export async function emparejarLocal() {
  const r = await fetch(baseApi() + '/emparejar-local', { method: 'POST' });
  if (!r.ok) throw new Error('No se pudo emparejar');
  localStorage.setItem(K_TOK, (await r.json()).token);
}

/** Fuente "viva" para la barra de estado. */
const oyentes = new Set();
export const asistente = {
  estado: { estado: 'cargando', ultima: null, detalle: '' },
  suscribir(f) { oyentes.add(f); return () => oyentes.delete(f); },
  async refrescar() {
    const s = await estadoPuente();
    this.estado.ultima = Date.now();
    if (!s) { this.estado.estado = 'error'; this.estado.detalle = 'sin puente'; }
    else if (!s.emparejado) { this.estado.estado = 'cache'; this.estado.detalle = 'sin emparejar'; }
    else { this.estado.estado = 'vivo'; this.estado.detalle = 'conectado'; }
    this.estado.datos = s;
    oyentes.forEach((f) => f());
    // Servida por el propio puente: se empareja sola, sin pasos para la persona
    if (s && !s.emparejado && servidaPorPuente() && !this._emp) { this._emp = true; try { await emparejarLocal(); this._emp = false; return this.refrescar(); } catch { this._emp = false; } }
  },
  iniciar() { this.refrescar(); setInterval(() => { if (document.visibilityState === 'visible') this.refrescar(); }, 10_000); },
};

/** Agente: turnos con acciones propuestas, aprobación y registro. */
export const agente = (cuerpo) => pedir('/agente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cuerpo, proveedor: proveedor() }) }, 180_000);
export const resolverAccion = (id, aprobar) => pedir('/accion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(aprobar ? { id, aprobar: true } : { id, rechazar: true }) }, 120_000);
export const registroAgente = () => pedir('/agente/registro').then((d) => d.registro || []).catch(() => []);

export const reiniciarPuente = () => pedir('/reiniciar', { method: 'POST' }, 4000);
