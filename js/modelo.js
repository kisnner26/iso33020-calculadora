// Modelo ISO/IEC 33020 acotado al proceso de verificación (ISO/IEC/IEEE 12207:2017, 6.4.9).
export const ESCALA = [
  { letra: 'N', nombre: 'No logrado', desde: 0, hasta: 15, rango: '0 a 15 %' },
  { letra: 'P', nombre: 'Parcialmente logrado', desde: 15, hasta: 50, rango: '>15 a 50 %' },
  { letra: 'L', nombre: 'Ampliamente logrado', desde: 50, hasta: 85, rango: '>50 a 85 %' },
  { letra: 'F', nombre: 'Totalmente logrado', desde: 85, hasta: 100, rango: '>85 a 100 %' },
];

export const NIVELES = [
  { nivel: 0, nombre: 'Incompleto', atributos: [] },
  { nivel: 1, nombre: 'Realizado', atributos: ['1.1'] },
  { nivel: 2, nombre: 'Gestionado', atributos: ['2.1', '2.2'] },
  { nivel: 3, nombre: 'Establecido', atributos: ['3.1', '3.2'] },
  { nivel: 4, nombre: 'Predecible', atributos: ['4.1', '4.2'] },
  { nivel: 5, nombre: 'Innovador', atributos: ['5.1', '5.2'] },
];

export const PROCESO = {
  nombre: 'Verificación',
  norma: 'ISO/IEC/IEEE 12207:2017, 6.4.9',
  alcance: 'Pruebas del proyecto Nell16/sistema-evaluaciones',
  repo: 'Nell16/sistema-evaluaciones',
  proposito: 'Proveer evidencia objetiva de que el producto cumple los requisitos que se le especificaron.',
};

export const RESULTADOS = [
  { id: 'a', texto: 'Se identifican las restricciones de verificación.' },
  { id: 'b', texto: 'Se aplica una estrategia de verificación.' },
  { id: 'c', texto: 'Se identifican los elementos a verificar y sus criterios.' },
  { id: 'd', texto: 'Se verifica y se registran los resultados.' },
  { id: 'e', texto: 'Se reportan defectos y no conformidades.' },
  { id: 'f', texto: 'Se mantiene trazabilidad de los elementos verificados.' },
];

// fuente: github | clickup | repo-doc | manual. metrica: clave que resuelve evidencia.js.
const q = (texto, evidenciaEsperada, fuente, metrica) => ({ texto, evidenciaEsperada, fuente, metrica });

export const ATRIBUTOS = [
  { id: '1.1', nivel: 1, nombre: 'Realización del proceso', rol: 'testing', preguntas: [
    q('¿Cada PR que se fusiona en main pasó los jobs backend y frontend del CI?', 'Runs de ci.yml con ambos jobs en verde.', 'github', 'ci.tasa'),
    q('¿Existen casos de prueba escritos en docs/pruebas?', 'Archivos versionados en docs/pruebas.', 'repo-doc', 'repo.pruebas'),
    q('¿Se ejecutan pruebas en cada sprint y se obtiene un resultado?', 'Último run del CI y tareas de testing cerradas.', 'github', 'ci.ultimo'),
  ] },
  { id: '2.1', nivel: 2, nombre: 'Gestión de la realización', rol: 'integración', preguntas: [
    q('¿Las tareas de pruebas del sprint tienen responsable y fecha límite?', 'Porcentaje de tareas con fecha y asignado.', 'clickup', 'clickup.fecha'),
    q('¿Hay un rol de testing definido y estable?', 'docs/equipos/ROTACION.md describe el rol.', 'repo-doc', 'repo.rotacion'),
    q('¿Se detectan y atienden las tareas vencidas?', 'Tareas vencidas abiertas respecto del total.', 'clickup', 'clickup.vencidas'),
  ] },
  { id: '2.2', nivel: 2, nombre: 'Gestión de productos de trabajo', rol: 'documentación', preguntas: [
    q('¿Los PR requieren revisión y el check testing-ok antes de fusionar?', 'Reglas de rama y plantilla de PR.', 'github', 'pr.testingok'),
    q('¿Las evidencias de prueba se versionan?', 'Archivos en docs/evidencias.', 'repo-doc', 'repo.evidencias'),
    q('¿Los cambios a los productos de prueba tienen responsable de revisión?', 'Archivo CODEOWNERS.', 'repo-doc', 'repo.codeowners'),
  ] },
  { id: '3.1', nivel: 3, nombre: 'Definición del proceso', rol: 'documentación', preguntas: [
    q('¿Hay un flujo de verificación documentado y común a los equipos?', 'docs/equipos/FLUJO.md y CONTRIBUTING.md.', 'repo-doc', 'repo.flujo'),
    q('¿Existe una guía para agregar una prueba nueva?', 'docs/agregar-un-test.md.', 'repo-doc', 'repo.guiaTest'),
    q('¿El traspaso entre equipos está descrito?', 'docs/equipos/TRASPASO.md.', 'repo-doc', 'repo.traspaso'),
  ] },
  { id: '3.2', nivel: 3, nombre: 'Despliegue del proceso', rol: 'integración', preguntas: [
    q('¿Ese flujo se sigue de verdad en los últimos 20 PR?', 'Porcentaje de PR con revisión y checks.', 'github', 'pr.revision'),
    q('¿La plantilla de PR se usa y exige evidencia de pruebas?', 'Plantilla de PR presente y PR recientes que la cumplen.', 'repo-doc', 'repo.plantillaPr'),
    q('¿Los equipos respetan la rotación de roles?', 'Registro de rotación y autores de PR.', 'manual', null),
  ] },
  { id: '4.1', nivel: 4, nombre: 'Análisis cuantitativo', rol: 'testing', preguntas: [
    q('¿Se mide la tasa de fallo del CI?', 'La app la calcula en vivo; hay que decidir si alguien la usa.', 'github', 'ci.tasa'),
    q('¿Se mide el tiempo de ciclo de los bugs?', 'Tareas de la lista Bugs: tiempo abierto a cerrado.', 'clickup', 'clickup.bugs'),
    q('¿Esas mediciones se usan para decidir algo?', 'Acta o tarea que cite la métrica; si nadie la usa, P como máximo.', 'manual', null),
  ] },
  { id: '4.2', nivel: 4, nombre: 'Control cuantitativo', rol: 'testing', preguntas: [
    q('¿Hay metas numéricas para las pruebas (por ejemplo tasa de éxito del CI)?', 'Meta escrita y verificable.', 'manual', null),
    q('¿Se actúa cuando la métrica sale del rango?', 'Tareas o PR creados como respuesta a una desviación.', 'manual', null),
  ] },
  { id: '5.1', nivel: 5, nombre: 'Innovación del proceso', rol: 'desarrollo', preguntas: [
    q('¿Hay mejoras del proceso de pruebas propuestas y medidas?', 'Tareas de mejora con objetivo medible.', 'clickup', 'clickup.pruebas'),
    q('¿Se evalúan alternativas de herramienta o técnica de prueba?', 'Notas de decisión en el repo.', 'manual', null),
  ] },
  { id: '5.2', nivel: 5, nombre: 'Implementación de la innovación', rol: 'desarrollo', preguntas: [
    q('¿Las mejoras aprobadas se despliegan y se mide su efecto?', 'Comparación antes y después en métricas del CI.', 'manual', null),
    q('¿Se aprende de cada mejora y se documenta?', 'Registro de lecciones aprendidas.', 'manual', null),
  ] },
];

export const idsAtributos = ATRIBUTOS.map((a) => a.id);
export const atributo = (id) => ATRIBUTOS.find((a) => a.id === id);
export const letraInfo = (l) => ESCALA.find((e) => e.letra === l);

// Referencia aproximada con CMMI (modelo de madurez de la organización). No son equivalentes: sirve para ubicarse.
export const CMMI = [
  { iso: 0, nombre: 'Sin equivalente', nota: 'El proceso ni siquiera se realiza de forma completa.' },
  { iso: 1, nombre: 'Nivel 1 · Inicial', nota: 'Se hace, pero sin disciplina repetible.' },
  { iso: 2, nombre: 'Nivel 2 · Gestionado', nota: 'Se planifica, se asigna y se controla por proyecto.' },
  { iso: 3, nombre: 'Nivel 3 · Definido', nota: 'Hay un proceso estándar de la organización que se adapta.' },
  { iso: 4, nombre: 'Nivel 4 · Gestionado cuantitativamente', nota: 'Se decide con métricas y control estadístico.' },
  { iso: 5, nombre: 'Nivel 5 · En optimización', nota: 'Se mejora de forma continua y medida.' },
];
export const equivalenteCmmi = (nivelIso) => CMMI[Math.max(0, Math.min(5, nivelIso))];
