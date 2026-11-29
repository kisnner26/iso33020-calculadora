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
