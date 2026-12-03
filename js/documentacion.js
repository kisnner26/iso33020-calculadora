// Documentación del dashboard de KPI: aspecto de calidad monitoreado, definición y medición de cada KPI, y cómo leer el tablero.
import { fmt } from './mejora.js';

/** Aspecto de calidad que el dashboard monitorea. */
export const ASPECTO = {
  nombre: 'Calidad del proceso de verificación y pruebas del proyecto «sistema-evaluaciones»',
  tipo: 'Calidad del proceso de desarrollo de software, con su efecto en la calidad del producto (ISO/IEC 25010)',
  definicion: 'Mide qué tan confiable, rápido y ordenado es el proceso con el que el equipo verifica cada cambio antes de entregarlo: integración continua, revisión de pull requests, pruebas documentadas, gestión de defectos y avance de las tareas.',
  incluye: [
    'Integración continua: el workflow ci.yml del repositorio Nell16/sistema-evaluaciones.',
    'Pull requests: revisión, etiqueta testing-ok, tiempo de integración y cantidad abiertos.',
    'Defectos: issues abiertos con etiqueta bug en GitHub y tareas abiertas de la lista Bugs en ClickUp.',
    'Documentación de pruebas: archivos en docs/pruebas del repositorio.',
    'Gestión del trabajo: las 6 listas de ClickUp de la carpeta «Desarrollo del producto» (sprints, backlog y bugs).',
    'Madurez del proceso: nivel de la autoevaluación ISO/IEC 33020.',
  ],
  excluye: [
    'Calidad en producción (disponibilidad, tiempos de respuesta, seguridad en ejecución): no se obtiene de las fuentes de datos usadas, GitHub y ClickUp.',
    'Calidad estática del código (complejidad, duplicación, deuda técnica): requeriría una herramienta como SonarQube, descrita como mejora futura.',
    'Experiencia de usuario (usabilidad, satisfacción): requiere encuestas o registros de uso que este dashboard no recoge.',
  ],
  importancia: [
    'Una entrega (Sprint 03) solo es confiable si cada cambio pasó por el CI y por revisión; si el CI falla seguido, los defectos llegan al producto.',
    'Medirlo con datos reales permite decidir con evidencia qué mejorar primero, en lugar de depender de la opinión del equipo.',
    'Es la base del ciclo de mejora continua: sin una línea base no se puede comprobar si un cambio de proceso funcionó.',
  ],
  objetivos: [
    'Saber si la integración continua es una puerta de calidad confiable (éxito y duración).',
    'Saber si los cambios se revisan y se prueban antes de fusionarse.',
    'Saber cuántos defectos siguen abiertos y si el trabajo avanza a tiempo.',
    'Saber cómo evoluciona cada indicador para comprobar que las mejoras funcionan.',
  ],
};

/** Documentación de cada KPI: definición, dato requerido, procedimiento y frecuencia de medición, criterio de interpretación. */
export const DOC_KPI = {
  'ci-exito': { def: 'Porcentaje de ejecuciones de la integración continua que terminan en éxito.', dato: 'Últimos 30 runs del workflow ci.yml, con conclusión success o failure.', proc: 'GitHub API: GET /actions/workflows/ci.yml/runs?per_page=30. Se descartan los runs en curso o cancelados. Tasa = runs verdes / (verdes + rojos) × 100.', frec: 'Cada 60 s desde el navegador; respaldo cada 15 min.', alto: 'Un valor alto indica que el CI es una puerta de calidad confiable.', bajo: 'Un valor bajo indica pruebas inestables o cambios que se fusionan sin pasar el CI.', porMeta: 'Un 85 % deja margen para fallos legítimos sin perder la confianza en el CI.' },
  'ci-dur': { def: 'Tiempo medio que tarda una ejecución de la integración continua.', dato: 'Hora de inicio y de fin de cada run válido del workflow ci.yml.', proc: 'Mismo endpoint de runs. Duración = updated_at − run_started_at de cada run; se promedian en segundos.', frec: 'Cada 60 s desde el navegador; respaldo cada 15 min.', alto: 'Un valor alto retrasa la retroalimentación del equipo.', bajo: 'Un valor bajo permite verificar cada cambio rápido.', porMeta: 'Cinco minutos es un tiempo que no interrumpe el flujo de trabajo.' },
  'pr-testing': { def: 'Porcentaje de pull requests recientes fusionados que llevan la etiqueta testing-ok.', dato: 'Etiquetas de los últimos 20 pull requests fusionados.', proc: 'GitHub API: GET /pulls?state=all&per_page=50. Se toman los 20 últimos con merged_at; PR con etiqueta testing-ok / 20 × 100.', frec: 'Cada 60 s desde el navegador; respaldo cada 15 min.', alto: 'La mayoría de los cambios pasó por pruebas antes de fusionarse.', bajo: 'Hay cambios que llegan a main sin evidencia de pruebas.', porMeta: 'El flujo del equipo exige testing-ok antes de fusionar; 90 % tolera excepciones justificadas.' },
  'pr-revision': { def: 'Porcentaje de pull requests recientes fusionados que tuvieron al menos una revisión.', dato: 'Número de revisiones de cada uno de los últimos 20 pull requests fusionados.', proc: 'GitHub API: GET /pulls/{n}/reviews para cada PR. PR con al menos una revisión / 20 × 100.', frec: 'Cada 60 s desde el navegador; respaldo cada 15 min.', alto: 'La revisión por pares es una práctica habitual.', bajo: 'Se fusionan cambios sin que otra persona los revise.', porMeta: 'La revisión por pares reduce defectos; 90 % admite cambios triviales.' },
  'pr-ciclo': { def: 'Tiempo típico entre abrir un pull request y fusionarlo.', dato: 'Fechas created_at y merged_at de los pull requests fusionados.', proc: 'GitHub API: GET /pulls?state=all&per_page=50. Mediana en horas de (merged_at − created_at).', frec: 'Cada 60 s desde el navegador; respaldo cada 15 min.', alto: 'Los cambios se acumulan y aumentan el riesgo de conflictos.', bajo: 'La integración es ágil, aunque un valor casi nulo puede indicar poca revisión.', porMeta: 'Dos días es un plazo razonable de revisión y corrección dentro de un sprint.' },
  bugs: { def: 'Cantidad de defectos conocidos que siguen abiertos en GitHub.', dato: 'Issues abiertos con la etiqueta bug, sin contar pull requests.', proc: 'GitHub API: GET /issues?labels=bug&state=open&per_page=100. Conteo de los que no tienen pull_request.', frec: 'Cada 60 s desde el navegador; respaldo cada 15 min.', alto: 'Hay defectos acumulados sin resolver.', bajo: 'Los defectos conocidos se cierran con rapidez.', porMeta: 'Hasta cinco defectos abiertos es manejable dentro de un sprint.' },
  'docs-pruebas': { def: 'Cantidad de documentos de pruebas que existen en el repositorio.', dato: 'Árbol de archivos de la rama main.', proc: 'GitHub API: GET /git/trees/main?recursive=1. Conteo de archivos cuya ruta empieza con docs/pruebas/.', frec: 'Cada 60 s desde el navegador; respaldo cada 15 min.', alto: 'Las pruebas están documentadas y se pueden repetir.', bajo: 'Las pruebas dependen de la memoria de quien las hizo.', porMeta: 'Diez documentos cubren los módulos principales del producto.' },
  'tareas-cierre': { def: 'Porcentaje de las tareas planificadas que ya están cerradas.', dato: 'Estado de todas las tareas de las 6 listas de ClickUp.', proc: 'ClickUp API: GET /list/{id}/task?include_closed=true en cada lista. Cerrada = estado de tipo closed o con nombre completed, closed o done. Cerradas / total × 100.', frec: 'Cada 15 min (Action de GitHub); el navegador relee el resultado cada 2 min.', alto: 'El trabajo planificado avanza.', bajo: 'Se acumula trabajo sin terminar.', porMeta: 'Un 80 % es lo esperado cerca de una entrega.' },
  'tareas-vencidas': { def: 'Porcentaje de las tareas abiertas cuya fecha límite ya pasó.', dato: 'Estado y fecha límite de las tareas de las 6 listas.', proc: 'ClickUp API (mismo conteo). Tareas abiertas con due_date anterior a hoy / tareas abiertas × 100.', frec: 'Cada 15 min (Action de GitHub); el navegador relee cada 2 min.', alto: 'Hay trabajo atrasado o fechas poco realistas.', bajo: 'El equipo cumple o replanifica a tiempo.', porMeta: 'Un 10 % tolera retrasos puntuales sin perder el control.' },
  'tareas-pruebas': { def: 'Porcentaje de tareas dedicadas a verificar el producto.', dato: 'Nombre de las tareas de las 6 listas.', proc: 'ClickUp API (mismo conteo). Tareas cuyo nombre contiene test, prueba, qa o bug / total × 100. Solo se guarda el número, nunca el título.', frec: 'Cada 15 min (Action de GitHub); el navegador relee cada 2 min.', alto: 'Se dedica esfuerzo real a verificar.', bajo: 'La verificación recibe poca atención.', porMeta: 'Una quinta parte del trabajo en verificación es una referencia habitual.' },
  'tareas-bloqueadas': { def: 'Porcentaje de tareas detenidas por un impedimento.', dato: 'Estado de las tareas de las 6 listas.', proc: 'ClickUp API (mismo conteo). Tareas en estado blocked / total × 100.', frec: 'Cada 15 min (Action de GitHub); el navegador relee cada 2 min.', alto: 'Hay dependencias o impedimentos sin resolver.', bajo: 'El flujo de trabajo no se detiene.', porMeta: 'Un 5 % absorbe impedimentos normales de un sprint.' },
  'tiempo-cierre': { def: 'Tiempo medio que tarda una tarea desde que se crea hasta que se cierra.', dato: 'Fechas de creación y de cierre de las tareas cerradas.', proc: 'ClickUp API (mismo conteo). Promedio en horas de (fecha de cierre − fecha de creación) de las tareas cerradas.', frec: 'Cada 15 min (Action de GitHub); el navegador relee cada 2 min.', alto: 'Las tareas son grandes o se estancan.', bajo: 'Las tareas fluyen con rapidez.', porMeta: 'Una semana (168 h) es el plazo máximo cómodo de un sprint.' },
  asignadas: { def: 'Porcentaje de tareas que tienen un responsable.', dato: 'Asignados de las tareas de las 6 listas.', proc: 'ClickUp API (mismo conteo). Tareas con al menos un asignado / total × 100. No se guardan nombres.', frec: 'Cada 15 min (Action de GitHub); el navegador relee cada 2 min.', alto: 'Cada tarea tiene alguien que responde por ella.', bajo: 'Hay trabajo sin responsable.', porMeta: 'Casi todas las tareas deben tener responsable; 95 % deja margen para el backlog.' },
  'bugs-clickup': { def: 'Cantidad de defectos registrados que siguen abiertos en ClickUp.', dato: 'Tareas abiertas de la lista Bugs.', proc: 'ClickUp API: GET /list/{id}/task de la lista Bugs. Conteo de tareas abiertas.', frec: 'Cada 15 min (Action de GitHub); el navegador relee cada 2 min.', alto: 'Hay defectos registrados sin cerrar.', bajo: 'Los defectos se atienden pronto.', porMeta: 'Hasta tres defectos abiertos permite atenderlos en el mismo sprint.' },
  'pr-abiertos': { def: 'Cantidad de pull requests abiertos en este momento.', dato: 'Estado de los últimos 50 pull requests.', proc: 'GitHub API: GET /pulls?state=all&per_page=50. Conteo de los que están en estado open.', frec: 'Cada 60 s desde el navegador; respaldo cada 15 min.', alto: 'La revisión es un cuello de botella.', bajo: 'Los cambios se revisan y se fusionan sin acumularse.', porMeta: 'Diez abiertos a la vez es lo que el equipo puede revisar sin demoras.' },
  'nivel-iso': { def: 'Nivel de capacidad (0 a 5) del proceso de verificación según ISO/IEC 33020.', dato: 'Calificación N, P, L o F de los 9 atributos de proceso.', proc: 'Calculadora ISO/IEC 33020 de este proyecto: el nivel k se alcanza si los atributos de k están en L o F y los de niveles inferiores en F.', frec: 'Cada vez que se califica un atributo.', alto: 'El proceso está gestionado y es repetible.', bajo: 'El proceso es informal o incompleto.', porMeta: 'El nivel 3 indica un proceso definido, que es el objetivo de la asignatura.' },
};

/** Estados del semáforo: criterio de interpretación según la meta vigente del KPI. */
export function criterioSemaforo(k) {
  const m = k.meta, u = k.unidad;
  if (m === null || m === undefined) return { ok: 'Sin meta definida.', alerta: '', mal: '' };
  if (k.mejor === 'menor') return { ok: `≤ ${fmt(m, u)}`, alerta: `> ${fmt(m, u)} y ≤ ${fmt(m * 1.2, u)}`, mal: `> ${fmt(m * 1.2, u)}` };
  return { ok: `≥ ${fmt(m, u)}`, alerta: `≥ ${fmt(m * 0.8, u)} y < ${fmt(m, u)}`, mal: `< ${fmt(m * 0.8, u)}` };
}

/** Elementos del dashboard: qué representa cada visualización y cómo interpretarla. */
export const VISUALIZACIONES = [
  { nombre: 'Salud general', que: 'Promedio del cumplimiento calculable de los KPI, de 0 a 100 %.', leer: 'Los contadores del resumen distinguen qué indicadores cumplen, cuáles se acercan y cuáles necesitan atención.' },
  { nombre: 'Visor del valor', que: 'El número grande es el valor actual del KPI, con su unidad.', leer: 'Compáralo con la meta que aparece debajo.' },
  { nombre: 'Semáforo', que: 'El punto de color y la etiqueta EN META, ALERTA o FUERA resumen el estado del KPI.', leer: 'Verde: cumple la meta. Ámbar: le falta hasta un 20 % para cumplirla. Rojo: está más lejos. Gris: falta el valor o la meta.' },
  { nombre: 'Meta editable', que: 'El umbral que el equipo se propone para ese KPI.', leer: 'Al cambiarla, el semáforo se recalcula al instante. El símbolo ≥ o ≤ indica si conviene un valor alto o bajo.' },
  { nombre: 'Minigráfica', que: 'Las mediciones diarias guardadas en este navegador, dentro del rango seleccionado.', leer: 'El texto de tendencia compara las dos últimas mediciones disponibles. En los KPI porcentuales, la diferencia se expresa en puntos porcentuales (pp).' },
  { nombre: 'Barra de cumplimiento', que: 'Qué proporción de la meta se ha alcanzado, de 0 a 100 %.', leer: 'Una barra llena significa meta cumplida; una corta, mucha distancia por recorrer.' },
  { nombre: 'Franja del CI', que: 'Un bloque por cada uno de los últimos 28 runs de la integración continua, verde si pasó y rojo si falló.', leer: 'Una racha roja indica un problema reciente; al pasar el cursor se ve la duración y al pulsar se abre el run.' },
  { nombre: 'Barra de estados de ClickUp', que: 'Cómo se reparten las tareas entre los estados del tablero.', leer: 'Un tramo grande de «in review» o «blocked» señala cuellos de botella.' },
  { nombre: 'Tabla por lista', que: 'Total, abiertas y tiempo de cierre de cada lista de ClickUp.', leer: 'La lista Bugs aparece resaltada porque concentra los defectos.' },
  { nombre: 'Calidad por característica', que: 'Promedio de cumplimiento de los KPI de cada característica de ISO/IEC 25010.', leer: 'Una barra baja señala qué característica del producto está más en riesgo; una vacía indica que no hay KPI que la vigile.' },
  { nombre: 'Qué mejorar primero', que: 'Hasta tres KPI que no alcanzan su meta, con prioridad para los que están fuera antes de los que están en alerta.', leer: 'Es la lista de prioridades para el siguiente ciclo de mejora.' },
];

/** Relaciones entre los elementos del dashboard (indicador → característica → decisión). */
export const RELACIONES = [
  { de: 'Éxito del CI, duración del CI, PR con testing-ok', a: 'Fiabilidad y eficiencia de desempeño', para: 'Decidir si se estabilizan las pruebas o se acelera el pipeline.' },
  { de: 'PR revisados, tiempo de integración, PR abiertos', a: 'Mantenibilidad', para: 'Decidir si hay que reforzar la revisión por pares.' },
  { de: 'Bugs abiertos (GitHub y ClickUp)', a: 'Fiabilidad', para: 'Decidir qué defectos se atienden en el siguiente sprint.' },
  { de: 'Tareas cerradas, vencidas, bloqueadas, tiempo de cierre, con responsable', a: 'Idoneidad funcional del proceso', para: 'Decidir si se replanifica el sprint.' },
  { de: 'Documentos y tareas de pruebas', a: 'Mantenibilidad (capacidad de ser probado)', para: 'Decidir cuánto esfuerzo dedicar a verificar.' },
  { de: 'Nivel ISO/IEC 33020', a: 'Madurez del proceso', para: 'Decidir qué atributo del proceso madurar para subir de nivel.' },
];
