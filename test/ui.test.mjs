// Pruebas de interfaz: abren la app real en Chrome sin pantalla y recorren las pestañas y los flujos principales.
// Se omiten si no hay Chrome (o con SIN_UI=1).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, existsSync, mkdtempSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const ejecutar = promisify(execFile);
const RAIZ = resolve(new URL('..', import.meta.url).pathname);
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((c) => c && existsSync(c));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

test('interfaz: pestañas, accesibilidad y flujos', { skip: !CHROME || process.env.SIN_UI === '1' ? 'sin Chrome o SIN_UI=1' : false, timeout: 240_000 }, async () => {
  const srv = http.createServer((req, res) => {
    const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname); const f = join(RAIZ, ruta === '/' ? 'index.html' : ruta);
    if (!f.startsWith(RAIZ) || !existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const url = `http://127.0.0.1:${srv.address().port}/test/arnes.html`;
    const { stdout: salida } = await ejecutar(CHROME, ['--headless=new', '--disable-gpu', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'iso-ui-'))}`, '--virtual-time-budget=150000', '--window-size=1500,1000', '--dump-dom', url], { encoding: 'utf8', maxBuffer: 50_000_000, timeout: 220_000 });
    const m = salida.match(/<pre id="res">([\s\S]*?)<\/pre>/); assert.ok(m, 'el arnés no produjo resultados');
    const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
    const errores = R.errores.filter((e) => !/Failed to fetch|NetworkError|Load failed|ERR_/.test(e));
    assert.deepEqual(errores, [], 'errores de JavaScript en la app');
    for (const [v, x] of Object.entries(R.vistas)) { assert.ok(x.cargo, `la pestaña ${v} no cargó`); assert.ok(!x.fallo, `la pestaña ${v} mostró un error`); }
    for (const [v, a] of Object.entries(R.a11y)) {
      assert.deepEqual(a.sinNombre, [], `controles sin nombre accesible en ${v}`);
      assert.equal(a.h1, 1, `la pestaña ${v} debe tener un solo h1`);
      assert.deepEqual(a.idsDuplicados, [], `ids duplicados en ${v}`);
    }
    const p = R.flujos.piloto; assert.ok(p.terminado, 'el piloto no terminó'); assert.equal(p.atributos, 9); assert.equal(p.resultados, 6); assert.ok(p.juicios >= 1); assert.ok(p.historia >= 1); assert.equal(p.trasDeshacer, 0, 'deshacer no revirtió el piloto');
    assert.match(R.flujos.teclado.nivel, /NIVEL 2/); assert.match(R.flujos.teclado.atributos, /3\/9/); assert.ok(R.flujos.teclado.hitos >= 1);
    assert.ok(R.flujos.compartir.igual, 'el enlace compartido no restituye la evaluación');
    assert.ok(R.flujos.respaldo.copias >= 1);
    assert.ok(R.flujos.ajustes.abierto); assert.match(R.flujos.ajustes.acento, /4c7dff/i);
    assert.ok(R.flujos.paleta.abierta && R.flujos.paleta.opciones > 5);
    console.log('contraste por pestaña:', Object.fromEntries(Object.entries(R.a11y).map(([v, a]) => [v, a.contraste])));
    globalThis.__CONTRASTE = R.a11y;
  } finally { srv.close(); }
});
