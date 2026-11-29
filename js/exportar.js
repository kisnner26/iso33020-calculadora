// Exportación del informe a Markdown. Funciones puras, sin DOM.
import { ATRIBUTOS, ESCALA, NIVELES, PROCESO, RESULTADOS } from './modelo.js';
import { nivelAlcanzado, brechas } from './calculo.js';
import { accionDe } from './acciones.js';
import { NIVELES_CMMI, nivelDeclarado } from './cmmi.js';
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
