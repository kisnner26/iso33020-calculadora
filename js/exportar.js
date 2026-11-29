// Exportación del informe a Markdown. Funciones puras, sin DOM.
import { ATRIBUTOS, ESCALA, NIVELES, PROCESO, RESULTADOS } from './modelo.js';
import { nivelAlcanzado, brechas } from './calculo.js';
import { accionDe } from './acciones.js';
import { NIVELES_CMMI, AREAS, nivelDeclarado } from './cmmi.js';
import { equivalenteCmmi } from './modelo.js';

export const AVISO = 'Autoevaluación académica simplificada. No equivale a una evaluación de conformidad ISO/IEC 33002 ni a una certificación.';
const ESTADO_RES = { cumplido: 'Cumplido', parcial: 'Parcial', no: 'No cumplido' };
const celda = (t) => String(t ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');

export function construirMarkdown(e) {
  const { nivel, razon } = nivelAlcanzado(e.ratings);
  const L = [];
  L.push('# Autoevaluación ISO/IEC 33020: Verificación (pruebas)', '');
  L.push('Universidad Americana (UAM) · Ingeniería de Software II', '');
  L.push(`- Pareja: ${[e.pareja.a, e.pareja.b].filter(Boolean).join(' y ') || 'sin registrar'}`, `- Fecha: ${e.fecha}`, `- Proceso: ${PROCESO.nombre} (${PROCESO.norma})`, `- Alcance: ${PROCESO.alcance}`, '');
  L.push('## Propósito y resultados esperados', '', PROCESO.proposito, '');
  for (const r of RESULTADOS) L.push(`- ${r.id}) ${r.texto} **${ESTADO_RES[e.resultados[r.id]] || 'Sin valorar'}**`);
  L.push('', '## Calificación por atributo', '', '| PA | Atributo | Letra | Justificación | Evidencia |', '|---|---|---|---|---|');
  for (const a of ATRIBUTOS) {
    const l = e.ratings[a.id];
    const ev = (e.evidencias[a.id] || []).map((x) => (x.url ? `[${celda(x.texto)}](${x.url})` : celda(x.texto))).join('; ');
    L.push(`| ${a.id} | ${a.nombre} | ${l ? `${l} (${ESCALA.find((x) => x.letra === l).nombre})` : 'Sin calificar'} | ${celda(e.justificaciones[a.id])} | ${ev} |`);
  }
  L.push('', '## Nivel alcanzado', '', `**Nivel ${nivel}: ${NIVELES[nivel].nombre}**`, razon ? `\n${razon}.` : '');
  const bs = brechas(e.ratings);
  L.push('', '## Brechas y acciones de mejora', '');
  if (!bs.length) L.push('Todos los atributos están en F.');
  else {
    L.push('| PA | De | A | Acción | Responsable | Esfuerzo | Impacto |', '|---|---|---|---|---|---|---|');
    for (const b of bs) { const a = accionDe(b.id, e.acciones[b.id]); L.push(`| ${b.id} | ${b.actual || '–'} | F | ${celda(a.accion)} | ${a.rol} | ${a.esfuerzo} | ${a.impacto} |`); }
  }
  const ju = e.cmmi?.juicios || {};
  if (Object.keys(ju).length) {
    const nd = nivelDeclarado(ju);
    L.push('', '## Referencia CMMI', '', `Nivel declarado: **${nd}** (${equivalenteCmmi(nd).nombre}). Equivalencia aproximada: ISO/IEC 33020 mide la capacidad de un proceso y CMMI la madurez de la organización.`, '', '| Nivel | Valoración | Justificación |', '|---|---|---|');
    for (const n of NIVELES_CMMI) L.push(`| ${n.nivel} ${n.nombre} | ${ju[n.nivel]?.est || 'sin valorar'} | ${celda(ju[n.nivel]?.just)} |`);
  }
  L.push('', '---', '', `_${AVISO}_`, '');
  return L.join('\n');
}

const pc = (v) => (v === null || v === undefined ? 'sin datos' : Math.round(v) + ' %');
/** Informe propio de la actividad CMMI. a: resultado de analizar(); textos: { clave: texto de evidencia }. */
export function construirMarkdownCmmi(e, a, textos = {}) {
  const ju = e.cmmi?.juicios || {}, nd = nivelDeclarado(ju);
  const L = ['# Autoevaluación CMMI: Verificación (pruebas)', '', 'Universidad Americana (UAM) · Ingeniería de Software II · Actividad de aplicación: CMMI', ''];
  L.push(`- Pareja: ${[e.pareja.a, e.pareja.b].filter(Boolean).join(' y ') || 'sin registrar'}`, `- Fecha: ${e.fecha}`, `- Proceso delimitado: ${PROCESO.nombre} (${PROCESO.alcance})`);
  L.push(`- Áreas incluidas: ${AREAS.filter((x) => e.cmmi?.alcance?.[x.id] !== false).map((x) => x.nombre).join(', ')}`, '');
  L.push('## Resultado', '', `- Nivel declarado: **${nd}** (${equivalenteCmmi(nd).nombre})`, `- Nivel sugerido por los datos: **${a.sugerido}**`, `- Cobertura de evidencia: ${pc(a.global)} (documentos ${pc(a.doc)}, práctica ${pc(a.prac)})`);
  if (a.soloDocumentos) L.push('- Aviso: hay más documentos que práctica; un nivel no se asigna solo por tener documentos o herramientas.');
  L.push('', '## 1. Guía y evidencia', '', '| Nivel | Área | Pregunta | Tipo | Fuente | Valor | Evidencia |', '|---|---|---|---|---|---|---|');
  for (const x of a.preguntas) L.push(`| ${x.nivel} | ${AREAS.find((r) => r.id === x.area).nombre} | ${x.texto} | ${x.tipo} | ${x.fuente} | ${pc(x.pct)} | ${celda(textos[x.clave])} |`);
  L.push('', '## 2. Nivel y justificación', '', '| Nivel | Cobertura | Valoración | Justificación |', '|---|---|---|---|');
  for (const n of NIVELES_CMMI) L.push(`| ${n.nivel} ${n.nombre} | ${pc(a.porNivel[n.nivel].cob)} | ${ju[n.nivel]?.est || 'sin valorar'} | ${celda(ju[n.nivel]?.just)} |`);
  L.push('', '## 3. Fortalezas', '');
  L.push(...(a.fortalezas.length ? a.fortalezas.map((x) => `- ${x.texto} (${pc(x.pct)})`) : ['- Sin datos suficientes.']));
  L.push('', '## 4. Brechas y acciones de mejora', '');
  L.push(...(a.brechas.length ? a.brechas.map((x) => `- Nivel ${x.nivel}, ${x.texto} (${pc(x.pct)}): ${x.mejora}`) : ['- Sin brechas visibles.']));
  L.push('', '---', '', `_${AVISO}_`, '');
  return L.join('\n');
}
