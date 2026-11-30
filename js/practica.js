// Práctica de la semana 15: dashboard de KPI del proceso de desarrollo.
// 1) herramienta investigada y configurada, 2) aspectos de ISO/IEC 25010 que requieren KPI, 3) aspectos del proceso de ingeniería de software que requieren KPI.
import { KPIS, fmt } from './mejora.js';

/* ---------- 1. Herramientas investigadas ---------- */
export const CRITERIOS_HERR = [
  { id: 'costo', nombre: 'Costo' }, { id: 'github', nombre: 'Datos de GitHub' }, { id: 'clickup', nombre: 'Datos de ClickUp' },
  { id: 'servidor', nombre: 'Sin servidor propio' }, { id: 'personaliza', nombre: 'Personalización' }, { id: 'facil', nombre: 'Facilidad de uso' },
];
/** Puntaje 1 (débil) a 5 (fuerte) por criterio. Valoración del equipo a partir de la documentación de cada herramienta. */
export const HERRAMIENTAS = [
  { id: 'propia', nombre: 'Dashboard propio (esta aplicación)', tipo: 'Aplicación web a medida', p: { costo: 5, github: 5, clickup: 5, servidor: 5, personaliza: 5, facil: 4 }, nota: 'Lee la API de GitHub y de ClickUp, calcula KPI con metas y semáforo, guarda historial y se publica en GitHub Pages.' },
  { id: 'grafana', nombre: 'Grafana', tipo: 'Código abierto', p: { costo: 4, github: 4, clickup: 2, servidor: 2, personaliza: 5, facil: 3 }, nota: 'Muy potente para series de tiempo; requiere servidor o Grafana Cloud y un plugin o fuente JSON para ClickUp.' },
  { id: 'powerbi', nombre: 'Microsoft Power BI', tipo: 'Licencia gratuita de escritorio', p: { costo: 3, github: 3, clickup: 3, servidor: 3, personaliza: 4, facil: 3 }, nota: 'Buenos informes; el cliente completo es de Windows y los datos se traen con conectores o consultas a las API.' },
  { id: 'metabase', nombre: 'Metabase', tipo: 'Código abierto', p: { costo: 4, github: 2, clickup: 2, servidor: 2, personaliza: 3, facil: 4 }, nota: 'Preguntas y gráficos sencillos sobre una base de datos; hay que cargar antes los datos de GitHub y ClickUp.' },
  { id: 'clickupdash', nombre: 'ClickUp Dashboards', tipo: 'Integrado en ClickUp', p: { costo: 3, github: 2, clickup: 5, servidor: 5, personaliza: 3, facil: 5 }, nota: 'Tarjetas listas sobre las tareas; casi no ve el código ni el CI, y los planes gratuitos limitan las tarjetas.' },
  { id: 'githubins', nombre: 'GitHub Insights y Projects', tipo: 'Integrado en GitHub', p: { costo: 5, github: 5, clickup: 1, servidor: 5, personaliza: 2, facil: 4 }, nota: 'Métricas nativas de PR, issues y Actions; no incluye las tareas de ClickUp.' },
  { id: 'sonar', nombre: 'SonarQube', tipo: 'Calidad de código', p: { costo: 3, github: 4, clickup: 1, servidor: 1, personaliza: 3, facil: 3 }, nota: 'Mide mantenibilidad y seguridad del código; no cubre los KPI de proceso.' },
];
export const puntaje = (h) => Object.values(h.p).reduce((a, b) => a + b, 0);

/** Pasos de configuración del dashboard, con su estado real. ctx: { github, clickup, kpis, historial } */
export function pasosConfiguracion({ github, clickup, kpis, historial }) {
  const medidos = kpis.filter((k) => k.valor !== null && k.valor !== undefined).length;
  return [
    { t: 'Fuente de datos GitHub conectada', d: github?.ci ? `${github.ci.total} runs de CI y ${github.pr?.abiertos ?? 0} PR abiertos leídos` : 'Sin datos todavía', ok: !!github?.ci },
    { t: 'Fuente de datos ClickUp conectada', d: clickup?.resumen ? `${clickup.resumen.total} tareas leídas, sin nombres de personas` : 'Sin datos todavía', ok: !!clickup?.resumen },
    { t: 'KPI definidos a partir de ISO/IEC 25010', d: `${kpis.length} KPI con fórmula, fuente y característica`, ok: kpis.length >= 8 },
    { t: 'Metas y semáforo configurados', d: `${medidos} KPI con valor medido frente a su meta`, ok: medidos >= 6 },
    { t: 'Historial de mediciones activo', d: `${historial?.length || 0} medición(es) guardada(s), una por día`, ok: (historial?.length || 0) >= 1 },
    { t: 'Actualización automática', d: 'Los datos se refrescan solos: GitHub desde el navegador y ClickUp cada 15 minutos con una Action', ok: true },
    { t: 'Dashboard publicado', d: 'Disponible en GitHub Pages y como aplicación de escritorio', ok: true },
  ];
}

/* ---------- 2. ISO/IEC 25010 ---------- */
/** Subcaracterísticas de cada característica y KPI propuestos que todavía no se miden con las fuentes actuales. */
export const ISO25010 = [
  { car: 'Idoneidad funcional', subs: ['Completitud funcional', 'Corrección funcional', 'Pertinencia funcional'], requiere: 'Que el producto haga lo que el usuario necesita y lo haga bien.',
    propuestos: [{ nombre: 'Requisitos cubiertos por pruebas', unidad: '%', mejor: 'mayor', meta: 90, fuente: 'docs/pruebas + ClickUp', formula: 'requisitos con al menos una prueba / requisitos totales × 100' }] },
  { car: 'Eficiencia de desempeño', subs: ['Comportamiento temporal', 'Utilización de recursos', 'Capacidad'], requiere: 'Tiempos de respuesta y consumo aceptables bajo carga.',
    propuestos: [{ nombre: 'Tiempo de respuesta p95', unidad: 'ms', mejor: 'menor', meta: 500, fuente: 'Pruebas de carga', formula: 'percentil 95 del tiempo de respuesta de la API' }] },
  { car: 'Compatibilidad', subs: ['Coexistencia', 'Interoperabilidad'], requiere: 'Que funcione con otros sistemas, navegadores y dispositivos.',
    propuestos: [{ nombre: 'Navegadores probados', unidad: '%', mejor: 'mayor', meta: 100, fuente: 'Matriz de pruebas', formula: 'navegadores objetivo con pruebas aprobadas / navegadores objetivo × 100' }] },
  { car: 'Capacidad de interacción', subs: ['Reconocibilidad de la idoneidad', 'Facilidad de aprendizaje', 'Operabilidad', 'Protección ante errores del usuario', 'Accesibilidad'], requiere: 'Que las personas lo entiendan y lo usen sin cometer errores.',
    propuestos: [{ nombre: 'Errores de validación por envío', unidad: 'DPMO', mejor: 'menor', meta: 6210, fuente: 'Registros del formulario', formula: 'DPMO de la calculadora Six Sigma (nivel 4σ o mejor)' }] },
  { car: 'Fiabilidad', subs: ['Madurez', 'Disponibilidad', 'Tolerancia a fallos', 'Capacidad de recuperación'], requiere: 'Que no falle y que se recupere rápido cuando falla.',
    propuestos: [{ nombre: 'Tiempo medio de recuperación (MTTR)', unidad: 'h', mejor: 'menor', meta: 24, fuente: 'ClickUp (lista Bugs)', formula: 'promedio de horas entre abrir y cerrar un bug' }] },
  { car: 'Seguridad', subs: ['Confidencialidad', 'Integridad', 'No repudio', 'Responsabilidad', 'Autenticidad', 'Resistencia'], requiere: 'Proteger los datos y evitar accesos no autorizados.',
    propuestos: [{ nombre: 'Vulnerabilidades abiertas en dependencias', unidad: '', mejor: 'menor', meta: 0, fuente: 'GitHub Dependabot', formula: 'alertas de seguridad abiertas' }] },
  { car: 'Mantenibilidad', subs: ['Modularidad', 'Reusabilidad', 'Analizabilidad', 'Modificabilidad', 'Capacidad de ser probado'], requiere: 'Que el código se pueda entender, cambiar y probar con poco riesgo.',
    propuestos: [{ nombre: 'Cobertura de pruebas', unidad: '%', mejor: 'mayor', meta: 70, fuente: 'Informe de cobertura del CI', formula: 'líneas ejecutadas por las pruebas / líneas totales × 100' }] },
  { car: 'Flexibilidad', subs: ['Adaptabilidad', 'Instalabilidad', 'Reemplazabilidad', 'Escalabilidad'], requiere: 'Que se pueda instalar, adaptar y desplegar en otros entornos.',
    propuestos: [{ nombre: 'Despliegues exitosos', unidad: '%', mejor: 'mayor', meta: 95, fuente: 'GitHub Actions (deploy)', formula: 'despliegues sin fallo / despliegues totales × 100' }] },
];

/** Por característica: KPI que ya están en el dashboard y KPI propuestos. */
export function coberturaIso(kpis) {
  return ISO25010.map((c) => {
    const activos = kpis.filter((k) => k.car === c.car && k.estado !== undefined);
    return { ...c, activos, cubierta: activos.length > 0 };
  });
}

/* ---------- 3. Proceso de ingeniería de software ---------- */
/** Etapas del proceso, qué KPI las vigilan (ids del dashboard) y cuáles conviene agregar. */
export const PROCESO_SW = [
  { etapa: 'Requisitos', pregunta: '¿Los requisitos están claros, estables y trazables?', ids: [], propuesto: [{ nombre: 'Historias con criterios de aceptación', unidad: '%', mejor: 'mayor', meta: 90, formula: 'historias con criterios / historias totales × 100', fuente: 'ClickUp' }, { nombre: 'Cambios de requisitos por sprint', unidad: '', mejor: 'menor', meta: 3, formula: 'requisitos modificados después de planificar', fuente: 'ClickUp' }] },
  { etapa: 'Diseño', pregunta: '¿El diseño está documentado y actualizado?', ids: [], propuesto: [{ nombre: 'Diagramas actualizados', unidad: '%', mejor: 'mayor', meta: 80, formula: 'diagramas revisados en el sprint / diagramas totales × 100', fuente: 'Repositorio' }] },
  { etapa: 'Construcción', pregunta: '¿Los cambios se integran rápido y con revisión?', ids: ['pr-revision', 'pr-ciclo', 'pr-abiertos'], propuesto: [{ nombre: 'Tamaño medio de un PR', unidad: 'líneas', mejor: 'menor', meta: 400, formula: 'líneas cambiadas por pull request', fuente: 'GitHub' }] },
  { etapa: 'Pruebas', pregunta: '¿Se verifica el producto antes de entregarlo?', ids: ['pr-testing', 'docs-pruebas', 'tareas-pruebas'], propuesto: [{ nombre: 'Densidad de defectos (DPMO)', unidad: 'DPMO', mejor: 'menor', meta: 6210, formula: 'defectos × 1.000.000 / (unidades × oportunidades)', fuente: 'Calculadora Six Sigma' }] },
  { etapa: 'Integración y entrega', pregunta: '¿La integración continua es confiable y rápida?', ids: ['ci-exito', 'ci-dur'], propuesto: [{ nombre: 'Frecuencia de despliegue', unidad: 'por semana', mejor: 'mayor', meta: 3, formula: 'despliegues a producción por semana', fuente: 'GitHub Actions' }] },
  { etapa: 'Gestión del proyecto', pregunta: '¿El trabajo avanza, tiene responsable y fecha?', ids: ['tareas-cierre', 'tareas-vencidas', 'tareas-bloqueadas', 'tiempo-cierre', 'asignadas'], propuesto: [{ nombre: 'Velocidad por sprint', unidad: 'tareas', mejor: 'mayor', meta: 40, formula: 'tareas cerradas por sprint', fuente: 'ClickUp' }] },
  { etapa: 'Mantenimiento y mejora', pregunta: '¿Los defectos se cierran y el proceso mejora?', ids: ['bugs', 'bugs-clickup', 'nivel-iso'], propuesto: [{ nombre: 'Ciclos PDCA/DMAIC completados', unidad: '', mejor: 'mayor', meta: 1, formula: 'ciclos con lista de cotejo al 100 % por sprint', fuente: 'Pestaña Mejora' }] },
];

export function coberturaProceso(kpis) {
  return PROCESO_SW.map((e) => ({ ...e, activos: e.ids.map((id) => kpis.find((k) => k.id === id)).filter(Boolean) }));
}

/** KPI que se pueden pasar al dashboard con un clic (los propuestos de ISO y del proceso). */
export const propuestosTodos = () => [
  ...ISO25010.flatMap((c) => c.propuestos.map((p) => ({ ...p, car: c.car, origen: 'ISO/IEC 25010' }))),
  ...PROCESO_SW.flatMap((e) => e.propuesto.map((p) => ({ ...p, car: 'Mantenibilidad', origen: e.etapa }))),
];

export const TAREAS_PRACTICA = [
  { id: 't1', texto: 'Investigar y configurar una herramienta para el dashboard de KPI del proceso de desarrollo' },
  { id: 't2', texto: 'Identificar aspectos de calidad (ISO/IEC 25010) que podrían requerir KPI en el dashboard' },
  { id: 't3', texto: 'Identificar aspectos del proceso de ingeniería de software que podrían requerir KPI en el dashboard' },
];

/* ---------- Exportación ---------- */
const celda = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
export function construirMarkdownPractica(e, kpis, ctx, aviso = '') {
  const p = e.mejora?.practica || {}, elegida = HERRAMIENTAS.find((h) => h.id === (p.herramienta || 'propia')) || HERRAMIENTAS[0];
  const L = ['# Práctica: dashboard de KPI del proceso de desarrollo de software', '', `- Pareja: ${[e.pareja?.a, e.pareja?.b].filter(Boolean).join(' y ') || 'sin registrar'}`, `- Fecha: ${e.fecha}`, ''];
  L.push('## 1. Herramienta investigada y configurada', '', '| Herramienta | Tipo | ' + CRITERIOS_HERR.map((c) => c.nombre).join(' | ') + ' | Total |', '|---|---|' + CRITERIOS_HERR.map(() => '---').join('|') + '|---|');
  for (const h of HERRAMIENTAS) L.push(`| ${h.nombre} | ${h.tipo} | ${CRITERIOS_HERR.map((c) => h.p[c.id]).join(' | ')} | ${puntaje(h)}/${CRITERIOS_HERR.length * 5} |`);
  L.push('', `**Herramienta elegida:** ${elegida.nombre}. ${elegida.nota}`, '', '**Configuración realizada**', '');
  for (const s of pasosConfiguracion({ ...ctx, kpis, historial: e.mejora?.historial })) L.push(`- [${s.ok ? 'x' : ' '}] ${s.t}: ${s.d}`);
  L.push('', '## 2. Aspectos de calidad (ISO/IEC 25010) que requieren KPI', '', '| Característica | Subcaracterísticas | KPI en el dashboard | KPI propuestos |', '|---|---|---|---|');
  for (const c of coberturaIso(kpis)) L.push(`| ${c.car} | ${c.subs.join(', ')} | ${c.activos.map((k) => `${k.nombre} (${fmt(k.valor, k.unidad)})`).join('; ') || '–'} | ${c.propuestos.map((x) => x.nombre).join('; ')} |`);
  L.push('', '## 3. Aspectos del proceso de ingeniería de software que requieren KPI', '', '| Etapa | Pregunta | KPI en el dashboard | KPI propuestos |', '|---|---|---|---|');
  for (const x of coberturaProceso(kpis)) L.push(`| ${x.etapa} | ${celda(x.pregunta)} | ${x.activos.map((k) => `${k.nombre} (${fmt(k.valor, k.unidad)})`).join('; ') || '–'} | ${x.propuesto.map((y) => y.nombre).join('; ')} |`);
  L.push('', '## Lista de cotejo', '', ...TAREAS_PRACTICA.map((t) => `- [${p.checks?.[t.id] ? 'x' : ' '}] ${t.texto}`));
  if (aviso) L.push('', '---', '', `_${aviso}_`);
  return L.join('\n') + '\n';
}
