// Copia de respaldo de los datos de GitHub para la app. Corre en la Action con el token del propio repositorio
// (5000 solicitudes por hora) y guarda solo agregados públicos en datos/github.json.
import { writeFileSync, mkdirSync } from 'node:fs';
import { armarDatos } from '../js/github-calc.js';

const REPO = process.env.GITHUB_REPO_OBJETIVO || 'Nell16/sistema-evaluaciones';
const TOKEN = process.env.GITHUB_TOKEN || '';
const cab = { Accept: 'application/vnd.github+json', ...(TOKEN ? { Authorization: 'Bearer ' + TOKEN } : {}) };
const api = async (ruta) => {
  const r = await fetch(`https://api.github.com/repos/${REPO}${ruta}`, { headers: cab });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`GitHub respondió ${r.status} en ${ruta}`);
  return r.json();
};

const [runs, pulls, checks, arbol, bugs, contribs] = await Promise.all([
  api('/actions/workflows/ci.yml/runs?per_page=30'), api('/pulls?state=all&per_page=50'),
  api('/commits/main/check-runs'), api('/git/trees/main?recursive=1'), api('/issues?labels=bug&state=open&per_page=100'), api('/contributors?per_page=50'),
]);
const revisiones = async (n) => {
  const r = (await api(`/pulls/${n}/reviews?per_page=30`)) || [];
  return r.filter((x) => ['APPROVED', 'CHANGES_REQUESTED', 'COMMENTED'].includes(x.state)).length;
};
const datos = await armarDatos({ runs, pulls, checks, arbol, bugs, contribs }, revisiones);
mkdirSync(new URL('../datos/', import.meta.url), { recursive: true });
writeFileSync(new URL('../datos/github.json', import.meta.url), JSON.stringify({ generado: new Date().toISOString(), fuente: `GitHub ${REPO}, datos públicos agregados`, datos }, null, 1) + '\n');
console.log(`datos/github.json actualizado: ${datos.ci.total} runs, ${datos.pr.fusionados} PR fusionados.`);
