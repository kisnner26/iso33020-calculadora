// Instantánea anonimizada de ClickUp: solo conteos, porcentajes y series. Sin nombres de personas ni títulos.
// El token se lee de CLICKUP_TOKEN (secreto de GitHub Actions) o, en local, de ~/.clickup_token. Nunca se imprime.
// Solo hace GET: no escribe en ClickUp.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';

const LISTAS = [
  { id: '901422672539', nombre: 'Sprint 01 - BFA' },
  { id: '901422672485', nombre: 'Backlog' },
  { id: '901422672550', nombre: 'Bugs' },
  { id: '1800450000001291', nombre: 'Sprint 02 - BFA' },
  { id: '901422673349', nombre: 'Sprint 02 - Weill' },
  { id: '1800450000002285', nombre: 'Sprint 03 - Entrega BFA' },
];
const SPRINT_ACTUAL = '1800450000002285';
const SALIDA = new URL('../datos/clickup.json', import.meta.url);
const DIA = 86_400_000;

function leerToken() {
  if (process.env.CLICKUP_TOKEN?.trim()) return process.env.CLICKUP_TOKEN.trim();
  try { return readFileSync(homedir() + '/.clickup_token', 'utf8').trim(); } catch { return ''; }
}
const token = leerToken();
if (!token) { console.log('Sin token de ClickUp: no se actualiza datos/clickup.json.'); process.exit(0); }

async function pagina(lista, n, intento = 0) {
  const res = await fetch(`https://api.clickup.com/api/v2/list/${lista}/task?include_closed=true&subtasks=true&page=${n}`, { headers: { Authorization: token } });
  if (res.status === 429 && intento < 4) { await new Promise((r) => setTimeout(r, 2000 * (intento + 1))); return pagina(lista, n, intento + 1); }
  if (!res.ok) throw new Error('ClickUp respondió ' + res.status);
  return (await res.json()).tasks || [];
}
async function tareasDe(lista) {
  const todas = [];
  for (let n = 0; n < 50; n++) { const t = await pagina(lista, n); todas.push(...t); if (t.length < 100) break; }
  return todas;
}

const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : 0);
const contar = (arr) => arr.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {});
const NOMBRES_CERRADO = ['completed', 'complete', 'closed', 'done', 'cerrada', 'cerrado', 'hecho'];
const cerrada = (t) => t.status?.type === 'closed' || NOMBRES_CERRADO.includes((t.status?.status || '').toLowerCase());
const fechaCierre = (t) => Number(t.date_closed || t.date_done || (cerrada(t) ? t.date_updated : 0)) || null;
const dia = (ms) => new Date(ms).toISOString().slice(0, 10);
const RE_PRUEBAS = /test|prueba|qa|bug/i;
// Conteos por área de CMMI según el nombre de la tarea; solo se guarda el número, nunca el título.
const AREAS = { req: /requisit|historia|\bHU\b|user stor/i, dis: /uml|diagrama|dise[nñ]o|arquitect/i, pru: RE_PRUEBAS, ges: /gesti|sprint|planific|reuni|retro|seguimiento|document/i };

const ahora = Date.now();
function agregar(tareas) {
  const cerradas = tareas.filter(cerrada);
  const abiertas = tareas.filter((t) => !cerrada(t));
  const duraciones = cerradas.map((t) => (fechaCierre(t) - Number(t.date_created)) / 3_600_000).filter((h) => h >= 0);
  return {
    total: tareas.length,
    por_estado: contar(tareas.map((t) => t.status?.status || 'sin estado')),
    con_fecha_limite_pct: pct(tareas.filter((t) => t.due_date).length, tareas.length),
    con_asignado_pct: pct(tareas.filter((t) => (t.assignees || []).length).length, tareas.length),
    abiertas: abiertas.length,
    vencidas_abiertas: abiertas.filter((t) => t.due_date && Number(t.due_date) < ahora).length,
    cerradas: cerradas.length,
    cerradas_7d: cerradas.filter((t) => fechaCierre(t) && ahora - fechaCierre(t) < 7 * DIA).length,
    tiempo_medio_cierre_h: duraciones.length ? Math.round(duraciones.reduce((a, b) => a + b, 0) / duraciones.length * 10) / 10 : null,
    relacionadas_con_pruebas: tareas.filter((t) => RE_PRUEBAS.test(t.name || '')).length,
    areas: Object.fromEntries(Object.entries(AREAS).map(([k, re]) => [k, tareas.filter((t) => re.test(t.name || '')).length])),
  };
}

function serieDiaria(tareas) {
  if (!tareas.length) return [];
  const ini = Math.max(Math.min(...tareas.map((t) => Number(t.date_created))), ahora - 60 * DIA);
  const serie = [];
  for (let d = Date.UTC(...dia(ini).split('-').map((x, i) => (i === 1 ? x - 1 : +x))); d <= ahora; d += DIA) {
    const fin = d + DIA;
    serie.push({
      d: dia(d),
      n: tareas.filter((t) => cerrada(t) && fechaCierre(t) && fechaCierre(t) < fin).length,
      alcance: tareas.filter((t) => Number(t.date_created) < fin).length,
    });
  }
  return serie;
}

const listas = {};
const porLista = {};
for (const l of LISTAS) { porLista[l.id] = await tareasDe(l.id); listas[l.id] = { nombre: l.nombre, ...agregar(porLista[l.id]) }; }
const sprint = porLista[SPRINT_ACTUAL];
const todas = Object.values(porLista).flat();

const salida = {
  generado: new Date().toISOString(),
  fuente: 'ClickUp, folder Desarrollo del producto. Solo agregados: sin nombres de personas ni títulos de tareas.',
  resumen: agregar(todas),
  listas,
  sprint03: { lista: SPRINT_ACTUAL, total: sprint.length, cerradas: sprint.filter(cerrada).length, serie: serieDiaria(sprint) },
};
mkdirSync(new URL('../datos/', import.meta.url), { recursive: true });
writeFileSync(SALIDA, JSON.stringify(salida, null, 1) + '\n');
console.log(`datos/clickup.json actualizado: ${salida.resumen.total} tareas en ${LISTAS.length} listas.`);
