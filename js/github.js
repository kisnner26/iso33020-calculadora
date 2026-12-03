// Cliente de GitHub en vivo: API pública, sin token (opcional, solo lectura, en sessionStorage).
// Usa ETag con If-None-Match: un 304 no cuenta para el límite de 60 solicitudes por hora.
import { PROCESO } from './modelo.js';
import { armarDatos } from './github-calc.js';

const BASE = `https://api.github.com/repos/${PROCESO.repo}`;
const INTERVALO = 60_000;

const SIN_RED = new URLSearchParams(location.search).has('sin-red'); // pruebas automáticas: solo la copia local
const estado = { estado: 'cargando', ultima: null, restante: null, limite: null, reinicio: null, pausaHasta: 0, error: null };
let datos = null;
let ctl = new AbortController();
let temporizador = null;
let enCurso = null;
let detectarCopiaLocal = () => false;
let cargarCopia = (url) => fetch(url, { cache: 'no-cache' });
const oyentes = new Set();
const avisar = () => { oyentes.forEach((f) => f()); dispatchEvent(new CustomEvent('vivo', { detail: { fuente: 'github' } })); };

export const token = {
  get: () => sessionStorage.getItem('iso33020:gh-token') || '',
  set: (t) => (t ? sessionStorage.setItem('iso33020:gh-token', t.trim()) : sessionStorage.removeItem('iso33020:gh-token')),
};

function leerCache(url) { try { return JSON.parse(sessionStorage.getItem('iso33020:etag:' + url)); } catch { return null; } }
function guardarCache(url, v) { try { sessionStorage.setItem('iso33020:etag:' + url, JSON.stringify(v)); } catch { /* lleno */ } }

/** GET con ETag. Devuelve { cuerpo, desdeCache } o lanza. */
async function get(ruta) {
  const url = ruta.startsWith('http') ? ruta : BASE + ruta;
  const previo = leerCache(url);
  const cab = { Accept: 'application/vnd.github+json' };
  if (previo?.etag) cab['If-None-Match'] = previo.etag;
  if (token.get()) cab.Authorization = 'Bearer ' + token.get();
  const res = await fetch(url, { headers: cab, signal: ctl.signal });
  const rest = res.headers.get('x-ratelimit-remaining');
  if (rest !== null) { estado.restante = +rest; estado.limite = +res.headers.get('x-ratelimit-limit'); estado.reinicio = +res.headers.get('x-ratelimit-reset') * 1000; }
  if (res.status === 304 && previo) return { cuerpo: previo.cuerpo, desdeCache: true };
  if ((res.status === 403 || res.status === 429) && estado.restante === 0) {
    estado.pausaHasta = estado.reinicio || Date.now() + 15 * 60_000;
    const e = new Error('limite'); e.limite = true; throw e;
  }
  if (res.status === 404) return { cuerpo: null, desdeCache: false };
  if (!res.ok) throw new Error('GitHub respondió ' + res.status);
  const cuerpo = await res.json();
  guardarCache(url, { etag: res.headers.get('etag'), cuerpo });
  return { cuerpo, desdeCache: false };
}

async function reviewsDe(n) {
  const clave = 'iso33020:rev:' + n;
  const g = localStorage.getItem(clave);
  if (g !== null) return +g;
  const { cuerpo } = await get(`/pulls/${n}/reviews?per_page=30`);
  const c = (cuerpo || []).filter((r) => ['APPROVED', 'CHANGES_REQUESTED', 'COMMENTED'].includes(r.state)).length;
  localStorage.setItem(clave, String(c)); // PR fusionado: no cambia, se cachea fuerte
  return c;
}

/** Copia de respaldo generada por la Action (con el token del propio repositorio): se usa si la API pública no responde. */
async function cargarSnapshot({ inicial = false } = {}) {
  try {
    const r = await cargarCopia(new URL('../datos/github.json', import.meta.url));
    if (!r.ok) return false;
    const j = await r.json();
    if (!j?.datos || (inicial && estado.origen === 'api')) return false;
    datos = j.datos; estado.ultima = new Date(j.generado).getTime(); estado.origen = 'snapshot'; estado.local = detectarCopiaLocal(r);
    return true;
  } catch { return false; }
}

async function ciclo() {
  if (SIN_RED) { if (!datos) await cargarSnapshot(); estado.estado = datos ? 'cache' : 'error'; avisar(); return; }
  if (Date.now() < estado.pausaHasta) { if (!datos) await cargarSnapshot(); estado.estado = datos ? 'cache' : 'pausa'; avisar(); return; }
  estado.estado = datos ? estado.estado : 'cargando';
  try {
    const [runs, pulls, checks, arbol, bugs, contribs] = await Promise.all([
      get('/actions/workflows/ci.yml/runs?per_page=30'), get('/pulls?state=all&per_page=50'),
      get('/commits/main/check-runs'), get('/git/trees/main?recursive=1'), get('/issues?labels=bug&state=open&per_page=100'), get('/contributors?per_page=50'),
    ]);
    datos = await armarDatos({ runs: runs.cuerpo, pulls: pulls.cuerpo, checks: checks.cuerpo, arbol: arbol.cuerpo, bugs: bugs.cuerpo, contribs: contribs.cuerpo }, (n) => reviewsDe(n).catch((e) => { if (e.limite) throw e; return null; }));
    const todoCache = [runs, pulls, checks, arbol, bugs, contribs].every((x) => x.desdeCache);
    estado.estado = 'vivo'; estado.error = null; estado.ultima = Date.now(); estado.cacheado = todoCache; estado.origen = 'api'; estado.local = false;
  } catch (e) {
    if (e.name === 'AbortError') return;
    if (!datos) await cargarSnapshot();
    if (e.limite) estado.estado = datos ? 'cache' : 'pausa'; else { estado.estado = datos ? 'cache' : 'error'; estado.error = e.message; }
  }
  avisar();
}

/** Lectura puntual de una ruta de la API (con ETag), para otros módulos. */
export async function leer(ruta) { if (SIN_RED) return null; try { return (await get(ruta)).cuerpo; } catch { return null; } }

export const github = {
  estado, get datos() { return datos; },
  suscribir(f) { oyentes.add(f); return () => oyentes.delete(f); },
  refrescar() {
    if (enCurso) return enCurso;
    const p = ciclo().finally(() => { if (enCurso === p) enCurso = null; });
    return (enCurso = p);
  },
  /** Aborta solicitudes en vuelo (al cambiar de vista) y las relanza enseguida. */
  cancelar() { ctl.abort(); ctl = new AbortController(); enCurso = null; },
  iniciar({ leerCopia = cargarCopia, esCopiaLocal = detectarCopiaLocal } = {}) {
    cargarCopia = leerCopia;
    detectarCopiaLocal = esCopiaLocal;
    if (!SIN_RED) cargarSnapshot({ inicial: true }).then((ok) => { if (ok && !estado.origen?.startsWith('api')) { estado.estado = 'cache'; avisar(); } });
    this.refrescar();
    temporizador ||= setInterval(() => { if (document.visibilityState === 'visible') this.refrescar(); }, INTERVALO);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - (estado.ultima || 0) > INTERVALO) this.refrescar(); });
  },
};
