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
  historia: [],
  mejora: { metas: {}, propios: [], historial: [], dpmo: { caso: 'form', defectos: 42, unidades: 500, oportunidades: 6 }, ciclo: { metodo: 'PDCA', caso: 'form', texto: { PDCA: {}, DMAIC: {} }, lista: { PDCA: {}, DMAIC: {} } }, sqa: {} },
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
  const CLAVE_RESP = CLAVE + ':respaldos';
  let tResp = null, ultimaHuella = '';
  const respaldos = () => { try { return JSON.parse(almacen?.getItem(CLAVE_RESP)) || []; } catch { return []; } };
  /** Copia automática del trabajo: como máximo cada 8 s y solo si algo cambió; se conservan las últimas 8. */
  const respaldar = () => {
    const huella = JSON.stringify([estado.ratings, estado.justificaciones, estado.cmmi, estado.resultados, estado.pareja]);
    if (huella === ultimaHuella || !Object.keys(estado.ratings).length && !Object.keys(estado.cmmi?.juicios || {}).length) return;
    ultimaHuella = huella;
    const l = respaldos(); l.unshift({ t: Date.now(), n: Object.keys(estado.ratings).length, estado: JSON.parse(JSON.stringify(estado)) });
    try { almacen?.setItem(CLAVE_RESP, JSON.stringify(l.slice(0, 8))); } catch { /* cuota llena */ }
  };
  const avisar = () => { guardar(); oyentes.forEach((f) => f(estado)); clearTimeout(tResp); tResp = setTimeout(respaldar, 8000); };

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
    respaldos, respaldarAhora: respaldar,
    restaurar(i) { const r = respaldos()[i]; if (!r) return false; pasado.push(foto()); futuro = []; estado = { ...inicial(), ...r.estado }; avisar(); return true; },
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
