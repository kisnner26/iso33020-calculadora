import { github } from '../js/github.js';
import { clickup } from '../js/clickup.js';

const formato = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
const copiaLocal = new WeakSet();
const fuentes = [['GitHub', github], ['ClickUp', clickup]];

export async function leerCopia(url) {
  const cache = await globalThis.caches?.open('iso33020:copias-kpi').catch(() => null);
  try {
    const respuesta = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
    if (!respuesta.ok) throw new Error('Copia no disponible');
    const datos = await respuesta.clone().json();
    if (!Number.isFinite(Date.parse(datos?.generado)) || !(datos.datos || datos.resumen)) throw new Error('Copia no válida');
    await cache?.put(url, respuesta.clone()).catch(() => {});
    return respuesta;
  } catch (e) {
    const respaldo = await cache?.match(url).catch(() => null);
    if (!respaldo) throw e;
    copiaLocal.add(respaldo);
    return respaldo;
  }
}

export function desdeCopiaLocal(respuesta) { return copiaLocal.has(respuesta); }

export function estadoFuentes() {
  return fuentes.map(([nombre, fuente]) => {
    const { estado, ultima, origen, error, local } = fuente.estado;
    const hayDatos = !!fuente.datos;
    let texto = 'Cargando…', marca = 'sin';
    if (hayDatos) {
      if (local || (origen === 'api' && (estado === 'cache' || !navigator.onLine))) {
        texto = origen === 'api' ? 'Última consulta disponible' : 'Respaldo local';
        marca = 'alerta';
      } else if (origen === 'api') {
        texto = 'API en vivo';
        marca = 'ok';
      } else {
        const antigua = Date.now() - ultima > 60 * 60_000;
        texto = error ? 'Última copia disponible' : antigua ? 'Copia publicada · desactualizada' : 'Copia publicada';
        marca = antigua || error ? 'alerta' : 'ok';
      }
    } else if (estado === 'pausa' || estado === 'error') {
      texto = estado === 'pausa' ? 'Límite de la API. Sin copia disponible.' : 'No se pudieron cargar los datos.';
      marca = 'mal';
    }
    return { nombre, texto, marca, fecha: Number.isFinite(ultima) ? formato.format(ultima) : '', iso: Number.isFinite(ultima) ? new Date(ultima).toISOString() : '' };
  });
}

export const refrescarFuentes = () => Promise.allSettled(fuentes.map(([, f]) => f.refrescar()));
