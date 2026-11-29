// Estado de la evaluación con persistencia en localStorage y deshacer/rehacer (pila de 50).
const CLAVE = 'iso33020:v1';
const MAX = 50;
// Parte del estado que participa en deshacer/rehacer.
const CAMPOS_HISTORIA = ['ratings', 'justificaciones', 'evidencias', 'cmmi', 'resultados'];

export const inicial = () => ({
  version: 1,
  pareja: { a: '', b: '' },
  fecha: new Date().toISOString().slice(0, 10),
  ratings: {},
  justificaciones: {},
  evidencias: {},
  resultados: {},
  acciones: {},
  cmmi: { manual: {}, juicios: {}, alcance: {} },
  ajustes: { sonido: false },
  seleccion: '1.1',
});

const clon = (x) => JSON.parse(JSON.stringify(x));

export function crearStore(almacen = globalThis.localStorage) {
  let estado = inicial();
  let pasado = [];
  let futuro = [];
  const oyentes = new Set();

  try {
    const g = almacen?.getItem(CLAVE);
    if (g) estado = { ...inicial(), ...JSON.parse(g) };
  } catch { /* estado corrupto: se arranca limpio */ }

  const foto = () => clon(Object.fromEntries(CAMPOS_HISTORIA.map((c) => [c, estado[c]])));
  const guardar = () => { try { almacen?.setItem(CLAVE, JSON.stringify(estado)); } catch { /* cuota llena */ } };
  const avisar = () => { guardar(); oyentes.forEach((f) => f(estado)); };

  return {
    get: () => estado,
    suscribir(f) { oyentes.add(f); return () => oyentes.delete(f); },
    /** Aplica un cambio. historia=false para ediciones continuas (escribir) o ajustes que no se deshacen. */
    mutar(fn, { historia = true } = {}) {
      if (historia) { pasado.push(foto()); if (pasado.length > MAX) pasado.shift(); futuro = []; }
      fn(estado);
      avisar();
    },
    puedeDeshacer: () => pasado.length > 0,
    puedeRehacer: () => futuro.length > 0,
    deshacer() {
      if (!pasado.length) return false;
      futuro.push(foto()); Object.assign(estado, pasado.pop()); avisar(); return true;
    },
    rehacer() {
      if (!futuro.length) return false;
      pasado.push(foto()); Object.assign(estado, futuro.pop()); avisar(); return true;
    },
    reiniciar() { pasado = []; futuro = []; estado = inicial(); avisar(); },
    exportar: () => JSON.stringify(estado, null, 2),
    importar(texto) {
      const o = JSON.parse(texto);
      if (!o || o.version !== 1 || typeof o.ratings !== 'object') throw new Error('Archivo no válido');
      pasado.push(foto()); futuro = [];
      estado = { ...inicial(), ...o }; avisar();
    },
  };
}

export const store = crearStore();
