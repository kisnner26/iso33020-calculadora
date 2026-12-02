// Mejora continua: KPIs de calidad (ISO/IEC 25010), DPMO y nivel sigma, ciclos PDCA/DMAIC y plan SQA.
// Todo son funciones puras: la vista y los tests las usan sin tocar el DOM.

/* ---------- Six Sigma: DPMO y nivel sigma ---------- */

/** DPMO = defectos × 1.000.000 / (unidades × oportunidades por unidad). */
export function dpmo(defectos, unidades, oportunidades) {
  const d = +defectos, u = +unidades, o = +oportunidades;
  if (![d, u, o].every(Number.isFinite) || d < 0 || u <= 0 || o <= 0) return null;
  return (d * 1e6) / (u * o);
}

/** Inversa de la normal estándar (aproximación de Acklam, error < 1.2e-9). */
export function zInversa(p) {
  if (!(p > 0 && p < 1)) return p <= 0 ? -Infinity : Infinity;
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  const pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** Nivel sigma con el desplazamiento convencional de 1,5σ. */
export function nivelSigma(valorDpmo) {
  if (valorDpmo === null || valorDpmo === undefined || !Number.isFinite(valorDpmo)) return null;
  const p = 1 - Math.min(1e6, Math.max(0, valorDpmo)) / 1e6;
  if (p <= 0) return -Infinity;
  if (p >= 1) return 6;
  return zInversa(p) + 1.5;
}
export const rendimiento = (valorDpmo) => (valorDpmo === null ? null : 100 - valorDpmo / 1e4);

export const TABLA_SIGMA = [
  { s: 1, dpmo: 691462 }, { s: 2, dpmo: 308538 }, { s: 3, dpmo: 66807 }, { s: 4, dpmo: 6210 }, { s: 5, dpmo: 233 }, { s: 6, dpmo: 3.4 },
];

export const CASOS_DPMO = {
  form: { nombre: 'Errores de validación en formularios web', defectos: 42, unidades: 500, oportunidades: 6, unidad: 'envíos de formulario', oportunidad: 'campos validados por envío' },
  login: { nombre: 'Errores al iniciar sesión', defectos: 120, unidades: 3000, oportunidades: 3, unidad: 'intentos de inicio de sesión', oportunidad: 'pasos (usuario, contraseña, sesión)' },
};

/* ---------- KPIs de calidad (ISO/IEC 25010) ---------- */

export const CARACTERISTICAS = [
  'Idoneidad funcional', 'Eficiencia de desempeño', 'Compatibilidad', 'Capacidad de interacción', 'Fiabilidad', 'Seguridad', 'Mantenibilidad', 'Flexibilidad',
];

const num = (v) => (v === null || v === undefined || Number.isNaN(+v) ? null : +v);
/** Catálogo de KPIs medibles con los datos reales de GitHub y ClickUp. mejor: 'mayor' | 'menor'. */
export const KPIS = [
  { id: 'ci-exito', nombre: 'Éxito del CI', car: 'Fiabilidad', unidad: '%', mejor: 'mayor', meta: 85, fuente: 'GitHub', formula: 'runs verdes / runs válidos × 100', lee: (g) => num(g?.ci?.tasa), por: 'Si el CI falla seguido, la integración no es confiable.' },
  { id: 'ci-dur', nombre: 'Duración media del CI', car: 'Eficiencia de desempeño', unidad: 's', mejor: 'menor', meta: 300, fuente: 'GitHub', formula: 'promedio de duración de los runs', lee: (g) => num(g?.ci?.durMedia), por: 'Un CI lento retrasa la retroalimentación.' },
  { id: 'pr-testing', nombre: 'PR con testing-ok', car: 'Idoneidad funcional', unidad: '%', mejor: 'mayor', meta: 90, fuente: 'GitHub', formula: 'PR fusionados con etiqueta testing-ok / PR recientes × 100', lee: (g) => num(g?.pr?.testingOkPct), por: 'Mide cuántos cambios pasan por pruebas antes de fusionarse.' },
  { id: 'pr-revision', nombre: 'PR revisados', car: 'Mantenibilidad', unidad: '%', mejor: 'mayor', meta: 90, fuente: 'GitHub', formula: 'PR con al menos una revisión / PR recientes × 100', lee: (g) => num(g?.pr?.revisionPct), por: 'La revisión por pares reduce defectos y reparte conocimiento.' },
  { id: 'pr-ciclo', nombre: 'Tiempo de integración de PR', car: 'Mantenibilidad', unidad: 'h', mejor: 'menor', meta: 48, fuente: 'GitHub', formula: 'mediana de horas entre abrir y fusionar', lee: (g) => num(g?.pr?.medianaHoras), por: 'Cambios que tardan mucho en integrarse acumulan riesgo.' },
  { id: 'bugs', nombre: 'Bugs abiertos', car: 'Fiabilidad', unidad: '', mejor: 'menor', meta: 5, fuente: 'GitHub', formula: 'issues abiertos con etiqueta bug (sin contar pull requests)', lee: (g) => num(g?.bugs), por: 'Defectos conocidos que siguen sin resolverse.' },
  { id: 'docs-pruebas', nombre: 'Documentos de pruebas', car: 'Mantenibilidad', unidad: '', mejor: 'mayor', meta: 10, fuente: 'GitHub', formula: 'archivos en docs/pruebas', lee: (g) => num(g?.repo?.pruebas), por: 'Sin documentación, las pruebas no se pueden repetir ni mantener.' },
  { id: 'tareas-cierre', nombre: 'Tareas cerradas', car: 'Idoneidad funcional', unidad: '%', mejor: 'mayor', meta: 80, fuente: 'ClickUp', formula: 'tareas cerradas / tareas totales × 100', lee: (_g, c) => (c?.total ? (100 * c.cerradas) / c.total : null), por: 'Avance real del trabajo planificado.' },
  { id: 'tareas-vencidas', nombre: 'Tareas abiertas vencidas', car: 'Fiabilidad', unidad: '%', mejor: 'menor', meta: 10, fuente: 'ClickUp', formula: 'vencidas abiertas / abiertas × 100', lee: (_g, c) => (c?.abiertas ? (100 * c.vencidas_abiertas) / c.abiertas : c ? 0 : null), por: 'Trabajo que ya debió terminar y sigue abierto.' },
  { id: 'tareas-pruebas', nombre: 'Tareas de pruebas', car: 'Idoneidad funcional', unidad: '%', mejor: 'mayor', meta: 20, fuente: 'ClickUp', formula: 'tareas relacionadas con pruebas / totales × 100', lee: (_g, c) => (c?.total ? (100 * c.relacionadas_con_pruebas) / c.total : null), por: 'Esfuerzo dedicado a verificar el producto.' },
  { id: 'tareas-bloqueadas', nombre: 'Tareas bloqueadas', car: 'Fiabilidad', unidad: '%', mejor: 'menor', meta: 5, fuente: 'ClickUp', formula: 'tareas en estado blocked / totales × 100', lee: (_g, c) => (c?.total ? (100 * (c.por_estado?.blocked || 0)) / c.total : null), por: 'Trabajo detenido por dependencias o impedimentos.' },
  { id: 'tiempo-cierre', nombre: 'Tiempo medio de cierre', car: 'Eficiencia de desempeño', unidad: 'h', mejor: 'menor', meta: 168, fuente: 'ClickUp', formula: 'promedio de horas entre crear y cerrar una tarea', lee: (_g, c) => num(c?.tiempo_medio_cierre_h), por: 'Cuánto tarda una tarea en llegar a cerrada.' },
  { id: 'asignadas', nombre: 'Tareas con responsable', car: 'Mantenibilidad', unidad: '%', mejor: 'mayor', meta: 95, fuente: 'ClickUp', formula: 'tareas con asignado / totales × 100', lee: (_g, c) => num(c?.con_asignado_pct), por: 'Sin responsable nadie responde por la calidad de la tarea.' },
  { id: 'bugs-clickup', nombre: 'Bugs abiertos en ClickUp', car: 'Fiabilidad', unidad: '', mejor: 'menor', meta: 3, fuente: 'ClickUp', formula: 'tareas abiertas en la lista Bugs', lee: (_g, c) => { const l = Object.values(c?.listas || {}).find((x) => /bug/i.test(x.nombre)); return l ? l.abiertas : null; }, por: 'Defectos registrados que todavía no se cierran.' },
  { id: 'pr-abiertos', nombre: 'PR abiertos', car: 'Mantenibilidad', unidad: '', mejor: 'menor', meta: 10, fuente: 'GitHub', formula: 'pull requests abiertos ahora', lee: (g) => num(g?.pr?.abiertos), por: 'Muchos PR abiertos indican cuello de botella en la revisión.' },
  { id: 'nivel-iso', nombre: 'Nivel ISO/IEC 33020', car: 'Mantenibilidad', unidad: '', mejor: 'mayor', meta: 3, fuente: 'Calculadora', formula: 'nivel de capacidad alcanzado (0–5)', lee: (_g, _c, e) => e?.nivel ?? null, por: 'Madurez del proceso de verificación.' },
];

/** Estado de un KPI frente a su meta: verde cumple, ámbar a menos de 20 % de la meta, rojo peor, gris sin datos. */
export function estadoKpi(valor, meta, mejor) {
  if (valor === null || valor === undefined || meta === null || meta === undefined || Number.isNaN(+meta)) return 'sin';
  const m = +meta, v = +valor;
  if (mejor === 'menor') return v <= m ? 'ok' : v <= m * 1.2 ? 'alerta' : 'mal';
  return v >= m ? 'ok' : v >= m * 0.8 ? 'alerta' : 'mal';
}
/** Cumplimiento 0–100 respecto de la meta (para anillos y orden). */
export function cumplimiento(valor, meta, mejor) {
  if (valor === null || valor === undefined || !(+meta > 0)) return null;
  const r = mejor === 'menor' ? (+valor <= 0 ? 1 : +meta / +valor) : +valor / +meta;
  return Math.max(0, Math.min(100, r * 100));
}

/** Evalúa todos los KPIs (catálogo + propios). ctx: { g: datos GitHub, c: resumen ClickUp, e: { nivel } }; metas: { id: número }. */
export function medirKpis(ctx, metas = {}, propios = []) {
  const base = KPIS.map((k) => {
    const valor = k.lee(ctx.g, ctx.c, ctx.e), meta = num(metas[k.id]) ?? k.meta;
    return { ...k, valor, meta, estado: estadoKpi(valor, meta, k.mejor), cumple: cumplimiento(valor, meta, k.mejor), propio: false };
  });
  const extra = (propios || []).map((p) => {
    const valor = num(p.valor), meta = num(p.meta);
    return { id: p.id, nombre: p.nombre || 'KPI propio', car: p.car || 'Mantenibilidad', unidad: p.unidad || '', mejor: p.mejor === 'menor' ? 'menor' : 'mayor', meta, fuente: 'Manual', formula: p.formula || 'definido por el equipo', por: p.por || '', valor, estado: estadoKpi(valor, meta, p.mejor), cumple: cumplimiento(valor, meta, p.mejor), propio: true };
  });
  return [...base, ...extra];
}

export function resumenKpis(kpis) {
  const medidos = kpis.filter((k) => k.estado !== 'sin');
  const c = { ok: 0, alerta: 0, mal: 0, sin: kpis.length - medidos.length };
  for (const k of medidos) c[k.estado]++;
  const salud = medidos.length ? Math.round(medidos.reduce((s, k) => s + (k.cumple ?? 0), 0) / medidos.length) : null;
  const peores = [...medidos].filter((k) => k.estado !== 'ok').sort((a, b) => (a.cumple ?? 0) - (b.cumple ?? 0));
  return { ...c, salud, medidos: medidos.length, peores };
}

/** Formato de un valor con su unidad. */
export function fmt(v, unidad = '') {
  if (v === null || v === undefined || Number.isNaN(+v)) return 'sin datos';
  const n = Math.abs(+v) >= 100 || Number.isInteger(+v) ? Math.round(+v) : Math.round(+v * 10) / 10;
  return unidad === '%' ? `${n} %` : unidad ? `${n} ${unidad}` : String(n);
}

/** Tendencia entre las dos últimas mediciones: 'mejora' | 'empeora' | 'igual' | null. */
export function tendencia(serie, mejor) {
  const v = (serie || []).filter((x) => x !== null && x !== undefined);
  if (v.length < 2) return null;
  const d = v[v.length - 1] - v[v.length - 2];
  if (Math.abs(d) < 1e-9) return 'igual';
  return (mejor === 'menor' ? d < 0 : d > 0) ? 'mejora' : 'empeora';
}

/** Añade una medición al historial: una por día (la del día se reemplaza), máximo 90. */
export function registrarMedicion(historial, kpis, fecha = new Date().toISOString().slice(0, 10)) {
  const v = Object.fromEntries(kpis.filter((k) => k.valor !== null && k.valor !== undefined).map((k) => [k.id, Math.round(k.valor * 100) / 100]));
  if (!Object.keys(v).length) return historial || [];
  const sin = (historial || []).filter((h) => h.f !== fecha);
  return [...sin, { f: fecha, v }].slice(-90);
}
export const serieDe = (historial, id) => (historial || []).map((h) => h.v?.[id] ?? null);

/** Resumen de ClickUp con las listas incluidas, listo para medirKpis. */
export const ctxClickUp = (datos) => (datos?.resumen ? { ...datos.resumen, listas: datos.listas || {} } : null);

/** Defectos y unidades para DPMO tomados de la lista Bugs de ClickUp: bugs registrados sobre el resto de tareas. */
export function dpmoDeClickUp(datos) {
  const l = Object.values(datos?.listas || {}).find((x) => /bug/i.test(x.nombre));
  const total = datos?.resumen?.total;
  if (!l || !total || total <= l.total) return null;
  return { defectos: l.total, unidades: total - l.total, oportunidades: 1 };
}
/** Racha del CI: últimos n runs como aciertos/fallos. */
export const rachaCi = (ci, n = 28) => (ci?.serie || []).slice(-n);
/** Tasa de éxito acumulada run a run (para la minigráfica del KPI de CI). */
export function tasaAcumulada(serie) { let ok = 0; return (serie || []).map((r, i) => { if (r.ok) ok++; return (100 * ok) / (i + 1); }); }

/** Línea base: valores de los KPI medidos en un momento, para compararlos después. */
export const lineaBase = (kpis, fecha = new Date().toISOString().slice(0, 10)) => ({ f: fecha, v: Object.fromEntries(kpis.filter((k) => k.valor !== null && k.valor !== undefined).map((k) => [k.id, Math.round(k.valor * 100) / 100])) });
/** Compara la línea base con la medición actual. */
export function compararBase(base, kpis) {
  if (!base?.v) return [];
  return kpis.filter((k) => base.v[k.id] !== undefined && k.valor !== null && k.valor !== undefined).map((k) => {
    const antes = base.v[k.id], d = k.valor - antes;
    const mejora = Math.abs(d) < 1e-9 ? 'igual' : (k.mejor === 'menor' ? d < 0 : d > 0) ? 'mejora' : 'empeora';
    return { id: k.id, nombre: k.nombre, unidad: k.unidad, antes, ahora: k.valor, delta: d, mejora };
  });
}

/* ---------- Ciclos PDCA y DMAIC ---------- */

export const CICLOS = {
  PDCA: {
    nombre: 'PDCA · Planificar, Hacer, Verificar, Actuar',
    fases: [
      { id: 'P', nombre: 'Plan', guia: 'Define el problema, mide la situación actual, fija la meta y la causa más probable.', lista: ['El problema está descrito con datos', 'Hay una meta medible', 'Se identificó la causa raíz', 'Hay un responsable y una fecha'] },
      { id: 'D', nombre: 'Do', guia: 'Aplica la mejora en pequeño (una prueba piloto) y registra lo que cambia.', lista: ['La acción está implementada en un alcance acotado', 'Se registró qué se hizo y cuándo', 'El equipo conoce el cambio'] },
      { id: 'C', nombre: 'Check', guia: 'Compara los resultados con la meta usando los mismos indicadores del plan.', lista: ['Se midió con el mismo KPI del plan', 'Se comparó antes y después', 'Se explicó cualquier desviación'] },
      { id: 'A', nombre: 'Act', guia: 'Si funcionó, estandarízalo; si no, ajusta el plan y vuelve a empezar el ciclo.', lista: ['La mejora quedó documentada como estándar', 'Se decidió si se extiende o se ajusta', 'Se definió el siguiente ciclo'] },
    ],
  },
  DMAIC: {
    nombre: 'DMAIC · Definir, Medir, Analizar, Mejorar, Controlar',
    fases: [
      { id: 'D', nombre: 'Define', guia: 'Describe el problema, el cliente afectado y el objetivo del proyecto.', lista: ['Problema y alcance definidos', 'Objetivo medible', 'Afectados identificados'] },
      { id: 'M', nombre: 'Measure', guia: 'Mide el desempeño actual: defectos, unidades y DPMO como línea base.', lista: ['Se recogieron defectos y unidades', 'Se calculó el DPMO y el nivel sigma', 'La medición es repetible'] },
      { id: 'A', nombre: 'Analyze', guia: 'Busca las causas raíz (Pareto, 5 porqués, diagrama de causa y efecto).', lista: ['Se listaron causas posibles', 'Se priorizaron con datos', 'Se confirmó la causa raíz'] },
      { id: 'I', nombre: 'Improve', guia: 'Diseña y prueba la solución sobre la causa raíz; verifica que reduce los defectos.', lista: ['Solución propuesta ligada a la causa', 'Prueba piloto realizada', 'El DPMO bajó frente a la línea base'] },
      { id: 'C', nombre: 'Control', guia: 'Asegura que la mejora se mantenga: monitoreo, responsables y plan de reacción.', lista: ['Hay un KPI de seguimiento', 'Hay un responsable del monitoreo', 'Existe un plan si el indicador empeora'] },
    ],
  },
};

export const CASOS_CICLO = {
  form: {
    nombre: 'Errores de validación en formularios web',
    texto: {
      P: 'Problema: muchos envíos del formulario fallan por validaciones. Meta: bajar los errores de validación a menos del 3 % de los envíos. Causa probable: mensajes poco claros y reglas distintas en cliente y servidor.',
      D: 'Se unifican las reglas de validación en un solo módulo, se mejoran los mensajes de error y se prueba en el formulario de registro durante una semana.',
      C: 'Se compara la tasa de errores antes y después con el mismo contador de envíos fallidos y se revisa el DPMO.',
      A: 'Si la tasa baja del 3 %, se aplica el módulo a todos los formularios y se documenta como estándar; si no, se revisan las reglas con más errores y se repite el ciclo.',
      Dm: 'Definir: los usuarios abandonan el formulario por errores de validación. Objetivo: reducir los errores un 50 %.',
      Mm: 'Medir: 42 envíos con error sobre 500, con 6 campos validados cada uno; DPMO base de 14.000 (nivel sigma cercano a 3,7).',
      Am: 'Analizar: el diagrama de Pareto muestra que correo, teléfono y fecha concentran la mayoría de los errores por formatos distintos entre cliente y servidor.',
      Im: 'Mejorar: una única función de validación compartida, máscaras de entrada y mensajes específicos por campo; prueba piloto en un formulario.',
      Cm: 'Controlar: el DPMO del formulario se mide cada sprint; si sube del umbral se abre una tarea en ClickUp y se revisa la regla afectada.',
    },
  },
  login: {
    nombre: 'Errores al iniciar sesión',
    texto: {
      P: 'Problema: los usuarios reciben errores al iniciar sesión. Meta: menos del 2 % de intentos fallidos por causas del sistema. Causa probable: expiración de sesión y mensajes de error ambiguos.',
      D: 'Se corrige el manejo de expiración de sesión, se agregan mensajes distintos para credenciales inválidas y sesión caducada, y se despliega a un grupo reducido.',
      C: 'Se compara la tasa de fallos de inicio de sesión del grupo piloto con la línea base y se revisan los registros del servidor.',
      A: 'Si el grupo piloto cumple la meta se despliega a todos; si no, se analiza el nuevo patrón de fallos y se planifica otro ciclo.',
      Dm: 'Definir: fallos de inicio de sesión que bloquean el acceso. Objetivo: reducir los fallos del sistema por debajo del 2 %.',
      Mm: 'Medir: 120 fallos sobre 3.000 intentos con 3 pasos cada uno; DPMO base de 13.333 (nivel sigma cercano a 3,7).',
      Am: 'Analizar: los registros indican que la mayoría de los fallos son sesiones caducadas y errores de red, no contraseñas incorrectas.',
      Im: 'Mejorar: renovar el token de sesión antes de que caduque, reintentos automáticos y mensajes claros.',
      Cm: 'Controlar: panel con la tasa de fallos por día y alerta cuando supere el 2 %; responsable asignado en el equipo.',
    },
  },
  ci: {
    nombre: 'Runs de CI fallidos (datos reales)',
    texto: {},
  },
};

/** Borrador del ciclo a partir del caso elegido y, si existe, de los KPI reales. */
export function borradorCiclo(metodo, caso, kpis = []) {
  const c = CASOS_CICLO[caso] || CASOS_CICLO.form;
  const fases = CICLOS[metodo].fases;
  const k = (id) => kpis.find((x) => x.id === id);
  if (caso === 'ci') {
    const ci = k('ci-exito'), peor = resumenKpis(kpis).peores[0];
    const base = ci?.valor != null ? `el éxito del CI es de ${fmt(ci.valor, '%')} frente a una meta de ${fmt(ci.meta, '%')}` : 'el CI falla con frecuencia';
    const t = {
      P: `Problema: ${base}. Meta: alcanzar la meta del KPI sin aumentar la duración del CI. Causa probable: pruebas inestables y ramas que se fusionan sin pasar el CI.`,
      D: 'Se corrigen las pruebas inestables, se exige el CI verde antes de fusionar y se acorta el pipeline cacheando dependencias.',
      C: 'Se mide el éxito del CI de las dos semanas siguientes con el mismo KPI y se compara con la línea base.',
      A: 'Si el KPI llega a la meta se deja como regla del repositorio; si no, se analizan los workflows que más fallan y se repite el ciclo.',
      Dm: `Definir: ${base}. Objetivo: llegar a la meta del KPI.`,
      Mm: `Medir: ${ci?.valor != null ? `éxito del CI ${fmt(ci.valor, '%')}; ` : ''}usa la calculadora de DPMO con runs fallidos sobre runs válidos como línea base.`,
      Am: 'Analizar: agrupar los runs fallidos por workflow y por causa (prueba inestable, dependencia, configuración) y priorizar con Pareto.',
      Im: 'Mejorar: estabilizar o aislar las pruebas con más fallos, reintentos controlados y verificación obligatoria antes de fusionar.',
      Cm: `Controlar: el KPI de éxito del CI se revisa cada semana${peor ? ` junto a «${peor.nombre}», hoy el KPI más débil` : ''}; si baja de la meta se abre una tarea.`,
    };
    return Object.fromEntries(fases.map((f) => [f.id, metodo === 'PDCA' ? t[f.id] : t[f.id + 'm']]));
  }
  return Object.fromEntries(fases.map((f) => [f.id, metodo === 'PDCA' ? c.texto[f.id] : c.texto[f.id + 'm']]));
}

export function avanceCiclo(metodo, ciclo) {
  const fases = CICLOS[metodo].fases;
  let hechos = 0, total = 0;
  for (const f of fases) {
    total += f.lista.length + 1;
    hechos += ((ciclo.lista?.[metodo]?.[f.id] || []).filter(Boolean).length);
    if ((ciclo.texto?.[metodo]?.[f.id] || '').trim().length >= 20) hechos++;
  }
  return total ? Math.round((100 * hechos) / total) : 0;
}

/* ---------- Plan de aseguramiento de calidad (SQA Plan) ---------- */

export const ESTANDARES = [
  { id: '25010', nombre: 'ISO/IEC 25010', uso: 'modelo de calidad del producto (características y subcaracterísticas)' },
  { id: '33020', nombre: 'ISO/IEC 33020', uso: 'evaluación de la capacidad de los procesos' },
  { id: 'cmmi', nombre: 'CMMI', uso: 'madurez de la organización y mejora de procesos' },
  { id: '12207', nombre: 'ISO/IEC/IEEE 12207', uso: 'procesos del ciclo de vida del software' },
  { id: '730', nombre: 'IEEE 730', uso: 'estructura de un plan de aseguramiento de calidad' },
  { id: 'pu', nombre: 'Proceso Unificado', uso: 'marco metodológico iterativo del proyecto' },
];

export const ACTIVIDADES_SQA = [
  { id: 'revisiones', texto: 'Revisión por pares de cada pull request antes de fusionar', cuando: 'cada cambio' },
  { id: 'ci', texto: 'Integración continua con pruebas automatizadas obligatorias', cuando: 'cada push' },
  { id: 'pruebas', texto: 'Pruebas de aceptación y regresión documentadas', cuando: 'cada sprint' },
  { id: 'kpis', texto: 'Medición y revisión de los KPI de calidad', cuando: 'semanal' },
  { id: 'auditoria', texto: 'Autoevaluación del proceso con ISO/IEC 33020 y CMMI', cuando: 'cada entrega' },
  { id: 'defectos', texto: 'Registro y seguimiento de defectos hasta su cierre', cuando: 'continuo' },
  { id: 'mejora', texto: 'Ciclo de mejora PDCA/DMAIC sobre el KPI más débil', cuando: 'cada sprint' },
];

export const FRECUENCIAS = ['cada cambio', 'cada push', 'diaria', 'semanal', 'cada sprint', 'cada entrega', 'continuo'];
export const SQA_PASOS = [
  { id: 'proposito', nombre: 'Propósito', corto: 'Objetivo y alcance' },
  { id: 'estandares', nombre: 'Estándares', corto: 'Marcos que se siguen' },
  { id: 'actividades', nombre: 'Actividades', corto: 'Qué se hace y quién' },
  { id: 'roles', nombre: 'Roles', corto: 'Responsables' },
  { id: 'metricas', nombre: 'Métricas', corto: 'KPI y puertas de calidad' },
  { id: 'riesgos', nombre: 'Riesgos', corto: 'Qué puede fallar' },
  { id: 'criterios', nombre: 'Aceptación', corto: 'Cuándo está listo' },
];
const MITIGACION = {
  'ci-exito': 'Estabilizar o aislar las pruebas que más fallan y exigir CI verde antes de fusionar.',
  'ci-dur': 'Cachear dependencias y paralelizar los trabajos del pipeline.',
  'pr-testing': 'Hacer obligatoria la etiqueta testing-ok en la plantilla de pull request.',
  'pr-revision': 'Exigir al menos una revisión por pares con CODEOWNERS.',
  'pr-ciclo': 'Acotar el tamaño de los cambios y asignar revisor al abrir el PR.',
  bugs: 'Priorizar el cierre de defectos abiertos en cada sprint.',
  'docs-pruebas': 'Documentar cada prueba nueva en docs/pruebas como parte de terminar la tarea.',
  'tareas-cierre': 'Revisar el tablero en cada daily y cerrar o replanificar lo atrasado.',
  'tareas-vencidas': 'Replanificar o cerrar las tareas vencidas y revisar fechas realistas.',
  'tareas-pruebas': 'Reservar capacidad de cada sprint para tareas de verificación.',
  'tareas-bloqueadas': 'Revisar impedimentos a diario y escalar los que superen dos días.',
  'tiempo-cierre': 'Dividir las tareas grandes y limitar el trabajo en curso.',
  asignadas: 'No pasar una tarea a En curso sin responsable.',
  'bugs-clickup': 'Triage semanal de la lista Bugs y asignación inmediata.',
  'pr-abiertos': 'Limitar PR abiertos por persona y revisar a diario.',
  'nivel-iso': 'Cerrar las brechas priorizadas de la autoevaluación ISO/IEC 33020.',
};

export const SQA_INICIAL = () => ({
  objetivo: '', alcance: '', criterios: '',
  estandares: ['25010', '33020', 'cmmi', 'pu'],
  actividades: ['revisiones', 'ci', 'pruebas', 'kpis', 'defectos', 'mejora'],
  extra: [], frec: {}, resp: {},
  kpis: ['ci-exito', 'pr-testing', 'pr-revision', 'bugs', 'tareas-vencidas'],
  riesgos: [],
  roles: { calidad: '', desarrollo: '', pruebas: '' },
});

/** Los riesgos antiguos eran un texto; ahora son una lista {t, m, n}. */
export function riesgosDe(q) {
  const r = q?.riesgos;
  if (Array.isArray(r)) return r;
  return typeof r === 'string' && r.trim() ? [{ t: r.trim(), m: '', n: 'medio' }] : [];
}
export const actividadesDe = (q) => [...ACTIVIDADES_SQA, ...(q?.extra || [])];
export const frecuenciaDe = (q, a) => q?.frec?.[a.id] || a.cuando;

/** Puertas de calidad: los KPI elegidos frente a su meta, con el estado de hoy. */
export function puertasSqa(q, kpis) {
  const lista = (q?.kpis || []).map((id) => kpis.find((k) => k.id === id)).filter(Boolean);
  const medidas = lista.filter((k) => k.estado !== 'sin');
  return { lista, ok: medidas.filter((k) => k.estado === 'ok').length, medidas: medidas.length, total: lista.length };
}

/** Qué secciones del plan están completas. */
export function completitudSqa(q = {}) {
  const t = (x, n) => String(x || '').trim().length >= n;
  const ok = {
    proposito: t(q.objetivo, 20) && t(q.alcance, 20),
    estandares: (q.estandares || []).length >= 2,
    actividades: (q.actividades || []).length + (q.extra || []).length >= 3,
    roles: !!(q.roles?.calidad && q.roles?.desarrollo && q.roles?.pruebas),
    metricas: (q.kpis || []).length >= 3,
    riesgos: riesgosDe(q).some((r) => t(r.t, 5) && t(r.m, 5)),
    criterios: t(q.criterios, 20),
  };
  const lista = SQA_PASOS.map((p) => ({ ...p, ok: !!ok[p.id] }));
  return { lista, hechas: lista.filter((x) => x.ok).length, pct: Math.round((100 * lista.filter((x) => x.ok).length) / lista.length) };
}

/** Borrador del SQA Plan con los datos de la evaluación, los KPI y el equipo real. */
export function borradorSqa(e, kpis, equipo = []) {
  const proyecto = 'sistema-evaluaciones';
  const peores = resumenKpis(kpis).peores;
  const [a, b] = [e?.pareja?.a, e?.pareja?.b];
  const otros = equipo.filter((n) => n && n !== a && n !== b);
  return {
    objetivo: `Asegurar que ${proyecto} cumple los criterios de calidad definidos (ISO/IEC 25010) mediante verificación continua, medición con KPI y ciclos de mejora.`,
    alcance: 'Proceso de verificación y pruebas del producto: pull requests, integración continua, pruebas documentadas y gestión de defectos.',
    criterios: 'Un cambio se acepta si pasa el CI, tiene revisión por pares, cuenta con evidencia de pruebas y no introduce defectos abiertos de severidad alta.',
    riesgos: peores.slice(0, 4).map((k) => ({ t: `${k.nombre}: ${fmt(k.valor, k.unidad)} frente a la meta ${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}.`, m: MITIGACION[k.id] || 'Abrir un ciclo PDCA sobre este indicador.', n: k.cumple !== null && k.cumple < 50 ? 'alto' : 'medio' })),
    kpis: [...new Set([...peores.slice(0, 3).map((k) => k.id), 'ci-exito', 'pr-testing', 'pr-revision', 'bugs', 'tareas-vencidas'])].slice(0, 6),
    roles: { calidad: a || otros[0] || '', desarrollo: b || otros[1] || '', pruebas: [a, b].filter(Boolean).join(' y ') || otros[2] || '' },
  };
}
export { MITIGACION };

/* ---------- Exportación ---------- */

const celda = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
export function construirMarkdownMejora(e, kpis, aviso = '') {
  const m = e.mejora || {}, L = [];
  const r = resumenKpis(kpis);
  L.push('# Mejora continua y monitoreo de calidad', '', `- Pareja: ${[e.pareja?.a, e.pareja?.b].filter(Boolean).join(' y ') || 'sin registrar'}`, `- Fecha: ${e.fecha}`, '');
  L.push('## 1. KPI de calidad (ISO/IEC 25010)', '', r.salud !== null ? `Salud general: **${r.salud} %** (${r.ok} en meta, ${r.alerta} en alerta, ${r.mal} fuera de meta, ${r.sin} sin datos).` : 'Aún sin datos medidos.', '');
  L.push('| KPI | Característica | Valor | Meta | Estado | Fórmula |', '|---|---|---|---|---|---|');
  const ET = { ok: 'En meta', alerta: 'Alerta', mal: 'Fuera de meta', sin: 'Sin datos' };
  for (const k of kpis) L.push(`| ${celda(k.nombre)} | ${k.car} | ${fmt(k.valor, k.unidad)} | ${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)} | ${ET[k.estado]} | ${celda(k.formula)} |`);
  const d = m.dpmo;
  if (d) {
    const v = dpmo(d.defectos, d.unidades, d.oportunidades), s = nivelSigma(v);
    L.push('', '## 2. DPMO y nivel sigma', '', `Caso: ${celda(d.caso || 'libre')}.`, '', `- Defectos: ${d.defectos}`, `- Unidades: ${d.unidades}`, `- Oportunidades por unidad: ${d.oportunidades}`,
      v === null ? '- Datos incompletos.' : `- DPMO = ${d.defectos} × 1.000.000 / (${d.unidades} × ${d.oportunidades}) = **${Math.round(v).toLocaleString('es')}**`, v === null ? '' : `- Nivel sigma ≈ **${s.toFixed(2)}** · rendimiento ${rendimiento(v).toFixed(2)} %`);
  }
  const c = m.ciclo;
  if (c?.metodo && CICLOS[c.metodo]) {
    L.push('', `## 3. Ciclo de mejora ${c.metodo}`, '', `Avance de la lista de cotejo: ${avanceCiclo(c.metodo, c)} %.`, '');
    for (const f of CICLOS[c.metodo].fases) L.push(`### ${f.id} · ${f.nombre}`, '', (c.texto?.[c.metodo]?.[f.id] || '_Sin completar_'), '');
    const cmp = compararBase(c.base, kpis);
    if (cmp.length) { L.push(`### Antes y después (línea base del ${c.base.f})`, '', '| KPI | Antes | Ahora | Cambio |', '|---|---|---|---|'); for (const x of cmp) L.push(`| ${celda(x.nombre)} | ${fmt(x.antes, x.unidad)} | ${fmt(x.ahora, x.unidad)} | ${x.mejora} |`); L.push(''); }
  }
  const q = m.sqa;
  if (q) {
    const est = ESTANDARES.filter((x) => q.estandares?.includes(x.id)), act = actividadesDe(q).filter((x) => (q.actividades || []).includes(x.id) || (q.extra || []).some((y) => y.id === x.id));
    const pu = puertasSqa(q, kpis), rs = riesgosDe(q), comp = completitudSqa(q);
    L.push('## 4. Plan de aseguramiento de calidad (SQA)', '', `Completitud del plan: ${comp.pct} %.`, '', '**Objetivo.** ' + (q.objetivo || '_Sin completar_'), '', '**Alcance.** ' + (q.alcance || '_Sin completar_'), '');
    L.push('**Estándares aplicables**', '', ...est.map((x) => `- ${x.nombre}: ${x.uso}`), '', '**Actividades de aseguramiento**', '', '| Actividad | Frecuencia | Responsable |', '|---|---|---|', ...act.map((x) => `| ${celda(x.texto)} | ${frecuenciaDe(q, x)} | ${celda(q.resp?.[x.id]) || 'por asignar'} |`), '');
    L.push('**Roles**', '', `- Responsable de calidad: ${q.roles?.calidad || 'por asignar'}`, `- Desarrollo: ${q.roles?.desarrollo || 'por asignar'}`, `- Pruebas: ${q.roles?.pruebas || 'por asignar'}`, '');
    L.push('**Métricas y puertas de calidad**', '', pu.total ? '| KPI | Valor hoy | Umbral | Estado |\n|---|---|---|---|' : '_Sin KPI elegidos_');
    for (const k of pu.lista) L.push(`| ${celda(k.nombre)} | ${fmt(k.valor, k.unidad)} | ${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)} | ${({ ok: 'En meta', alerta: 'Alerta', mal: 'Fuera de meta', sin: 'Sin datos' })[k.estado]} |`);
    L.push('', `**Criterios de aceptación.** ${q.criterios || '_Sin completar_'}`, '', '**Riesgos y mitigación**', '');
    if (rs.length) L.push('| Riesgo | Nivel | Mitigación |', '|---|---|---|', ...rs.map((r) => `| ${celda(r.t)} | ${r.n || 'medio'} | ${celda(r.m) || '_por definir_'} |`), '');
    else L.push('_Sin riesgos registrados_', '');
  }
  if (aviso) L.push('---', '', `_${aviso}_`, '');
  return L.join('\n');
}
