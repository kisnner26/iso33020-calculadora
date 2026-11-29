# Calculadora ISO/IEC 33020: Verificación y pruebas

Autoevaluación académica simplificada del proceso de **Verificación (ISO/IEC/IEEE 12207:2017, 6.4.9)** aplicada a las pruebas del proyecto [Nell16/sistema-evaluaciones](https://github.com/Nell16/sistema-evaluaciones). Trabajo de Ingeniería de Software II, UAM.

La aplicación es una ventana de escritorio con una calculadora: se elige un atributo de proceso (PA 1.1 a PA 5.2), se califica con N, P, L o F, se justifica con evidencia real y el visor calcula el nivel de capacidad. Los datos de GitHub y ClickUp llegan en vivo.

> Autoevaluación académica simplificada. No equivale a una evaluación de conformidad ISO/IEC 33002 ni a una certificación.

![Calculadora](docs/capturas/calculadora.png)

## Qué hace

| Paso de la actividad | Dónde está |
|---|---|
| Pareja y proceso | Proceso |
| Propósito y resultados esperados | Proceso, con evidencia enlazada |
| Guía de preguntas por atributo | Calculadora, panel derecho |
| Calificar N/P/L/F con justificación | Teclas N P L F, campo de justificación (mínimo 40 caracteres) |
| Nivel, brechas y mejoras | Visor, Brechas e Informe |

- **Nivel alcanzado:** el nivel k se alcanza si los atributos de k son L o F y todos los de niveles menores son F. La pantalla indica qué atributo bloquea el siguiente nivel.
- **Letra sugerida:** la app propone una letra a partir de las métricas, pero nunca guarda una calificación sin que la confirmes.
- **Referencia CMMI:** en su propia pestaña, tu nivel ISO se ubica de forma aproximada en la escala de madurez de CMMI, con los cuatro pasos de la actividad de clase. Son modelos distintos (capacidad de un proceso frente a madurez de la organización), así que es solo una referencia.
- **CMMI:** tablero de cuatro pasos con datos de GitHub y ClickUp, asistente integrado y su propio informe (impresión y Markdown).
- **Piloto automático:** un botón (rayo en la barra, o en Proceso) resuelve la actividad paso por paso con los datos reales: carga GitHub y ClickUp, marca los resultados, califica los atributos, valora CMMI y prepara las brechas. Deja un borrador, lista lo que falta revisar y permite deshacerlo.
- **Automatización:** "Autocompletar" propone letras, justificaciones y evidencias con los datos en vivo (se confirma antes de guardar) y la calculadora avanza sola al siguiente atributo.
- **Apariencia:** en Ajustes se cambian el color de acento, el visor (clásico, ámbar, hielo, noche), el chasis, el fondo, la densidad, los bordes y las animaciones.
- **Personas:** la lista de integrantes sale de los colaboradores de GitHub (con respaldo generado por la Action) y, con un token propio de ClickUp en Ajustes o con el puente, de los miembros de ClickUp. Los nombres de ClickUp no se publican.
- **Tutorial:** en Ajustes, con una guía de cada pestaña.
- **Informe:** vista imprimible (3 páginas A4), exportación a Markdown y JSON, e importación de JSON.
- **Teclado:** `1` a `9` eligen atributo, `n p l f` califican, `j` abre la justificación, `Enter` calcula, `m` cambia el modo del visor, `?` muestra todos los atajos. `⌘K` abre la paleta de comandos (por ejemplo `pa 2.2 l`) y `⌘⇧P` el modo presentación.

![Proceso](docs/capturas/proceso.png)
![Brechas](docs/capturas/brechas.png)
![Informe](docs/capturas/informe.png)

## Interfaz

Pantalla completa, sin ventana simulada. La barra de navegación es una hilera de teclas con relieve, como la calculadora, y puede ir a la izquierda, derecha, arriba o abajo; arriba y abajo funciona como una barra de tareas de solo iconos. La pestaña que asoma en su borde la oculta o la mueve (también `⌘\` y la paleta `⌘K`). Todas las cifras se muestran en visores tipo LCD.

## Asistente (opcional, con tu propia cuenta)

El asistente usa Claude Code o Codex, lo que ya tengas instalado y con sesión iniciada con tu suscripción (sin claves de API); se elige en Ajustes, donde también se conecta la cuenta y se activa el modo presentación. Cada persona ejecuta su propio puente en su computadora y consulta con su cuenta: no hay servidor compartido ni credenciales de nadie fuera de su equipo.

```bash
curl -fsSL https://kisnner26.github.io/iso33020-calculadora/puente/instalar.sh | sh
```

Se instala una vez y arranca solo al iniciar sesión (launchd en macOS, systemd de usuario en Linux). Después, en la pantalla Asistente se pulsa "Conectar mi cuenta". Para quitarlo: `puente/desinstalar.sh`.

- **Seguridad:** el puente solo escucha en `127.0.0.1`, solo acepta orígenes conocidos y exige un token que se genera cuando tú pulsas "Permitir" (se guarda en `~/.iso33020/puente.json`, modo 600).
- **Contexto:** los documentos públicos del repositorio (flujo, rotación, traspaso, guía de pruebas, plantilla de PR) más, si existen en tu equipo, tus carpetas de hilo (`HILO_DIRS`). Los nombres de ClickUp, si tienes token, solo pasan por tu equipo y no se publican.
- **Modelo:** el chat usa Claude Code con Sonnet 5.5 y esfuerzo bajo (`ASISTENTE_MODELO` y `ASISTENTE_ESFUERZO` lo cambian).
- **Modo agente:** el modelo propone acciones reales y el puente las ejecuta en tu equipo: leer y escribir en GitHub (con tu sesión de `gh`) y en ClickUp (con tu token), leer y escribir archivos del proyecto, ejecutar comandos y rellenar la calculadora. Las lecturas se hacen solas; **todo lo que escribe o ejecuta espera tu Aprobar**, y lo aprobado es exactamente lo propuesto. Solo actúa sobre los repositorios y listas de la lista permitida (`AGENTE_REPOS`, `AGENTE_RAIZ`), sin borrados ni fusiones, y cada acción queda en `~/.iso33020/agente.log`. Necesita el puente conectado.
- **Safari:** si no conecta desde la página publicada, abre la app desde `http://127.0.0.1:8787/app/`, que sirve la misma versión publicada desde el propio puente.
- El asistente propone; nunca guarda una calificación sin que la confirmes.

## Datos en vivo

- **GitHub:** desde el navegador, sin token, con la API pública y `ETag` (una respuesta 304 no cuenta para el límite de 60 solicitudes por hora). Si se agota el límite, la barra de estado lo indica y se usa la caché. En Ajustes se puede pegar un token personal de solo lectura; se guarda solo en `sessionStorage`.
- **Respaldo de GitHub:** si la API pública se pausa por límite, la app usa `datos/github.json`, que la Action genera con el token del propio repositorio.
- **ClickUp:** el navegador nunca ve el token. Una Action programada (`.github/workflows/clickup.yml`, cada 15 minutos) ejecuta `scripts/clickup-snapshot.mjs` y publica `datos/clickup.json` con **solo agregados anonimizados**: conteos, porcentajes y series, sin nombres de personas ni títulos de tareas. El script solo hace lecturas.

## Ejecutar

No hay paso de compilación.

```bash
npx serve .          # abrir http://localhost:3000
node --test "test/*.test.mjs"    # pruebas unitarias del cálculo, el estado y la exportación
node scripts/clickup-snapshot.mjs   # usa CLICKUP_TOKEN o ~/.clickup_token
node puente/asistente.mjs           # puente del asistente, si no lo instalas
```

Para publicar: activar GitHub Pages con origen "GitHub Actions" y crear el secreto `CLICKUP_TOKEN` en el repositorio. `pages.yml` corre las pruebas y despliega al subir a `main` y al terminar la Action de ClickUp.

## Estructura

`js/modelo.js` (niveles, atributos y preguntas), `js/calculo.js` (funciones puras), `js/store.js` (estado, `localStorage`, deshacer), `js/github.js` y `js/clickup.js` (datos en vivo), `js/evidencia.js` (cruce de métricas con atributos), `js/ui/` (visor, teclado, radar, paleta) y `js/vistas/` (cinco pantallas).
