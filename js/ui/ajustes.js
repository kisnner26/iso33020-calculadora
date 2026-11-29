import { store } from '../store.js';
import { token, github } from '../github.js';
import { asistente, proveedor, fijarProveedor, emparejarLocal, urlEmparejar, olvidarToken, servidaPorPuente } from '../puente.js';
import { presentacion } from '../main.js';
import { toast } from './toast.js';
import { abrirTutorial } from './tutorial.js';

const PROV = { claude: 'Claude Code', codex: 'Codex' };

function bloqueAsistente() {
  const e = asistente.estado, d = e.datos, prov = proveedor();
  let estado = '', accion = '';
  if (!d) { estado = '<i class="punto" data-e="error"></i> Sin conexión con el puente'; accion = '<a class="btn primario" href="http://127.0.0.1:8787/app/#/asistente">Abrir con el asistente</a> <a class="btn" href="https://github.com/kisnner26/iso33020-calculadora#asistente-opcional-con-tu-propia-cuenta" target="_blank" rel="noopener">Cómo instalarlo</a>'; }
  else if (!d.emparejado) { estado = '<i class="punto" data-e="cache"></i> Puente activo, falta conectar tu cuenta'; accion = '<button type="button" class="btn primario" id="aj-conectar">Conectar mi cuenta</button>'; }
  else { estado = `<i class="punto" data-e="vivo"></i> Conectado · ${d.archivos} archivos de contexto`; accion = '<button type="button" class="btn" id="aj-desconectar">Desconectar</button>'; }
  const disp = d?.proveedores || {};
  return `<div class="aj-estado">${estado}</div>
    <div class="aj-prov" role="radiogroup" aria-label="Herramienta del asistente">${Object.entries(PROV).map(([k, n]) => `<button type="button" role="radio" aria-checked="${prov === k}" data-prov="${k}" class="op ${prov === k ? 'sel' : ''}" ${d && disp[k] === false ? 'data-falta="1"' : ''}>${n}${d && disp[k] === false ? '<small>no encontrado</small>' : ''}</button>`).join('')}</div>
    <small class="aj-nota">Se usa la sesión que tengas iniciada en tu equipo con esa herramienta. No se guardan claves.${d && disp[prov] === false ? ` <b>${PROV[prov]} no está instalado en este equipo.</b>` : ''}</small>
    <div class="acciones izq">${accion}</div>`;
}

export function abrirAjustes() {
  let d = document.getElementById('ajustes');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'ajustes'; d.className = 'ajustes';
    d.innerHTML = `<h2>Ajustes</h2>
      <section class="aj-sec"><h3>Asistente</h3><div id="aj-asist"></div></section>
      <section class="aj-sec"><h3>Tutorial</h3><div class="aj-fila"><span>Qué hace cada pestaña y cómo usarla, paso a paso.</span><button type="button" class="btn primario" id="aj-tuto">Abrir tutorial</button></div></section>
      <section class="aj-sec"><h3>Presentación</h3><div class="aj-fila"><span>Oculta la barra y agranda la calculadora para el proyector.</span><button type="button" class="btn" id="aj-pres">Activar modo presentación</button></div></section>
      <section class="aj-sec"><h3>General</h3>
        <label class="aj-fila"><span>Pasar al siguiente atributo tras calificar</span><input type="checkbox" id="aj-avance"></label>
        <label class="aj-fila"><span>Sonido de clic en las teclas</span><input type="checkbox" id="aj-sonido"></label>
        <label class="fila-aj">Token personal de GitHub (opcional, solo lectura)
          <input type="password" id="aj-token" autocomplete="off" placeholder="ghp_…">
          <small>Se guarda solo en esta pestaña, nunca en el repositorio. Sube el límite de 60 a 5000 solicitudes por hora.</small></label></section>
      <div class="acciones"><button class="btn" id="aj-cerrar" type="button">Cerrar</button><button class="btn primario" id="aj-guardar" type="button">Guardar</button></div>`;
    document.getElementById('ventana').append(d);
    d.querySelector('#aj-cerrar').onclick = () => d.close();
    d.querySelector('#aj-pres').onclick = () => { d.close(); presentacion(); };
    d.querySelector('#aj-tuto').onclick = () => { d.close(); abrirTutorial(); };
    d.querySelector('#aj-guardar').onclick = () => {
      store.mutar((s) => { s.ajustes.sonido = d.querySelector('#aj-sonido').checked; s.ajustes.autoAvance = d.querySelector('#aj-avance').checked; }, { historia: false });
      const t = d.querySelector('#aj-token').value;
      if (t !== token.get()) { token.set(t); github.cancelar(); github.refrescar(); }
      d.close(); toast('Ajustes guardados');
    };
    d.querySelector('#aj-asist').addEventListener('click', async (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.prov) { fijarProveedor(b.dataset.prov); pintar(); }
      else if (b.id === 'aj-conectar') { if (servidaPorPuente()) { try { await emparejarLocal(); await asistente.refrescar(); } catch (e) { toast(e.message); } } else location.href = urlEmparejar(); }
      else if (b.id === 'aj-desconectar') { olvidarToken(); await asistente.refrescar(); }
    });
    const pintar = () => { d.querySelector('#aj-asist').innerHTML = bloqueAsistente(); };
    asistente.suscribir(() => { if (d.open) pintar(); });
    d._pintar = pintar;
  }
  d._pintar(); asistente.refrescar();
  d.querySelector('#aj-sonido').checked = !!store.get().ajustes.sonido;
  d.querySelector('#aj-avance').checked = store.get().ajustes.autoAvance !== false;
  d.querySelector('#aj-token').value = token.get();
  d.showModal();
}
