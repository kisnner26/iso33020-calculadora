// Cruza datos de GitHub y ClickUp con preguntas, atributos y resultados esperados.
import { github } from './github.js';
import { clickup } from './clickup.js';
import { ATRIBUTOS, PROCESO } from './modelo.js';
import { ratingDePorcentaje } from './calculo.js';
import { hace } from './ui/vivo.js';

const SPRINT = '1800450000002285';
const REPO_URL = `https://github.com/${PROCESO.repo}`;
const redondo = (n) => Math.round(n);
const estadoDe = (pct) => (pct === null || pct === undefined ? 'sin' : pct > 50 ? 'ok' : 'mal');

/** Datos que consume el LCD (modos CI y SPRINT). */
export function datosLcd() {
  const d = github.datos;
  const sp = clickup.datos?.sprint03;
  return {
    ci: d?.ci ? { tasa: d.ci.tasa, serie: d.ci.serie } : null,
    sprint: sp ? { cerradas: sp.cerradas, total: sp.total, serie: sp.serie } : null,
  };
}

const archivo = (cond, nombre, ruta) => ({
  texto: cond ? `${nombre} presente en el repositorio` : `${nombre} no se encontró en el repositorio`,
  pct: cond ? 100 : 0, url: cond ? `${REPO_URL}/blob/main/${ruta}` : null,
});

/** Resuelve la evidencia en vivo de una clave de métrica. Devuelve { texto, pct, url } o null si aún no hay datos. */
export function evidenciaDe(metrica) {
  const d = github.datos, c = clickup.datos, r = d?.repo, sp = c?.listas?.[SPRINT];
  if (!metrica) return null;
  const necesitaGh = /^(ci|pr|repo)\./.test(metrica);
  if (necesitaGh && !d) return null;
  if (metrica.startsWith('clickup.') && !c) return null;
  switch (metrica) {
    case 'ci.tasa': { const x = d.ci; if (x.tasa === null) return { texto: 'CI: sin runs concluidos', pct: null }; return { texto: `CI: ${x.exitosos}/${x.validos} runs verdes (${redondo(x.tasa)} %) · último ${hace(new Date(x.ultimo.fecha).getTime())}`, pct: x.tasa, url: x.ultimo?.url }; }
    case 'ci.ultimo': { const u = d.ci.ultimo; return u ? { texto: `Último run de CI: ${u.conclusion} · ${hace(new Date(u.fecha).getTime())}`, pct: u.conclusion === 'success' ? 100 : u.conclusion === 'failure' ? 0 : null, url: u.url } : null; }
    case 'pr.revision': { const p = d.pr; return p.revisionPct === null ? { texto: 'PR: sin PR fusionados para medir', pct: null } : { texto: `PR: ${redondo(p.revisionPct)} % de los últimos ${p.muestra} fusionados tuvo revisión`, pct: p.revisionPct, url: `${REPO_URL}/pulls?q=is%3Apr+is%3Amerged` }; }
    case 'pr.testingok': { const p = d.pr, t = d.main.testingOk; return { texto: `testing-ok en main: ${t || 'sin dato'} · ${redondo(p.testingOkPct ?? 0)} % de los últimos ${p.muestra} PR con la etiqueta`, pct: p.testingOkPct, url: `${REPO_URL}/actions` }; }
    case 'repo.pruebas': return { texto: `docs/pruebas: ${r.pruebas} archivos`, pct: r.pruebas > 0 ? 100 : 0, url: `${REPO_URL}/tree/main/docs/pruebas` };
    case 'repo.evidencias': return { texto: `docs/evidencias: ${r.evidencias} archivos versionados`, pct: r.evidencias > 0 ? 100 : 0, url: `${REPO_URL}/tree/main/docs/evidencias` };
    case 'repo.rotacion': return archivo(r.rotacion, 'docs/equipos/ROTACION.md', 'docs/equipos/ROTACION.md');
    case 'repo.codeowners': return archivo(r.codeowners, 'CODEOWNERS', '.github/CODEOWNERS');
    case 'repo.flujo': return archivo(r.flujo && r.contributing, 'FLUJO.md y CONTRIBUTING.md', 'docs/equipos/FLUJO.md');
    case 'repo.guiaTest': return archivo(r.guiaTest, 'docs/agregar-un-test.md', 'docs/agregar-un-test.md');
    case 'repo.traspaso': return archivo(r.traspaso, 'docs/equipos/TRASPASO.md', 'docs/equipos/TRASPASO.md');
    case 'repo.plantillaPr': return archivo(r.plantillaPr, 'Plantilla de PR', '.github/pull_request_template.md');
    case 'clickup.fecha': if (!sp) return null; return { texto: `Sprint 03: ${sp.con_fecha_limite_pct} % con fecha límite · ${sp.con_asignado_pct} % con responsable (${sp.total} tareas)`, pct: (sp.con_fecha_limite_pct + sp.con_asignado_pct) / 2 };
    case 'clickup.vencidas': if (!sp) return null; return { texto: `Sprint 03: ${sp.vencidas_abiertas} vencidas de ${sp.abiertas} abiertas`, pct: sp.abiertas ? 100 - (100 * sp.vencidas_abiertas) / sp.abiertas : 100 };
    case 'clickup.bugs': { const b = c.listas['901422672550']; return b ? { texto: `Lista Bugs: ${b.total} tareas, ${b.cerradas} cerradas, tiempo medio de cierre ${b.tiempo_medio_cierre_h ?? '–'} h`, pct: null } : null; }
    case 'clickup.pruebas': return { texto: `${c.resumen.relacionadas_con_pruebas} tareas relacionadas con pruebas en ClickUp (solo conteo)`, pct: null };
    default: return null;
  }
}

/** Letra sugerida para un atributo a partir de sus métricas. Nunca se guarda sola. */
export function sugerencia(id) {
  const a = ATRIBUTOS.find((x) => x.id === id);
  if (['4.2', '5.1', '5.2'].includes(id)) return { letra: 'N', porque: 'No hay evidencia automática de este atributo; si nadie lo practica, lo honesto es N.' };
  const ev = a.preguntas.map((p) => evidenciaDe(p.metrica)).filter((e) => e && e.pct !== null);
  if (!ev.length) return null;
  const prom = ev.reduce((s, e) => s + e.pct, 0) / ev.length;
  let letra = ratingDePorcentaje(Math.max(0, Math.min(100, prom)));
  let nota = '';
  if (id === '4.1' && (letra === 'L' || letra === 'F')) { letra = 'P'; nota = ' Se limita a P: medir no es usar la medición para decidir.'; }
  return { letra, porque: `Promedio de ${ev.length} métrica${ev.length > 1 ? 's' : ''} en vivo: ${redondo(prom)} % de logro.${nota}` };
}

const RESULT_METRICAS = {
  a: ['repo.flujo'], b: ['repo.pruebas', 'repo.flujo'], c: ['repo.pruebas'],
  d: ['ci.tasa', 'repo.evidencias'], e: ['clickup.bugs', 'repo.evidencias'], f: ['pr.testingok', 'repo.plantillaPr'],
};
/** Estado sugerido de un resultado esperado: cumplido | parcial | no | sin. */
export function resultadoSugerido(id) {
  const ev = (RESULT_METRICAS[id] || []).map(evidenciaDe).filter(Boolean);
  const num = ev.filter((e) => e.pct !== null);
  const enlace = ev.find((e) => e.url)?.url || null;
  const texto = ev.map((e) => e.texto).join(' · ');
  if (!ev.length) return { estado: 'sin', texto: 'Esperando datos en vivo', url: null };
  if (!num.length) return { estado: 'parcial', texto, url: enlace };
  const prom = num.reduce((s, e) => s + e.pct, 0) / num.length;
  return { estado: prom > 85 ? 'cumplido' : prom > 15 ? 'parcial' : 'no', texto, url: enlace };
}

export { estadoDe };

/** Mide cada clave de la guía CMMI con datos en vivo. Devuelve { valores: {clave: pct|null}, textos: {clave: texto}, urls }. */
export function medirCmmi() {
  const d = github.datos, c = clickup.datos, sp = c?.sprint03, valores = {}, textos = {}, urls = {};
  const grado = (n) => (n >= 2 ? 100 : n === 1 ? 60 : 0);
  const ponr = (k, pct, t, u) => { valores[k] = pct; textos[k] = t; if (u) urls[k] = u; };
  for (const k of ['ci.tasa', 'pr.revision', 'pr.testingok', 'repo.flujo', 'repo.plantillaPr', 'repo.pruebas', 'clickup.fecha']) {
    const e = evidenciaDe(k);
    ponr(k, e ? e.pct : null, e ? e.texto : 'Sin datos', e?.url);
  }
  for (const a of ['req', 'dis']) {
    const n = d?.repo?.areas?.[a]; ponr('repo.area.' + a, n === undefined ? null : grado(n), n === undefined ? 'Sin datos' : `${n} archivos`, `${REPO_URL}/tree/main/docs`);
    const m = c?.resumen?.areas?.[a]; ponr('clickup.area.' + a, m === undefined ? null : grado(m), m === undefined ? 'Sin datos' : `${m} tareas`);
  }
  if (sp) ponr('clickup.cierre', sp.total ? (100 * sp.cerradas) / sp.total : null, `${sp.cerradas}/${sp.total} cerradas`); else ponr('clickup.cierre', null, 'Sin datos');
  const tiempo = c?.listas ? Object.values(c.listas).map((l) => l.tiempo_medio_cierre_h).filter((x) => x != null) : null;
  ponr('clickup.tiempo', tiempo ? (tiempo.length ? 100 : 0) : null, tiempo?.length ? `${Math.round(tiempo.reduce((a, b) => a + b, 0) / tiempo.length)} h de cierre medio` : 'Sin datos');
  return { valores, textos, urls };
}

/** Propuesta automática para todos los atributos a partir de los datos en vivo. Nada se guarda hasta que la persona la confirma. */
export function autoPropuesta() {
  return ATRIBUTOS.map((a) => {
    const evs = a.preguntas.map((p) => evidenciaDe(p.metrica)).filter(Boolean);
    const sg = sugerencia(a.id);
    const base = evs.map((e) => e.texto).join('; ');
    let just = base ? `Evidencia: ${base}.` : `No se encontró evidencia observable de ${a.nombre.toLowerCase()} en GitHub ni en ClickUp.`;
    if (just.length < 40) just += ' Sin más evidencia disponible.';
    return {
      id: a.id, nombre: a.nombre, letra: sg?.letra ?? null, porque: sg?.porque ?? 'Sin datos suficientes todavía.',
      justificacion: just.slice(0, 600), evidencias: evs.filter((e) => e.texto).map((e) => ({ texto: e.texto, url: e.url || null })),
    };
  });
}
