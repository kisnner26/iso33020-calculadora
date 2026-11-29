// Cálculos puros sobre las respuestas de la API de GitHub. Los usan el navegador y el script del snapshot.
import { mediana } from './calculo.js';

const DIA = 86_400_000;

export function calcCi(runs) {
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

export async function calcPr(lista, reviewsDe) {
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
export function calcRepo(arbol) {
  const rutas = (arbol?.tree || []).filter((t) => t.type === 'blob').map((t) => t.path);
  const r = { pruebas: rutas.filter((p) => p.startsWith('docs/pruebas/')).length, evidencias: rutas.filter((p) => p.startsWith('docs/evidencias/')).length, migraciones: rutas.filter((p) => p.startsWith('database/migrations/')).length };
  for (const [k, re] of Object.entries(RUTAS)) r[k] = rutas.some((p) => re.test(p));
  const AREAS = { req: /(requisit|requirement|historias?[-_ ]|user[-_]?stor|(^|\/)hu[-_])/i, dis: /(uml|diagram|dise[nñ]o|arquitectura|\.puml|\.drawio|\.mmd)/i, pru: /(^docs\/pruebas\/|(^|\/)tests?\/|\.(test|spec)\.)/i, ges: /(^docs\/equipos\/|codeowners|pull_request_template|contributing)/i };
  r.areas = Object.fromEntries(Object.entries(AREAS).map(([k, re]) => [k, rutas.filter((p) => re.test(p)).length]));
  r.truncado = !!arbol?.truncated;
  return r;
}


/** Arma el objeto de datos a partir de las respuestas crudas. reviewsDe(n) devuelve cuántas revisiones tuvo el PR n. */
export async function armarDatos({ runs, pulls, checks, arbol, bugs, contribs }, reviewsDe) {
  const cr = checks?.check_runs || [];
  const estadoCheck = (n) => cr.find((c) => c.name === n)?.conclusion || null;
  return {
    ci: calcCi(runs?.workflow_runs || []), pr: await calcPr(pulls || [], reviewsDe),
    main: { ciOk: estadoCheck('ci-ok'), testingOk: estadoCheck('testing-ok'), nombres: cr.map((c) => c.name) },
    repo: calcRepo(arbol), bugs: (bugs || []).filter((i) => !i.pull_request).length,
    contribuyentes: (contribs || []).filter((c) => c.type !== 'Bot').map((c) => ({ login: c.login, avatar: c.avatar_url, n: c.contributions })),
  };
}
