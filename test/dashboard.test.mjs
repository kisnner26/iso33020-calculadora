import test from 'node:test';
import assert from 'node:assert/strict';
import { seleccionarKpis, puntosHistorial, compararMediciones, csvKpis, csvHistorial } from '../dashboard/indicadores.js';

const kpis = [
  { id: 'a', nombre: 'Éxito del CI', car: 'Fiabilidad', fuente: 'GitHub', estado: 'ok', cumple: 100, valor: 90, meta: 85, mejor: 'mayor', unidad: '%' },
  { id: 'b', nombre: 'Duración del CI', car: 'Eficiencia', fuente: 'GitHub', estado: 'mal', cumple: 20 },
  { id: 'c', nombre: 'Tareas', car: 'Fiabilidad', fuente: 'ClickUp', estado: 'alerta', cumple: 87 },
  { id: 'd', nombre: 'Bugs', car: 'Fiabilidad', fuente: 'ClickUp', estado: 'sin', cumple: null },
];

test('combina búsqueda sin tildes y filtros exactos', () => {
  assert.deepEqual(seleccionarKpis(kpis, { buscar: ' EXITO ', car: 'Fiabilidad', fuente: 'GitHub', estado: 'ok' }).map((k) => k.id), ['a']);
  assert.deepEqual(seleccionarKpis(kpis, { buscar: 'ci', fuente: 'ClickUp' }), []);
});

test('ordena por estado y cumplimiento o por característica sin mutar', () => {
  assert.deepEqual(seleccionarKpis(kpis).map((k) => k.id), ['b', 'c', 'a', 'd']);
  assert.deepEqual(seleccionarKpis(kpis, { orden: 'caracteristica' }).map((k) => k.id), ['b', 'd', 'a', 'c']);
  assert.equal(kpis[0].id, 'a');
});

const historial = [
  { f: '2026-12-02', v: { a: 0 } },
  { f: '2026-11-25', v: { a: 30 } },
  { f: '2026-11-27', v: { a: 20 } },
  { f: '2026-11-29', v: { otro: 1 } },
  { f: '2026-12-03', v: { a: 50 } },
];

test('recorta por días inclusivos, conserva huecos y distingue cero de un dato ausente', () => {
  const puntos = puntosHistorial(historial, 'a', 7, '2026-12-02');
  assert.deepEqual(puntos.map((p) => p.valor), [20, null, 0]);
  assert.equal(compararMediciones(puntos, 'menor').sentido, 'mejora');
  assert.equal(compararMediciones(puntos, 'mayor').sentido, 'empeora');
  assert.equal(compararMediciones(puntos, 'mayor').delta, -20);
  assert.equal(compararMediciones(puntos.slice(1), 'mayor'), null);
  assert.equal(compararMediciones([puntos[0], puntos[0]], 'menor').sentido, 'igual');
});

test('exporta csv con nulos, cero, comillas y protección de fórmulas', () => {
  const k = { ...kpis[0], nombre: '=HIPERVINCULO("a,b")', valor: -2, meta: null };
  assert.ok(csvKpis([k]).startsWith('\uFEFF'));
  assert.ok(csvKpis([k]).includes(`"'=HIPERVINCULO(""a,b"")"`));
  assert.ok(csvKpis([k]).includes('"-2","%","","como mínimo","En meta"\r\n'));
  const exportado = csvHistorial(historial, kpis);
  assert.ok(exportado.includes('"2026-11-29","otro","","1",""'));
  assert.ok(exportado.includes('"2026-12-02","a","Éxito del CI","0","%"'));
  assert.ok(exportado.indexOf('2026-11-25') < exportado.indexOf('2026-12-02'));
});
