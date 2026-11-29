import test from 'node:test';
import assert from 'node:assert/strict';
import { ratingDePorcentaje, nivelAlcanzado, brechas, sinJustificacion, mediana } from '../js/calculo.js';

const todos = (l) => Object.fromEntries(['1.1','2.1','2.2','3.1','3.2','4.1','4.2','5.1','5.2'].map((i) => [i, l]));

test('todo N da nivel 0', () => {
  const r = nivelAlcanzado(todos('N'));
  assert.equal(r.nivel, 0);
  assert.equal(r.bloqueadoPor, '1.1');
});
test('sin calificar da nivel 0', () => assert.equal(nivelAlcanzado({}).nivel, 0));
test('PA1.1=L da nivel 1 y bloquea 1.1', () => {
  const r = nivelAlcanzado({ '1.1': 'L' });
  assert.equal(r.nivel, 1);
  assert.equal(r.bloqueadoPor, '1.1');
});
test('PA1.1=L y PA2.x=F sigue en nivel 1', () => {
  const r = nivelAlcanzado({ '1.1': 'L', '2.1': 'F', '2.2': 'F' });
  assert.equal(r.nivel, 1);
  assert.equal(r.bloqueadoPor, '1.1');
});
test('PA1.1=F, 2.1=L, 2.2=L da nivel 2', () => {
  const r = nivelAlcanzado({ '1.1': 'F', '2.1': 'L', '2.2': 'L' });
  assert.equal(r.nivel, 2);
  assert.equal(r.bloqueadoPor, '2.1');
});
test('nivel 2 se queda en 1 si un atributo del nivel es P', () => {
  assert.equal(nivelAlcanzado({ '1.1': 'F', '2.1': 'L', '2.2': 'P' }).nivel, 1);
});
test('todo F da nivel 5 sin bloqueo', () => {
  const r = nivelAlcanzado(todos('F'));
  assert.equal(r.nivel, 5);
  assert.equal(r.bloqueadoPor, null);
});
test('rangos de porcentaje en los límites', () => {
  assert.equal(ratingDePorcentaje(0), 'N');
  assert.equal(ratingDePorcentaje(15), 'N');
  assert.equal(ratingDePorcentaje(15.1), 'P');
  assert.equal(ratingDePorcentaje(50), 'P');
  assert.equal(ratingDePorcentaje(50.1), 'L');
  assert.equal(ratingDePorcentaje(85), 'L');
  assert.equal(ratingDePorcentaje(85.1), 'F');
  assert.equal(ratingDePorcentaje(100), 'F');
});
test('porcentaje inválido lanza error', () => {
  assert.throws(() => ratingDePorcentaje(-1));
  assert.throws(() => ratingDePorcentaje(101));
  assert.throws(() => ratingDePorcentaje(NaN));
});
test('brechas excluye los F', () => {
  const b = brechas({ '1.1': 'F', '2.1': 'P' });
  assert.equal(b.length, 8);
  assert.ok(!b.some((x) => x.id === '1.1'));
  assert.equal(b.find((x) => x.id === '2.1').actual, 'P');
});
test('justificación mínima de 40 caracteres', () => {
  const largo = 'x'.repeat(40);
  assert.deepEqual(sinJustificacion({ '1.1': 'L', '2.1': 'P' }, { '1.1': largo, '2.1': 'corta' }), ['2.1']);
});
test('mediana', () => {
  assert.equal(mediana([]), null);
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([1, 2, 3, 4]), 2.5);
});
