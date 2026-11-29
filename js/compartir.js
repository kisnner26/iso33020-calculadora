// Compartir una evaluación entre equipos con un enlace (el estado va comprimido en la dirección, no en un servidor).
const b64 = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function comprimir(texto) {
  const datos = new TextEncoder().encode(texto);
  if (typeof CompressionStream === 'undefined') return 'p' + b64(datos);
  const cs = new CompressionStream('deflate-raw'); const w = cs.writable.getWriter(); w.write(datos); w.close();
  return 'z' + b64(new Uint8Array(await new Response(cs.readable).arrayBuffer()));
}
async function descomprimir(t) {
  const modo = t[0], datos = deB64(t.slice(1));
  if (modo === 'p') return new TextDecoder().decode(datos);
  const ds = new DecompressionStream('deflate-raw'); const w = ds.writable.getWriter(); w.write(datos); w.close();
  return new TextDecoder().decode(await new Response(ds.readable).arrayBuffer());
}
/** Enlace con la evaluación (sin ajustes personales). */
export async function crearEnlace(estado) {
  const { ajustes, ...resto } = estado; // eslint-disable-line no-unused-vars
  return `${location.origin}${location.pathname}#/proceso?e=${await comprimir(JSON.stringify(resto))}`;
}
/** Si la dirección trae una evaluación compartida, la devuelve y limpia la barra. */
export async function leerEnlace() {
  const m = location.hash.match(/[?&]e=([A-Za-z0-9_-]+)/); if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search + location.hash.replace(/[?&]e=[A-Za-z0-9_-]+/, ''));
  try { return JSON.parse(await descomprimir(m[1])); } catch { return null; }
}
