// Lector de datos/clickup.json (generado por la Action programada). El navegador nunca ve el token.
const INTERVALO = 120_000;
const VENCE = 60 * 60_000; // más de una hora sin snapshot nuevo: se marca como caché

const estado = { estado: 'cargando', ultima: null, error: null, revisado: null };
let datos = null;
let temporizador = null;
const oyentes = new Set();
const avisar = () => { oyentes.forEach((f) => f()); dispatchEvent(new CustomEvent('vivo', { detail: { fuente: 'clickup' } })); };

async function leer() {
  try {
    const res = await fetch(new URL('../datos/clickup.json', import.meta.url), { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status === 404 ? 'aún no hay snapshot' : 'HTTP ' + res.status);
    datos = await res.json();
    estado.ultima = new Date(datos.generado).getTime();
    estado.revisado = Date.now();
    estado.estado = Date.now() - estado.ultima > VENCE ? 'cache' : 'vivo';
    estado.error = null;
  } catch (e) {
    estado.error = e.message;
    estado.estado = datos ? 'cache' : 'error';
  }
  avisar();
}

export const clickup = {
  estado, get datos() { return datos; },
  suscribir(f) { oyentes.add(f); return () => oyentes.delete(f); },
  refrescar: leer,
  iniciar() {
    leer();
    temporizador ||= setInterval(() => { if (document.visibilityState === 'visible') leer(); }, INTERVALO);
  },
};
