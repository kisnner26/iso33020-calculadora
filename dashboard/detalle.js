import { DOC_KPI, criterioSemaforo } from '../js/documentacion.js';
import { fmt } from '../js/mejora.js';
import { esc } from './comun.js';
import { ESTADOS, compararMediciones } from './indicadores.js';

const ACCIONES = {
  'ci-exito': ['Identificar los fallos repetidos en los runs del CI.', 'Corregir pruebas intermitentes y comprobar el resultado en el siguiente run.'],
  'ci-dur': ['Medir qué pasos del CI consumen más tiempo.', 'Reutilizar dependencias en caché o paralelizar las pruebas independientes.'],
  'pr-testing': ['Adjuntar evidencia de pruebas al PR.', 'Aplicar testing-ok cuando se haya verificado la evidencia y antes de fusionar.'],
  'pr-revision': ['Asignar revisores al abrir el PR.', 'Revisar los cambios pendientes antes de fusionarlos.'],
  'pr-ciclo': ['Dividir cambios grandes en PR que se puedan revisar por separado.', 'Resolver los bloqueos de revisión antes de abrir más PR.'],
  bugs: ['Priorizar los defectos abiertos por impacto.', 'Verificar la corrección antes de cerrar el issue.'],
  'docs-pruebas': ['Registrar casos de prueba y pasos reproducibles en docs/pruebas.'],
  'tareas-cierre': ['Acordar criterios de cierre y verificar las tareas terminadas.', 'Dividir las tareas que no puedan completarse en el ciclo.'],
  'tareas-vencidas': ['Revisar las tareas vencidas y acordar una fecha realista con su responsable.'],
  'tareas-pruebas': ['Crear tareas de verificación vinculadas a los cambios del ciclo.'],
  'tareas-bloqueadas': ['Registrar el bloqueo y asignar a quien pueda resolver la dependencia.'],
  'tiempo-cierre': ['Revisar las tareas de ciclo más largo e identificar esperas evitables.'],
  asignadas: ['Asignar un responsable al planificar cada tarea.', 'Revisar las tareas abiertas sin responsable.'],
  'bugs-clickup': ['Priorizar las tareas abiertas de Bugs y verificar las correcciones antes de cerrarlas.'],
  'pr-abiertos': ['Revisar los PR pendientes y cerrar los que ya no correspondan.', 'Limitar el trabajo en paralelo mientras haya revisiones pendientes.'],
  'nivel-iso': ['Revisar los atributos pendientes del nivel siguiente.', 'Vincular evidencias verificables en la calculadora.'],
};

const formato = new Intl.NumberFormat('es', { maximumFractionDigits: 2 });
const valor = (n, unidad = '') => n === null ? 'sin datos' : formato.format(n) + (unidad ? ' ' + unidad : '');
export const fechaCorta = (f) => f.split('-').reverse().join('/');

export function textoComparacion(puntos, k) {
  const c = compararMediciones(puntos, k.mejor);
  if (!c) return 'Aún no hay dos mediciones para comparar.';
  const unidad = k.unidad === '%' ? 'pp' : k.unidad;
  return c.sentido === 'igual'
    ? `Sin cambio frente al ${fechaCorta(c.anterior.fecha)}.`
    : `${c.sentido === 'mejora' ? 'Mejora' : 'Empeora'} · ${c.delta > 0 ? '+' : '−'}${valor(Math.abs(c.delta), unidad)} frente al ${fechaCorta(c.anterior.fecha)}.`;
}

export function grafica(puntos, k, amplia = false) {
  const medidos = puntos.filter((p) => p.valor !== null);
  if (!medidos.length) return '<p class="dash-vacio">Sin mediciones guardadas en este rango.</p>';
  const primero = medidos[0], ultimo = medidos.at(-1);
  const w = amplia ? 560 : 220, h = amplia ? 160 : 42;
  const min = Math.min(...medidos.map((p) => p.valor)), max = Math.max(...medidos.map((p) => p.valor));
  const inicio = Date.parse(primero.fecha), lapso = Date.parse(ultimo.fecha) - inicio;
  const x = (p) => lapso ? 7 + (w - 14) * (Date.parse(p.fecha) - inicio) / lapso : w / 2;
  const y = (p) => max === min ? h / 2 : h - 7 - (h - 14) * (p.valor - min) / (max - min);
  let salto = true;
  const trazo = puntos.map((p) => {
    if (p.valor === null) { salto = true; return ''; }
    const comando = salto ? 'M' : 'L';
    salto = false;
    return `${comando}${x(p).toFixed(1)} ${y(p).toFixed(1)}`;
  }).join(' ');
  const puntosSvg = (amplia || !lapso ? medidos : [ultimo]).map((p) => `<circle cx="${x(p).toFixed(1)}" cy="${y(p).toFixed(1)}" r="${amplia ? 3 : 2.5}" fill="currentColor"><title>${fechaCorta(p.fecha)} · ${esc(valor(p.valor, k.unidad))}</title></circle>`).join('');
  return `${amplia ? `<div class="dash-escala"><span>Máx. ${esc(valor(max, k.unidad))}</span><span>Mín. ${esc(valor(min, k.unidad))}</span></div>` : ''}
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path class="dash-ejes" d="M0 7H${w} M0 ${h / 2}H${w} M0 ${h - 7}H${w}"/>
    <path class="dash-trazo" d="${trazo}"/>${puntosSvg}</svg>
    ${amplia ? `<figcaption><span>${fechaCorta(primero.fecha)}</span><span>${lapso ? fechaCorta(ultimo.fecha) : '1 medición'}</span></figcaption>` : ''}`;
}

export function detalleKpi(k) {
  const d = DOC_KPI[k.id];
  const cr = criterioSemaforo(k);
  const campo = (t, v) => `<div class="kd-c"><dt>${t}</dt><dd>${v}</dd></div>`;
  const campos = [
    ['Definición', d?.def || k.por || 'Definida por el equipo al incorporar el KPI.'],
    ['Fórmula', k.formula], ['Dato requerido', d?.dato || 'Valor capturado por el equipo.'],
    ['Procedimiento de medición', d?.proc || 'Calcular el valor con la fórmula y registrarlo de forma manual.'],
    ['Frecuencia', d?.frec || 'Según el calendario del equipo.'],
    ['Justificación de la meta de referencia', d?.porMeta || 'Meta definida por el equipo.'],
  ];
  return `<dl class="kd-g">${campos.map(([t, v]) => campo(t, esc(v))).join('')}
    ${campo('Criterio del semáforo', k.meta == null ? 'Define una meta para evaluar el indicador.' :
      ['ok', 'alerta', 'mal'].map((s) => `<span class="kd-s ${s}">${ESTADOS[s]}</span> ${esc(cr[s])}`).join(' · '))}
    ${d ? campo('Interpretación', esc(d.alto + ' ' + d.bajo)) : ''}</dl>
    <section class="dash-det-mejora"><h3>Qué lo mejora</h3><ul>${(ACCIONES[k.id] || ['Revisar el dato requerido y documentar las acciones del equipo.']).map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>`;
}

export function historialAmpliado(puntos, k) {
  const medidos = puntos.filter((p) => p.valor !== null);
  return `<figure class="dash-graf dash-graf-grande">${grafica(puntos, k, true)}</figure>
    ${medidos.length ? `<details><summary>Ver valores guardados (${medidos.length})</summary>
      <table class="dash-tabla"><thead><tr><th scope="col">Fecha (UTC)</th><th scope="col">Valor</th></tr></thead>
      <tbody>${medidos.slice().reverse().map((p) => `<tr><td>${fechaCorta(p.fecha)}</td><td class="mono">${esc(valor(p.valor, k.unidad))}</td></tr>`).join('')}</tbody></table></details>` : ''}`;
}
