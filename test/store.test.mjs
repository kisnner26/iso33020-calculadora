import test from 'node:test';
import assert from 'node:assert/strict';
import { crearStore } from '../js/store.js';

const falso = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('deshacer y rehacer calificaciones', () => {
  const s = crearStore(falso());
  s.mutar((e) => { e.ratings['1.1'] = 'L'; });
  s.mutar((e) => { e.ratings['1.1'] = 'F'; });
  s.deshacer();
  assert.equal(s.get().ratings['1.1'], 'L');
  s.rehacer();
  assert.equal(s.get().ratings['1.1'], 'F');
});
test('la pila no pasa de 50', () => {
  const s = crearStore(falso());
  for (let i = 0; i < 80; i++) s.mutar((e) => { e.ratings['1.1'] = i % 2 ? 'L' : 'P'; });
  let n = 0; while (s.deshacer()) n++;
  assert.equal(n, 50);
});
test('persiste y recupera', () => {
  const a = falso();
  crearStore(a).mutar((e) => { e.ratings['2.1'] = 'P'; });
  assert.equal(crearStore(a).get().ratings['2.1'], 'P');
});
test('importar rechaza archivos ajenos', () => {
  assert.throws(() => crearStore(falso()).importar('{"x":1}'));
});

import { construirMarkdown } from '../js/exportar.js';
import { inicial } from '../js/store.js';
test('el markdown incluye nivel, aviso y no declara certificación', () => {
  const e = inicial();
  e.ratings = { '1.1': 'F', '2.1': 'L', '2.2': 'L' };
  e.justificaciones = { '1.1': 'x'.repeat(45) };
  const md = construirMarkdown(e);
  assert.match(md, /\*\*Nivel 2: Gestionado\*\*/);
  assert.match(md, /no equivale a una evaluación de conformidad/i);
  assert.match(md, /\| 1\.1 \| Realización del proceso \| F/);
});

import { equivalenteCmmi } from '../js/modelo.js';
test('equivalencia aproximada con CMMI', () => {
  assert.match(equivalenteCmmi(2).nombre, /Gestionado/);
  assert.match(equivalenteCmmi(3).nombre, /Definido/);
  assert.equal(equivalenteCmmi(9).iso, 5);
});

import { analizar, nivelDeclarado, juiciosSinTexto } from '../js/cmmi.js';
test('cmmi: sin datos el nivel sugerido es 1', () => assert.equal(analizar({}, {}).sugerido, 1));
test('cmmi: sube de nivel solo si cada nivel previo supera 50 %', () => {
  const v = { 'repo.area.req': 100, 'clickup.area.req': 100, 'clickup.fecha': 90, 'clickup.cierre': 80, 'pr.revision': 80, 'ci.tasa': 70 };
  assert.equal(analizar(v, {}).sugerido, 2);
  const v3 = { ...v, 'repo.flujo': 100, 'repo.plantillaPr': 100, 'repo.pruebas': 100, 'repo.area.dis': 100, 'clickup.area.dis': 100, 'pr.testingok': 100 };
  assert.equal(analizar(v3, {}).sugerido, 3);
  assert.equal(analizar({ ...v3, 'ci.tasa': 0, 'pr.revision': 0, 'clickup.fecha': 0, 'clickup.cierre': 0 }, {}).sugerido, 1);
});
test('cmmi: avisa cuando hay más documentos que práctica', () => {
  const r = analizar({ 'repo.flujo': 100, 'repo.plantillaPr': 100, 'repo.pruebas': 100, 'ci.tasa': 10, 'pr.revision': 0, 'clickup.fecha': 10 }, {});
  assert.equal(r.soloDocumentos, true);
});
test('cmmi: las áreas fuera del alcance no cuentan', () => {
  const r = analizar({ 'repo.area.req': 100 }, {}, { req: false });
  assert.ok(!r.preguntas.some((x) => x.area === 'req'));
});
test('cmmi: nivel declarado y justificación mínima', () => {
  assert.equal(nivelDeclarado({ 2: { est: 'alcanzado' }, 3: { est: 'parcial' }, 4: { est: 'alcanzado' } }), 2);
  assert.deepEqual(juiciosSinTexto({ 2: { est: 'alcanzado', just: 'corta' } }), [2]);
});

import { construirMarkdownCmmi } from '../js/exportar.js';
test('el informe cmmi tiene su propio contenido', () => {
  const e = inicial(); e.cmmi = { manual: {}, juicios: { 2: { est: 'alcanzado', just: 'x'.repeat(45) } }, alcance: {} };
  const md = construirMarkdownCmmi(e, analizar({ 'ci.tasa': 80 }, {}), { 'ci.tasa': 'CI: 8/10' });
  assert.match(md, /# Autoevaluación CMMI/);
  assert.match(md, /Nivel declarado: \*\*2\*\*/);
  assert.match(md, /CI verde por cambio/);
  assert.doesNotMatch(md, /Autoevaluación ISO\/IEC 33020/);
});

test('respaldos automáticos: se crean, se limitan a 8 y se restauran', () => {
  const s = crearStore(falso());
  for (let i = 1; i <= 10; i++) { s.mutar((e) => { e.ratings['1.1'] = ['N', 'P', 'L', 'F'][i % 4]; e.justificaciones['1.1'] = 'x' + i; }); s.respaldarAhora(); }
  assert.equal(s.respaldos().length, 8);
  s.mutar((e) => { e.ratings['1.1'] = 'N'; });
  assert.ok(s.restaurar(0));
  assert.equal(s.get().justificaciones['1.1'], 'x10');
});
