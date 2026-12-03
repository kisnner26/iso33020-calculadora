// Lector de datos/clickup.json (generado por la Action programada). El navegador nunca ve el token.
const INTERVALO = 120_000;
const VENCE = 60 * 60_000; // más de una hora sin snapshot nuevo: se marca como caché

const estado = { estado: 'cargando', ultima: null, error: null, revisado: null };
let datos = null;
let temporizador = null;
let enCurso = null;
let detectarCopiaLocal = () => false;
let cargarCopia = (url) => fetch(url, { cache: 'no-cache' });
const oyentes = new Set();
const avisar = () => { oyentes.forEach((f) => f()); dispatchEvent(new CustomEvent('vivo', { detail: { fuente: 'clickup' } })); };

async function leer() {
  try {
    const res = await cargarCopia(new URL('../datos/clickup.json', import.meta.url));
    if (!res.ok) throw new Error(res.status === 404 ? 'aún no hay snapshot' : 'HTTP ' + res.status);
    const copia = await res.json();
    const ultima = Date.parse(copia?.generado);
    if (!copia?.resumen || !Number.isFinite(ultima)) throw new Error('copia no válida');
    datos = copia;
    estado.ultima = ultima;
    estado.revisado = Date.now();
    estado.local = detectarCopiaLocal(res);
    estado.estado = estado.local || Date.now() - estado.ultima > VENCE ? 'cache' : 'vivo';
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
  refrescar() {
    return enCurso ||= leer().finally(() => { enCurso = null; });
  },
  iniciar({ leerCopia = cargarCopia, esCopiaLocal = detectarCopiaLocal } = {}) {
    cargarCopia = leerCopia;
    detectarCopiaLocal = esCopiaLocal;
    this.refrescar();
    temporizador ||= setInterval(() => { if (document.visibilityState === 'visible') this.refrescar(); }, INTERVALO);
  },
};
