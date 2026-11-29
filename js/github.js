// Cliente de GitHub en vivo: API pública, sin token (opcional, solo lectura, en sessionStorage).
// Usa ETag con If-None-Match: un 304 no cuenta para el límite de 60 solicitudes por hora.
import { PROCESO } from './modelo.js';
import { mediana } from './calculo.js';

const BASE = `https://api.github.com/repos/${PROCESO.repo}`;
const INTERVALO = 60_000;
const DIA = 86_400_000;

const estado = { estado: 'cargando', ultima: null, restante: null, limite: null, reinicio: null, pausaHasta: 0, error: null };
let datos = null;
let ctl = new AbortController();
let temporizador = null;
let enCurso = null;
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

function calcCi(runs) {
  const util = runs.filter((r) => r.status === 'completed' && ['success', 'failure'].includes(r.conclusion));
  const ok = util.filter((r) => r.conclusion === 'success').length;
  const serie = [...util].reverse().map((r) => ({ ok: r.conclusion === 'success', dur: (new Date(r.updated_at) - new Date(r.run_started_at || r.created_at)) / 1000, url: r.html_url }));
  const durs = serie.map((s) => s.dur).filter((d) => d > 0);
  const ult = runs[0];
  return {
    total: runs.length, validos: util.length,
    tasa: util.length ? (100 * ok) / util.length : null, exitosos: ok,
    durMedia: durs.length ? durs.reduce((a, b) => a + b, 0) / durs.length : null,
    serie,
    ultimo: ult ? { fecha: ult.updated_at, conclusion: ult.conclusion || ult.status, url: ult.html_url } : null,
  };
}

async function calcPr(lista) {
  const ahora = Date.now();
  const fusionados = lista.filter((p) => p.merged_at);
  const horas = fusionados.map((p) => (new Date(p.merged_at) - new Date(p.created_at)) / 3_600_000);
  const recientes = fusionados.slice(0, 20);
  const conteos = await Promise.all(recientes.map((p) => reviewsDe(p.number).catch((e) => { if (e.limite) throw e; return null; })));
  const medidos = conteos.filter((c) => c !== null);
  const conRev = medidos.filter((c) => c > 0).length;
  const conTesting = recientes.filter((p) => (p.labels || []).some((l) => /testing-ok/i.test(l.name))).length;
  return {
    abiertos: lista.filter((p) => p.state === 'open').length,
    fusionados: fusionados.length,
    fusionados30d: fusionados.filter((p) => ahora - new Date(p.merged_at) < 30 * DIA).length,
    medianaHoras: mediana(horas),
    muestra: recientes.length,
    revisionPct: medidos.length ? (100 * conRev) / medidos.length : null,
    testingOkPct: recientes.length ? (100 * conTesting) / recientes.length : null,
    ultimos: recientes.slice(0, 20).map((p) => ({ n: p.number, url: p.html_url })),
  };
}

const RUTAS = {
  contributing: /^(\.github\/)?CONTRIBUTING\.md$/i,
  plantillaPr: /^\.github\/pull_request_template\.md$|^pull_request_template\.md$|^\.github\/PULL_REQUEST_TEMPLATE\//i,
  codeowners: /^(\.github\/|docs\/)?CODEOWNERS$/,
  flujo: /^docs\/equipos\/FLUJO\.md$/, rotacion: /^docs\/equipos\/ROTACION\.md$/, traspaso: /^docs\/equipos\/TRASPASO\.md$/,
  guiaTest: /^docs\/agregar-un-test\.md$/i,
};
function calcRepo(arbol) {
  const rutas = (arbol?.tree || []).filter((t) => t.type === 'blob').map((t) => t.path);
  const r = { pruebas: rutas.filter((p) => p.startsWith('docs/pruebas/')).length, evidencias: rutas.filter((p) => p.startsWith('docs/evidencias/')).length, migraciones: rutas.filter((p) => p.startsWith('database/migrations/')).length };
  for (const [k, re] of Object.entries(RUTAS)) r[k] = rutas.some((p) => re.test(p));
  const AREAS = { req: /(requisit|requirement|historias?[-_ ]|user[-_]?stor|(^|\/)hu[-_])/i, dis: /(uml|diagram|dise[nñ]o|arquitectura|\.puml|\.drawio|\.mmd)/i, pru: /(^docs\/pruebas\/|(^|\/)tests?\/|\.(test|spec)\.)/i, ges: /(^docs\/equipos\/|codeowners|pull_request_template|contributing)/i };
  r.areas = Object.fromEntries(Object.entries(AREAS).map(([k, re]) => [k, rutas.filter((p) => re.test(p)).length]));
  r.truncado = !!arbol?.truncated;
  return r;
}

async function ciclo() {
  if (Date.now() < estado.pausaHasta) { estado.estado = 'pausa'; avisar(); return; }
  estado.estado = datos ? estado.estado : 'cargando';
  try {
    const [runs, pulls, checks, arbol, bugs] = await Promise.all([
      get('/actions/workflows/ci.yml/runs?per_page=30'), get('/pulls?state=all&per_page=50'),
      get('/commits/main/check-runs'), get('/git/trees/main?recursive=1'), get('/issues?labels=bug&state=all&per_page=100'),
    ]);
    const cr = checks.cuerpo?.check_runs || [];
    const estadoCheck = (n) => cr.find((c) => c.name === n)?.conclusion || null;
    const pr = await calcPr(pulls.cuerpo || []);
    datos = {
      ci: calcCi(runs.cuerpo?.workflow_runs || []), pr,
      main: { ciOk: estadoCheck('ci-ok'), testingOk: estadoCheck('testing-ok'), nombres: cr.map((c) => c.name) },
      repo: calcRepo(arbol.cuerpo),
      bugs: (bugs.cuerpo || []).filter((i) => !i.pull_request).length,
    };
    const todoCache = [runs, pulls, checks, arbol, bugs].every((x) => x.desdeCache);
    estado.estado = 'vivo'; estado.error = null; estado.ultima = Date.now(); estado.cacheado = todoCache;
  } catch (e) {
    if (e.name === 'AbortError') return;
    if (e.limite) estado.estado = 'pausa'; else { estado.estado = datos ? 'cache' : 'error'; estado.error = e.message; }
  }
  avisar();
}

/** Lectura puntual de una ruta de la API (con ETag), para otros módulos. */
export async function leer(ruta) { try { return (await get(ruta)).cuerpo; } catch { return null; } }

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
  iniciar() {
    this.refrescar();
    temporizador ||= setInterval(() => { if (document.visibilityState === 'visible') this.refrescar(); }, INTERVALO);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - (estado.ultima || 0) > INTERVALO) this.refrescar(); });
  },
};
