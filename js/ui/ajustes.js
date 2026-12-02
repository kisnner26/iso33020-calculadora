import { store } from '../store.js';
import { iconos } from './iconos.js';
import { token, github } from '../github.js';
import { asistente, proveedor, fijarProveedor, emparejarLocal, urlEmparejar, olvidarToken, servidaPorPuente, reiniciarPuente } from '../puente.js';
import { presentacion } from '../main.js';
import { toast } from './toast.js';
import { abrirTutorial } from './tutorial.js';
import { iniciarRecorrido } from './recorrido.js';
import { tokenCu, miembrosClickUp } from '../clickup-api.js';
import { OPCIONES, DEFECTO, leerApariencia, guardarApariencia, aplicarApariencia } from '../apariencia.js';

const PROV = { claude: 'Claude Code', codex: 'Codex' };
const REPO_APP = 'https://github.com/kisnner26/iso33020-calculadora/releases/latest/download/';
const INSTALADORES = [
  { id: 'mac-arm64', so: 'mac', nombre: 'macOS · Apple Silicon', nota: 'Macs con chip M1, M2, M3 o M4', archivo: 'ISO33020-Calculadora-mac-arm64.dmg' },
  { id: 'mac-x64', so: 'mac', nombre: 'macOS · Intel', nota: 'Macs anteriores a 2020', archivo: 'ISO33020-Calculadora-mac-x64.dmg' },
  { id: 'win-x64', so: 'win', nombre: 'Windows 10 y 11', nota: 'Instalador para 64 bits', archivo: 'ISO33020-Calculadora-win-x64.exe' },
];
const enEscritorio = () => /Electron\//.test(navigator.userAgent);
const soActual = () => { const u = (navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '').toLowerCase(); return /win/.test(u) ? 'win' : /mac|iphone|ipad/.test(u) ? 'mac' : 'otro'; };
function seccionEscritorio() {
  if (enEscritorio()) return `<div class="esc-estado"><span class="esc-ok" aria-hidden="true"></span><div><b>Ya usas la aplicación de escritorio</b><small>Es la misma calculadora, con su propio puente del asistente integrado. Tus datos se guardan en este equipo.</small></div></div>`;
  const so = soActual(), orden = [...INSTALADORES].sort((a, b) => (b.so === so) - (a.so === so));
  return `<p class="esc-intro">Instala la calculadora como un programa más: abre en su propia ventana, funciona con el mismo diseño y las mismas funciones, e incluye el puente del asistente sin pasos extra.</p>
    <div class="esc-lista">${orden.map((i, n) => `<a class="esc-card ${i.so === so && n === 0 ? 'rec' : ''}" href="${REPO_APP}${i.archivo}" rel="noopener"><span class="esc-ic mono">${i.so === 'mac' ? '' : '⊞'}</span><span><b>${i.nombre}</b><small>${i.nota}${i.so === so && n === 0 ? ' · recomendado para tu equipo' : ''}</small></span><em class="btn primario">Descargar</em></a>`).join('')}</div>
    <div class="esc-ayuda"><b>Primera vez que lo abres</b>
      <p><span class="mono">macOS</span> Abre el .dmg y arrastra la app a Aplicaciones. Como no está firmada por Apple, macOS puede decir que está dañada: en la Terminal ejecuta <code>xattr -cr "/Applications/Calculadora ISO 33020.app"</code> y ábrela de nuevo.</p>
      <p><span class="mono">Windows</span> Si aparece SmartScreen, pulsa Más información y luego Ejecutar de todos modos.</p></div>
    <p class="esc-nota">Las descargas se publican desde <a href="https://github.com/kisnner26/iso33020-calculadora/releases/latest" target="_blank" rel="noopener">GitHub Releases</a> y se recompilan solas cuando cambia la aplicación.</p>`;
}
const TABS = [['asistente', 'Asistente'], ['apariencia', 'Apariencia'], ['conexiones', 'Conexiones'], ['escritorio', 'Escritorio'], ['general', 'General']];
let tabActual = 'asistente';

function bloqueAsistente() {
  const e = asistente.estado, d = e.datos, prov = proveedor();
  let estado = '', accion = '';
  if (!d) { estado = '<i class="punto" data-e="error"></i> Sin conexión con el puente'; accion = '<a class="btn primario" href="http://127.0.0.1:8787/app/#/asistente">Abrir con el asistente</a> <a class="btn" href="https://github.com/kisnner26/iso33020-calculadora#asistente-opcional-con-tu-propia-cuenta" target="_blank" rel="noopener">Cómo instalarlo</a>'; }
  else if (!d.emparejado) { estado = '<i class="punto" data-e="cache"></i> Puente activo, falta conectar tu cuenta'; accion = '<button type="button" class="btn primario" id="aj-conectar">Conectar mi cuenta</button>'; }
  else { estado = `<i class="punto" data-e="vivo"></i> Conectado · ${d.archivos} archivos de contexto`; accion = '<button type="button" class="btn" id="aj-desconectar">Desconectar</button> <button type="button" class="btn" id="aj-reiniciar">Reiniciar puente</button>'; }
  const disp = d?.proveedores || {};
  return `<div class="aj-estado">${estado}</div>
    <div class="aj-prov" role="radiogroup" aria-label="Herramienta del asistente">${Object.entries(PROV).map(([k, n]) => `<button type="button" role="radio" aria-checked="${prov === k}" data-prov="${k}" class="op ${prov === k ? 'sel' : ''}">${n}${d && disp[k] === false ? '<small>no encontrado</small>' : ''}</button>`).join('')}</div>
    <small class="aj-nota">${prov === 'claude' && d?.modelo ? `Modelo: <b>${d.modelo}</b>, esfuerzo <b>${d.esfuerzo}</b>. ` : ''}Se usa la sesión que tengas iniciada en tu equipo con esa herramienta. No se guardan claves.${d && disp[prov] === false ? ` <b>${PROV[prov]} no está instalado en este equipo.</b>` : ''}</small>
    <div class="acciones izq">${accion}</div>`;
}

const sw = (grupo, clave, valor, nombre, color, a) => `<button type="button" class="swatch ${a[grupo] === clave ? 'sel' : ''}" data-g="${grupo}" data-v="${clave}" aria-pressed="${a[grupo] === clave}" aria-label="${nombre}" title="${nombre}"><i style="background:${color}"></i><span>${nombre}</span></button>`;
const seg = (grupo, clave, nombre, a) => `<button type="button" class="op ${a[grupo] === clave ? 'sel' : ''}" data-g="${grupo}" data-v="${clave}" aria-pressed="${a[grupo] === clave}">${nombre}</button>`;
function bloqueApariencia() {
  const a = leerApariencia(), O = OPCIONES;
  return `<div class="ap-grupo"><h4>Color de acento</h4><div class="swatches">${Object.entries(O.acento).map(([k, v]) => sw('acento', k, v[0], v[0], v[1], a)).join('')}
      <label class="swatch custom ${a.acento === 'custom' ? 'sel' : ''}" title="Color propio"><i style="background:${a.acentoCustom}"></i><span>Propio</span><input type="color" id="ap-custom" value="${a.acentoCustom}" aria-label="Color de acento propio"></label></div></div>
    <div class="ap-grupo"><h4>Visor de la calculadora</h4><div class="swatches">${Object.entries(O.lcd).map(([k, v]) => `<button type="button" class="swatch ${a.lcd === k ? 'sel' : ''}" data-g="lcd" data-v="${k}" aria-pressed="${a.lcd === k}"><i class="lcd-mini" style="background:${v[1]};color:${v[2]}">8</i><span>${v[0]}</span></button>`).join('')}</div></div>
    <div class="ap-grupo"><h4>Chasis y paneles</h4><div class="swatches">${Object.entries(O.chasis).map(([k, v]) => sw('chasis', k, v[0], v[0], v[1], a)).join('')}</div></div>
    <div class="ap-grupo"><h4>Fondo</h4><div class="swatches">${Object.entries(O.fondo).map(([k, v]) => sw('fondo', k, v[0], v[0], v[1], a)).join('')}</div></div>
    <div class="ap-fila"><div class="ap-grupo"><h4>Densidad</h4><div class="grupo">${Object.entries(O.densidad).map(([k, v]) => seg('densidad', k, v[0], a)).join('')}</div></div>
      <div class="ap-grupo"><h4>Bordes</h4><div class="grupo">${Object.entries(O.radio).map(([k, v]) => seg('radio', k, v[0], a)).join('')}</div></div></div>
    <div class="ap-fila"><div class="ap-grupo"><h4>Animaciones</h4><div class="grupo">${Object.entries(O.anim).map(([k, v]) => seg('anim', k, v[0], a)).join('')}</div></div>
      <label class="aj-fila ap-puntos"><span>Rejilla de puntos</span><input type="checkbox" id="ap-puntos" ${a.puntos ? 'checked' : ''}></label></div>
    <div class="acciones izq"><button type="button" class="btn" id="ap-reset">Restablecer apariencia</button></div>`;
}

export function abrirAjustes(tab) {
  if (typeof tab === 'string') tabActual = tab;
  let d = document.getElementById('ajustes');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'ajustes'; d.className = 'ajustes';
    d.innerHTML = `<h2>Ajustes</h2>
      <div class="aj-tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="false">${n}</button>`).join('')}</div>
      <section class="aj-sec" data-sec="asistente"><div id="aj-asist"></div></section>
      <section class="aj-sec" data-sec="apariencia"><div id="aj-apar"></div></section>
      <section class="aj-sec" data-sec="conexiones">
        <label class="fila-aj">Token personal de GitHub (opcional, solo lectura)
          <input type="password" id="aj-token" autocomplete="off" placeholder="ghp_…">
          <small>Se guarda solo en esta pestaña. Sube el límite de 60 a 5000 solicitudes por hora.</small></label>
        <label class="fila-aj">Token personal de ClickUp (lista a las personas del equipo)
          <input type="password" id="aj-cu" autocomplete="off" placeholder="pk_…">
          <span class="aj-fila"><span><input type="checkbox" id="aj-cu-rec"> Recordar en este navegador</span><button type="button" class="btn" id="aj-cu-probar">Probar</button></span>
          <small>Solo lectura. Se usa desde tu navegador y no se publica en ningún sitio.</small></label></section>
      <section class="aj-sec" data-sec="escritorio">${seccionEscritorio()}</section>
      <section class="aj-sec" data-sec="general">
        <a class="aj-dash" href="dashboard/"><span class="aj-dash-ic" aria-hidden="true">${iconos.evidencia}</span><span class="aj-dash-t"><b>Dashboard de KPI</b><small>Calidad del proceso de desarrollo con datos reales de GitHub y ClickUp</small></span><em class="btn primario">Abrir</em></a>
        <label class="aj-fila"><span>Aprobar solas las acciones del agente dentro de la calculadora (GitHub, ClickUp y comandos siempre piden tu aprobación)</span><input type="checkbox" id="aj-agauto"></label>
        <label class="aj-fila"><span>Pasar al siguiente atributo tras calificar</span><input type="checkbox" id="aj-avance"></label>
        <label class="aj-fila"><span>Sonido de clic en las teclas y en el cálculo</span><input type="checkbox" id="aj-sonido"></label>
        <div class="aj-fila"><span>Oculta la barra y agranda la calculadora para el proyector.</span><button type="button" class="btn" id="aj-pres">Modo presentación</button></div>
        <div class="ap-grupo"><h4>Respaldos automáticos</h4><div id="aj-resp" class="resp-lista"></div></div>
        <div class="aj-fila"><span>Recorre las pestañas con subtítulos para exponer en clase (flechas para avanzar).</span><button type="button" class="btn" id="aj-rec">Recorrido de presentación</button></div>
        <div class="aj-fila"><span>Qué hace cada pestaña y cómo usarla, paso a paso.</span><button type="button" class="btn primario" id="aj-tuto">Abrir tutorial</button></div></section>
      <div class="acciones"><button class="btn" id="aj-cerrar" type="button">Cerrar</button><button class="btn primario" id="aj-guardar" type="button">Guardar</button></div>`;
    document.getElementById('ventana').append(d);
    const mostrar = (k) => { tabActual = k; d.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === k))); d.querySelectorAll('[data-sec]').forEach((s) => (s.hidden = s.dataset.sec !== k)); };
    d._mostrar = mostrar;
    d.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => mostrar(b.dataset.tab)));
    d.querySelector('#aj-cerrar').onclick = () => d.close();
    d.querySelector('#aj-pres').onclick = () => { d.close(); presentacion(); };
    d.querySelector('#aj-rec').onclick = () => { d.close(); iniciarRecorrido(); };
    d.querySelector('#aj-tuto').onclick = () => { d.close(); abrirTutorial(); };
    d.querySelector('#aj-cu-probar').onclick = async () => { tokenCu.set(d.querySelector('#aj-cu').value, d.querySelector('#aj-cu-rec').checked); const r = await miembrosClickUp(); toast(r.personas.length ? `ClickUp conectado: ${r.personas.length} personas` : `ClickUp: ${r.error || 'sin personas'}`); };
    d.querySelector('#aj-guardar').onclick = () => {
      store.mutar((s) => { s.ajustes.sonido = d.querySelector('#aj-sonido').checked; s.ajustes.autoAvance = d.querySelector('#aj-avance').checked; s.ajustes.agenteAuto = d.querySelector('#aj-agauto').checked; }, { historia: false });
      tokenCu.set(d.querySelector('#aj-cu').value, d.querySelector('#aj-cu-rec').checked);
      const t = d.querySelector('#aj-token').value;
      if (t !== token.get()) { token.set(t); github.cancelar(); github.refrescar(); }
      d.close(); toast('Ajustes guardados');
    };
    d.querySelector('#aj-asist').addEventListener('click', async (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.prov) { fijarProveedor(b.dataset.prov); pintarAsist(); }
      else if (b.id === 'aj-conectar') { if (servidaPorPuente()) { try { await emparejarLocal(); await asistente.refrescar(); } catch (e) { toast(e.message); } } else location.href = urlEmparejar(); }
      else if (b.id === 'aj-desconectar') { olvidarToken(); await asistente.refrescar(); }
      else if (b.id === 'aj-reiniciar') { try { await reiniciarPuente(); toast('Reiniciando el puente…'); setTimeout(() => asistente.refrescar(), 3500); } catch { toast('No se pudo reiniciar el puente'); } }
    });
    // Apariencia: cada cambio se aplica y se guarda al instante
    const apar = d.querySelector('#aj-apar');
    const cambiar = (fn) => { const a = leerApariencia(); fn(a); guardarApariencia(a); aplicarApariencia(a); pintarApar(); };
    apar.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-g]'); if (b) return cambiar((a) => { a[b.dataset.g] = b.dataset.v; });
      if (ev.target.closest('#ap-reset')) cambiar((a) => Object.assign(a, DEFECTO));
    });
    apar.addEventListener('input', (ev) => { if (ev.target.id === 'ap-custom') { const a = leerApariencia(); a.acento = 'custom'; a.acentoCustom = ev.target.value; guardarApariencia(a); aplicarApariencia(a); } });
    apar.addEventListener('change', (ev) => { if (ev.target.id === 'ap-custom') pintarApar(); if (ev.target.id === 'ap-puntos') cambiar((a) => { a.puntos = ev.target.checked; }); });
    const pintarResp = () => { const l = store.respaldos(); d.querySelector('#aj-resp').innerHTML = l.length ? l.map((r, i) => `<div class="resp-fila"><span class="mono">${new Date(r.t).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' })}</span><span>${r.n}/9 atributos</span><button type="button" class="btn" data-resp="${i}">Restaurar</button></div>`).join('') : '<small class="aj-nota">Se crean solos cada vez que calificas algo.</small>'; };
    d.querySelector('#aj-resp').addEventListener('click', (ev) => { const b = ev.target.closest('[data-resp]'); if (b && store.restaurar(+b.dataset.resp)) { toast('Versión restaurada; ⌘Z la deshace'); d.close(); } });
    d._resp = pintarResp;
    const pintarAsist = () => { d.querySelector('#aj-asist').innerHTML = bloqueAsistente(); };
    const pintarApar = () => { apar.innerHTML = bloqueApariencia(); };
    d._pintar = () => { pintarAsist(); pintarApar(); };
    asistente.suscribir(() => { if (d.open) pintarAsist(); });
  }
  d._pintar(); d._resp(); d._mostrar(tabActual); asistente.refrescar();
  d.querySelector('#aj-sonido').checked = !!store.get().ajustes.sonido;
  d.querySelector('#aj-avance').checked = store.get().ajustes.autoAvance !== false;
  d.querySelector('#aj-agauto').checked = !!store.get().ajustes.agenteAuto;
  d.querySelector('#aj-token').value = token.get();
  d.querySelector('#aj-cu').value = tokenCu.get(); d.querySelector('#aj-cu-rec').checked = tokenCu.recordado();
  d.showModal();
}
