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
- **Informe:** vista imprimible (3 páginas A4), exportación a Markdown y JSON, e importación de JSON.
- **Teclado:** `1` a `9` eligen atributo, `n p l f` califican, `j` abre la justificación, `Enter` calcula, `m` cambia el modo del visor, `?` muestra todos los atajos. `⌘K` abre la paleta de comandos (por ejemplo `pa 2.2 l`) y `⌘⇧P` el modo presentación.

![Proceso](docs/capturas/proceso.png)
![Brechas](docs/capturas/brechas.png)
![Informe](docs/capturas/informe.png)

## Interfaz

Pantalla completa, sin ventana simulada. La barra de navegación es una hilera de teclas con relieve, como la calculadora, y puede ir a la izquierda, derecha, arriba o abajo; arriba y abajo funciona como una barra de tareas de solo iconos. La pestaña que asoma en su borde la oculta o la mueve (también `⌘\` y la paleta `⌘K`). Todas las cifras se muestran en visores tipo LCD.

## Asistente local (opcional)

`node scripts/asistente.mjs` abre un puente en `127.0.0.1:8787` que usa la herramienta de línea de comandos que ya tengas instalada y autenticada con tu suscripción (sin claves de API). Le da como contexto los archivos `.md` y `.json` de las carpetas del hilo y el estado de la calculadora, de modo que se puede preguntar sin repetir contexto. Con el puente activo, la pantalla Proceso también ofrece los nombres de las personas del proyecto (colaboradores de GitHub y miembros de ClickUp). Los nombres de ClickUp solo pasan por tu computadora: no se guardan en el repositorio ni en `datos/clickup.json`. El asistente propone; nunca guarda una calificación sin que la confirmes.

## Datos en vivo

- **GitHub:** desde el navegador, sin token, con la API pública y `ETag` (una respuesta 304 no cuenta para el límite de 60 solicitudes por hora). Si se agota el límite, la barra de estado lo indica y se usa la caché. En Ajustes se puede pegar un token personal de solo lectura; se guarda solo en `sessionStorage`.
- **ClickUp:** el navegador nunca ve el token. Una Action programada (`.github/workflows/clickup.yml`, cada 15 minutos) ejecuta `scripts/clickup-snapshot.mjs` y publica `datos/clickup.json` con **solo agregados anonimizados**: conteos, porcentajes y series, sin nombres de personas ni títulos de tareas. El script solo hace lecturas.

## Ejecutar

No hay paso de compilación.

```bash
npx serve .          # abrir http://localhost:3000
node --test "test/*.test.mjs"    # pruebas unitarias del cálculo, el estado y la exportación
node scripts/clickup-snapshot.mjs   # usa CLICKUP_TOKEN o ~/.clickup_token
```

Para publicar: activar GitHub Pages con origen "GitHub Actions" y crear el secreto `CLICKUP_TOKEN` en el repositorio. `pages.yml` corre las pruebas y despliega al subir a `main` y al terminar la Action de ClickUp.

## Estructura

`js/modelo.js` (niveles, atributos y preguntas), `js/calculo.js` (funciones puras), `js/store.js` (estado, `localStorage`, deshacer), `js/github.js` y `js/clickup.js` (datos en vivo), `js/evidencia.js` (cruce de métricas con atributos), `js/ui/` (visor, teclado, radar, paleta) y `js/vistas/` (cinco pantallas).
