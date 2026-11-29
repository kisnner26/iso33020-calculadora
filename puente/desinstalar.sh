#!/bin/sh
# Quita el arranque automático y borra el puente y los tokens emparejados.
case "$(uname)" in
  Darwin) launchctl bootout "gui/$(id -u)/io.iso33020.puente" >/dev/null 2>&1 || true; rm -f "$HOME/Library/LaunchAgents/io.iso33020.puente.plist" ;;
  Linux) systemctl --user disable --now iso33020-puente.service >/dev/null 2>&1 || true; rm -f "$HOME/.config/systemd/user/iso33020-puente.service" ;;
esac
rm -rf "$HOME/.iso33020"
echo "Puente desinstalado."
