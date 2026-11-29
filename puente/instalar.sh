#!/bin/sh
# Instala el puente del asistente para que arranque solo al iniciar sesión.
#   curl -fsSL https://kisnner26.github.io/iso33020-calculadora/puente/instalar.sh | sh
# Requisitos: Node 22 o superior y la herramienta de línea de comandos con tu sesión iniciada.
# No pide contraseñas ni claves. Se desinstala con puente/desinstalar.sh.
set -e
SITIO="${ISO33020_SITIO:-https://kisnner26.github.io/iso33020-calculadora}"
DIR="$HOME/.iso33020"
mkdir -p "$DIR"; chmod 700 "$DIR"

NODE="$(command -v node || true)"
[ -n "$NODE" ] || { echo "Falta Node (versión 22 o superior): https://nodejs.org"; exit 1; }
"$NODE" -e 'process.exit(+process.versions.node.split(".")[0] >= 20 ? 0 : 1)' || { echo "Se necesita Node 20 o superior."; exit 1; }
CLI="${ASISTENTE_CMD:-$(command -v claude || true)}"
if [ -z "$CLI" ]; then echo "Aviso: no encuentro la herramienta de línea de comandos ('claude'). Instálala e inicia sesión; el puente funcionará cuando exista."; CLI="claude"; fi

# Copia el puente: del repositorio si se ejecuta desde él, o del sitio publicado
ORIGEN="$(cd "$(dirname "$0")" 2>/dev/null && pwd)/asistente.mjs"
if [ -f "$ORIGEN" ] && [ -z "$ISO33020_REMOTO" ]; then cp "$ORIGEN" "$DIR/asistente.mjs"; else curl -fsSL "$SITIO/puente/asistente.mjs" -o "$DIR/asistente.mjs"; fi

CODEX="$(command -v codex || true)"; [ -n "$CODEX" ] && EXTRA="$(dirname "$CODEX"):" || EXTRA=""
RUTA="$(dirname "$NODE"):$(dirname "$CLI"):$EXTRA/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
case "$(uname)" in
  Darwin)
    PLIST="$HOME/Library/LaunchAgents/io.iso33020.puente.plist"
    mkdir -p "$HOME/Library/LaunchAgents"
    cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>io.iso33020.puente</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$DIR/asistente.mjs</string></array>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$RUTA</string><key>ASISTENTE_CMD</key><string>$CLI</string></dict>
  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>$DIR/puente.log</string><key>StandardErrorPath</key><string>$DIR/puente.log</string>
</dict></plist>
EOF
    launchctl bootout "gui/$(id -u)/io.iso33020.puente" >/dev/null 2>&1 || true
    launchctl bootstrap "gui/$(id -u)" "$PLIST"
    launchctl kickstart -k "gui/$(id -u)/io.iso33020.puente" >/dev/null 2>&1 || true ;;
  Linux)
    U="$HOME/.config/systemd/user"; mkdir -p "$U"
    cat > "$U/iso33020-puente.service" <<EOF
[Unit]
Description=Puente del asistente ISO 33020
[Service]
ExecStart=$NODE $DIR/asistente.mjs
Environment=PATH=$RUTA
Environment=ASISTENTE_CMD=$CLI
Restart=always
[Install]
WantedBy=default.target
EOF
    systemctl --user daemon-reload; systemctl --user enable --now iso33020-puente.service ;;
  *) echo "Sistema no soportado para el arranque automático. Ejecuta: node $DIR/asistente.mjs"; exit 0 ;;
esac
echo "Listo. El puente arranca solo y escucha en http://127.0.0.1:8787"
if [ -z "$ISO33020_NO_ABRIR" ]; then sleep 2; { open "http://127.0.0.1:8787/app/#/asistente" || xdg-open "http://127.0.0.1:8787/app/#/asistente"; } >/dev/null 2>&1 || true; fi
echo "Se abrió la calculadora con el asistente ya conectado."
