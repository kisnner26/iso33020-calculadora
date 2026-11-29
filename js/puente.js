// Cliente del puente local opcional (scripts/asistente.mjs). Sin el puente la app funciona igual.
const clave = 'iso33020:puente';
export const urlPuente = () => localStorage.getItem(clave) || 'http://127.0.0.1:8787';
export const fijarPuente = (u) => (u ? localStorage.setItem(clave, u) : localStorage.removeItem(clave));

async function pedir(ruta, opciones = {}, ms = 4000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(urlPuente() + ruta, { ...opciones, signal: ctl.signal });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(t); }
}
export const estadoPuente = () => pedir('/estado').catch(() => null);
export const personasPuente = () => pedir('/personas').then((d) => d.personas || []).catch(() => []);
export const preguntar = (cuerpo) => pedir('/preguntar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }, 180_000);
