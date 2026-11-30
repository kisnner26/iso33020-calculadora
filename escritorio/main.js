// Aplicación de escritorio: la misma calculadora, con su propio puente del asistente integrado.
// Sirve los archivos empaquetados desde 127.0.0.1 (mismo origen que el puente, así se empareja sola)
// y abre los enlaces externos en el navegador del sistema.
const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const { spawn } = require('node:child_process');
const net = require('node:net');
const http = require('node:http');
const path = require('node:path');

let ventana = null;
let puente = null;
let puerto = 0;

const libre = (desde) => new Promise((ok) => {
  const probar = (p) => {
    const s = net.createServer();
    s.once('error', () => probar(p + 1));
    s.once('listening', () => s.close(() => ok(p)));
    s.listen(p, '127.0.0.1');
  };
  probar(desde);
});

function esperar(p, intentos = 60) {
  return new Promise((ok, mal) => {
    const probar = (n) => {
      const r = http.get({ host: '127.0.0.1', port: p, path: '/app/version.json', timeout: 800 }, (res) => { res.resume(); res.statusCode === 200 ? ok() : reintentar(n); });
      r.on('error', () => reintentar(n)); r.on('timeout', () => { r.destroy(); reintentar(n); });
    };
    const reintentar = (n) => (n <= 0 ? mal(new Error('El puente no arrancó')) : setTimeout(() => probar(n - 1), 250));
    probar(intentos);
  });
}

async function iniciarPuente() {
  puerto = await libre(8790);
  const carpeta = path.join(__dirname, 'app');
  puente = spawn(process.execPath, [path.join(carpeta, 'puente', 'asistente.mjs')], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', ASISTENTE_PUERTO: String(puerto), ASISTENTE_DIR: carpeta },
    stdio: 'ignore', windowsHide: true,
  });
  puente.on('exit', () => { puente = null; });
  await esperar(puerto);
}

async function crearVentana() {
  ventana = new BrowserWindow({
    width: 1440, height: 920, minWidth: 980, minHeight: 640,
    backgroundColor: '#17181b', title: 'Calculadora ISO 33020', show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  const propio = `http://127.0.0.1:${puerto}`;
  ventana.webContents.setWindowOpenHandler(({ url }) => { if (!url.startsWith(propio)) shell.openExternal(url); return { action: url.startsWith(propio) ? 'allow' : 'deny' }; });
  ventana.webContents.on('will-navigate', (ev, url) => { if (!url.startsWith(propio)) { ev.preventDefault(); shell.openExternal(url); } });
  ventana.once('ready-to-show', () => ventana.show());
  ventana.on('closed', () => { ventana = null; });
  await ventana.loadURL(`${propio}/app/#/proceso`);
}

function menu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : []),
    { role: 'fileMenu' }, { role: 'editMenu' },
    { label: 'Ver', submenu: [{ role: 'reload' }, { role: 'forceReload' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
  ]));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (ventana) { if (ventana.isMinimized()) ventana.restore(); ventana.focus(); } });
  app.whenReady().then(async () => {
    menu();
    try { await iniciarPuente(); await crearVentana(); }
    catch (e) { dialog.showErrorBox('No se pudo iniciar', String(e.message || e)); app.quit(); }
    app.on('activate', () => { if (!ventana && puerto) crearVentana(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.on('before-quit', () => { try { puente?.kill(); } catch { /* ya cerrado */ } });
}
