// Tutorial de navegación: explica qué hace cada pestaña y cómo usarla.
import { ir } from '../main.js';
import { iconos } from './iconos.js';

const PASOS = [
  { id: null, icono: 'calculadora', t: 'Cómo está organizada', que: 'Una barra de teclas lleva a cada pestaña; todo se guarda solo en tu navegador.',
    como: ['Usa la barra para cambiar de pestaña, o <kbd>⌘1</kbd> a <kbd>⌘7</kbd>.', 'La pestañita junto a la barra la oculta o la mueve a izquierda, derecha, arriba o abajo.', 'El botón del rayo (o <b>Resolver todo paso por paso</b> en Proceso) activa el <b>piloto automático</b>: lee los datos, marca los resultados, califica los atributos, valora CMMI y deja un borrador que tú revisas; se puede deshacer.', '<kbd>⌘K</kbd> abre la paleta: busca cualquier cosa o escribe <kbd>pa 2.2 l</kbd> para calificar.', 'Abajo, las pastillas muestran si GitHub, ClickUp y el asistente están conectados.', '<kbd>⌘Z</kbd> deshace y <kbd>⌘⇧Z</kbd> rehace tus calificaciones.'] },
  { id: 'proceso', icono: 'proceso', t: 'Proceso', que: 'Paso 1 y 2 de la actividad: quién evalúa y qué proceso.',
    como: ['Pulsa Integrante 1 o 2 y elige a la persona de la lista (sale de GitHub y ClickUp).', 'Revisa los seis resultados esperados de Verificación.', 'Cada ficha trae un estado sugerido con datos reales: acéptalo o cámbialo.'] },
  { id: 'calculadora', icono: 'calculadora', t: 'Calculadora', que: 'Califica los 9 atributos y calcula el nivel ISO/IEC 33020.',
    como: ['Pulsa <b>Autocompletar</b>: propone letras, justificaciones y evidencias con los datos en vivo; tú confirmas.', 'O elige un atributo (<kbd>1</kbd> a <kbd>9</kbd>) y califica con <kbd>N</kbd> <kbd>P</kbd> <kbd>L</kbd> <kbd>F</kbd>; salta solo al siguiente sin calificar.', 'Cada pregunta muestra su evidencia en vivo; "usar como evidencia" la adjunta.', 'La justificación pide 40 caracteres mínimo. <kbd>Enter</kbd> calcula el nivel; si falta una, aparece <b>Err J</b>.', '<kbd>M</kbd> cambia el visor: nivel, radar, CI y sprint.'] },
  { id: 'evidencia', icono: 'evidencia', t: 'Evidencia', que: 'Tablero con los datos reales que respaldan tus calificaciones.',
    como: ['CI, pull requests y repositorio salen de GitHub; las tareas, de ClickUp.', 'Cada tarjeta indica a qué atributos alimenta: pulsa el chip para ir a esa tecla.', 'Si GitHub se pausa por límite, se usa la copia de respaldo del repositorio.'] },
  { id: 'brechas', icono: 'brechas', t: 'Brechas y mejoras', que: 'Qué mejorar primero para subir de nivel.',
    como: ['"Empieza por aquí" ordena las tres acciones con más impacto y menos esfuerzo.', 'Filtra por Rápidas o por las que bloquean el siguiente nivel.', 'Pulsa una fila para editar la acción, el responsable, el esfuerzo y el impacto; puedes copiarla como tarea.'] },
  { id: 'informe', icono: 'informe', t: 'Informe ISO', que: 'Resumen de la autoevaluación ISO/IEC 33020.',
    como: ['Tablero: nivel, radar, medidores y matriz de impacto.', 'Documento: versión A4 lista para imprimir o guardar como PDF.', 'Exporta a Markdown o JSON, e importa un JSON para continuar en otro equipo.'] },
  { id: 'cmmi', icono: 'cmmi', t: 'CMMI', que: 'La actividad de clase en cuatro pasos, con su propio informe.',
    como: ['Pareja y proceso: activa o desactiva las áreas (requisitos, diseño, pruebas, gestión).', 'Guía: 17 preguntas observables con evidencia real; las manuales se confirman con Sí o No.', 'Evidencia y nivel: marca cada nivel y justifícalo; el aviso rojo indica documentos sin práctica.', 'Fortalezas, brechas y mejoras. Pulsa <b>Informe CMMI</b> para imprimirlo o exportarlo.', 'El panel del asistente redacta justificaciones y prioriza mejoras.'] },
  { id: 'asistente', icono: 'asistente', t: 'Asistente', que: 'Preguntas en lenguaje natural con el contexto ya cargado (opcional).',
    como: ['Se conecta en Ajustes con tu propia cuenta, usando Claude Code (Sonnet 5.5, esfuerzo bajo) o Codex.', '<b>Modo agente</b>: propone acciones reales en GitHub, ClickUp, tu equipo y la calculadora. Las lecturas se hacen solas; todo lo que escribe o ejecuta espera tu <b>Aprobar</b>. Cada acción queda en el registro.', 'Usa las consultas rápidas o escribe tu pregunta; sugiere, pero nunca guarda nada solo.', 'Los botones de la respuesta aplican la letra o la justificación cuando tú lo decides.'] },
  { id: null, icono: 'ajustes', t: 'Ajustes y datos', que: 'Conexiones, presentación y preferencias.',
    como: ['Asistente: conectar tu cuenta y elegir Claude Code o Codex.', 'Modo presentación para el proyector (<kbd>⌘⇧P</kbd>).', 'Avance automático y sonido de teclas; token opcional de GitHub para más solicitudes.', 'Los datos de ClickUp llegan por una copia anónima que se actualiza cada 15 minutos.'] },
];

export function abrirTutorial(inicio = 0) {
  let i = inicio;
  const d = document.createElement('dialog'); d.className = 'ajustes tuto-d';
  document.getElementById('ventana').append(d);
  const pintar = () => {
    const p = PASOS[i];
    d.innerHTML = `<div class="tuto"><nav class="tuto-rail" aria-label="Pasos">${PASOS.map((x, k) => `<button type="button" class="${k === i ? 'sel' : ''}" data-k="${k}">${iconos[x.icono]}<span>${x.t}</span></button>`).join('')}</nav>
      <article class="tuto-cuerpo"><small class="mono">PASO ${i + 1} DE ${PASOS.length}</small><h2>${p.t}</h2><p class="tuto-que">${p.que}</p>
        <ol>${p.como.map((c) => `<li>${c}</li>`).join('')}</ol>
        <div class="acciones"><button class="btn" type="button" id="t-ant" ${i === 0 ? 'disabled' : ''}>Anterior</button>${p.id ? '<button class="btn" type="button" id="t-ir">Ir a la pestaña</button>' : ''}
          <button class="btn primario" type="button" id="t-sig">${i === PASOS.length - 1 ? 'Terminar' : 'Siguiente'}</button></div></article></div>`;
    d.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { i = +b.dataset.k; pintar(); }));
    d.querySelector('#t-ant').onclick = () => { i = Math.max(0, i - 1); pintar(); };
    d.querySelector('#t-sig').onclick = () => { if (i === PASOS.length - 1) { d.close(); return; } i++; pintar(); };
    d.querySelector('#t-ir')?.addEventListener('click', () => { d.close(); ir(p.id); });
  };
  d.addEventListener('close', () => d.remove());
  pintar(); d.showModal();
}
