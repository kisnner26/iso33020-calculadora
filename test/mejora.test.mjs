import test from 'node:test';
import assert from 'node:assert/strict';
import { SQA_INICIAL, borradorSqa, completitudSqa, puertasSqa, riesgosDe, ctxClickUp, dpmoDeClickUp, rachaCi, tasaAcumulada, lineaBase, compararBase, dpmo, nivelSigma, rendimiento, estadoKpi, cumplimiento, medirKpis, resumenKpis, tendencia, registrarMedicion, serieDe, borradorCiclo, avanceCiclo, construirMarkdownMejora, CICLOS, KPIS } from '../js/mejora.js';

test('dpmo: defectos por millón de oportunidades', () => {
  assert.equal(dpmo(42, 500, 6), 14000);
  assert.equal(dpmo(0, 100, 1), 0);
  assert.equal(dpmo(1, 0, 1), null);
  assert.equal(dpmo('x', 10, 1), null);
});
test('nivel sigma coincide con la tabla clásica (con desplazamiento de 1,5)', () => {
  const casos = [[691462, 1], [308538, 2], [66807, 3], [6210, 4], [233, 5], [3.4, 6]];
  for (const [d, s] of casos) assert.ok(Math.abs(nivelSigma(d) - s) < 0.02, `${d} → ${nivelSigma(d)}`);
  assert.equal(nivelSigma(null), null);
  assert.equal(nivelSigma(0), 6);
  assert.ok(Math.abs(rendimiento(14000) - 98.6) < 1e-9);
});
test('estadoKpi y cumplimiento respetan el sentido de la meta', () => {
  assert.equal(estadoKpi(90, 85, 'mayor'), 'ok');
  assert.equal(estadoKpi(72, 85, 'mayor'), 'alerta');
  assert.equal(estadoKpi(30, 85, 'mayor'), 'mal');
  assert.equal(estadoKpi(250, 300, 'menor'), 'ok');
  assert.equal(estadoKpi(350, 300, 'menor'), 'alerta');
  assert.equal(estadoKpi(900, 300, 'menor'), 'mal');
  assert.equal(estadoKpi(null, 85, 'mayor'), 'sin');
  assert.equal(cumplimiento(50, 100, 'mayor'), 50);
  assert.equal(cumplimiento(600, 300, 'menor'), 50);
  assert.equal(cumplimiento(300, 100, 'mayor'), 100);
});
const G = { ci: { tasa: 32, durMedia: 260 }, pr: { testingOkPct: 100, revisionPct: 80, medianaHoras: 10 }, bugs: 3, repo: { pruebas: 4 } };
const C = { total: 100, cerradas: 60, abiertas: 40, vencidas_abiertas: 10, relacionadas_con_pruebas: 25 };
test('medirKpis combina GitHub, ClickUp, nivel y KPI propios', () => {
  const k = medirKpis({ g: G, c: C, e: { nivel: 2 } }, { 'ci-exito': 30 }, [{ id: 'x1', nombre: 'Cobertura', valor: 70, meta: 80, mejor: 'mayor', unidad: '%' }]);
  const por = (id) => k.find((x) => x.id === id);
  assert.equal(por('ci-exito').estado, 'ok');           // meta editada a 30
  assert.equal(por('ci-dur').estado, 'ok');
  assert.equal(por('tareas-cierre').valor, 60);
  assert.equal(por('tareas-vencidas').valor, 25);
  assert.equal(por('x1').estado, 'alerta');
  assert.equal(por('nivel-iso').valor, 2);
  assert.equal(k.length, KPIS.length + 1);
  const r = resumenKpis(k);
  assert.equal(r.ok + r.alerta + r.mal + r.sin, k.length);
  assert.ok(r.salud >= 0 && r.salud <= 100);
});
test('sin datos todo queda en gris y no revienta', () => {
  const k = medirKpis({ g: null, c: null, e: null });
  assert.ok(k.every((x) => x.estado === 'sin'));
  assert.equal(resumenKpis(k).salud, null);
});
test('historial: una medición por día y tendencia', () => {
  const k = medirKpis({ g: G, c: C, e: { nivel: 2 } });
  let h = registrarMedicion([], k, '2026-11-29');
  h = registrarMedicion(h, k, '2026-11-29');
  assert.equal(h.length, 1);
  const k2 = medirKpis({ g: { ...G, ci: { tasa: 50, durMedia: 200 } }, c: C, e: { nivel: 2 } });
  h = registrarMedicion(h, k2, '2026-11-30');
  assert.deepEqual(serieDe(h, 'ci-exito'), [32, 50]);
  assert.equal(tendencia(serieDe(h, 'ci-exito'), 'mayor'), 'mejora');
  assert.equal(tendencia(serieDe(h, 'ci-dur'), 'menor'), 'mejora');
  assert.equal(tendencia([5], 'mayor'), null);
  assert.equal(registrarMedicion([], medirKpis({}), '2026-11-30').length, 0);
});
test('ciclos: borradores completos y avance', () => {
  for (const m of Object.keys(CICLOS)) for (const caso of ['form', 'login', 'ci']) {
    const b = borradorCiclo(m, caso, medirKpis({ g: G, c: C, e: { nivel: 1 } }));
    for (const f of CICLOS[m].fases) assert.ok(b[f.id]?.length > 20, `${m}/${caso}/${f.id}`);
  }
  assert.equal(avanceCiclo('PDCA', {}), 0);
  const b = borradorCiclo('PDCA', 'form');
  assert.ok(avanceCiclo('PDCA', { texto: { PDCA: b } }) > 0);
  const lista = Object.fromEntries(CICLOS.PDCA.fases.map((f) => [f.id, f.lista.map(() => true)]));
  assert.equal(avanceCiclo('PDCA', { texto: { PDCA: b }, lista: { PDCA: lista } }), 100);
});
test('markdown de mejora incluye KPI, DPMO, ciclo y SQA', () => {
  const k = medirKpis({ g: G, c: C, e: { nivel: 2 } });
  const e = { pareja: { a: 'A', b: 'B' }, fecha: '2026-11-30', mejora: { dpmo: { caso: 'x', defectos: 42, unidades: 500, oportunidades: 6 }, ciclo: { metodo: 'PDCA', texto: { PDCA: borradorCiclo('PDCA', 'form') } }, sqa: { objetivo: 'obj', estandares: ['25010'], actividades: ['ci'], roles: {} } } };
  const md = construirMarkdownMejora(e, k, 'aviso');
  for (const t of ['## 1. KPI', '14.000', 'Nivel sigma', '## 3. Ciclo de mejora PDCA', '## 4. Plan de aseguramiento', 'ISO/IEC 25010', 'aviso']) assert.ok(md.includes(t), t);
});

test('datos reales de ClickUp y GitHub alimentan KPI, DPMO y comparación', () => {
  const cu = { resumen: { total: 100, cerradas: 60, abiertas: 40, vencidas_abiertas: 10, relacionadas_con_pruebas: 25, por_estado: { blocked: 8 }, tiempo_medio_cierre_h: 100, con_asignado_pct: 96 }, listas: { a: { nombre: 'Bugs', total: 7, abiertas: 2 }, b: { nombre: 'Sprint', total: 93, abiertas: 5 } } };
  const k = medirKpis({ g: { ...G, pr: { ...G.pr, abiertos: 12 } }, c: ctxClickUp(cu), e: { nivel: 2 } });
  const por = (id) => k.find((x) => x.id === id);
  assert.equal(por('tareas-bloqueadas').valor, 8); assert.equal(por('tareas-bloqueadas').estado, 'mal');
  assert.equal(por('tiempo-cierre').estado, 'ok'); assert.equal(por('asignadas').estado, 'ok');
  assert.equal(por('bugs-clickup').valor, 2); assert.equal(por('pr-abiertos').estado, 'alerta');
  assert.deepEqual(dpmoDeClickUp(cu), { defectos: 7, unidades: 93, oportunidades: 1 });
  assert.equal(dpmoDeClickUp({}), null);
  assert.equal(tasaAcumulada([{ ok: true }, { ok: false }, { ok: true }, { ok: true }]).at(-1), 75);
  assert.equal(rachaCi({ serie: Array.from({ length: 40 }, () => ({ ok: true })) }, 28).length, 28);
  const base = lineaBase(k, '2026-11-30'), k2 = medirKpis({ g: { ...G, bugs: 1 }, c: ctxClickUp(cu), e: { nivel: 2 } });
  const cmp = compararBase(base, k2);
  assert.equal(cmp.find((x) => x.id === 'bugs').mejora, 'mejora');
  assert.equal(cmp.find((x) => x.id === 'ci-exito').mejora, 'igual');
  assert.deepEqual(compararBase(null, k2), []);
});

test('SQA: completitud, puertas de calidad, riesgos y borrador', () => {
  assert.equal(completitudSqa(SQA_INICIAL()).hechas, 3);   // estándares, actividades y métricas ya traen valores
  const k = medirKpis({ g: G, c: ctxClickUp({ resumen: C, listas: {} }), e: { nivel: 2 } });
  const bd = borradorSqa({ pareja: { a: 'Ana', b: 'Beto' } }, k, ['Ana', 'Beto', 'Caro']);
  const q = { ...SQA_INICIAL(), ...bd };
  const c = completitudSqa(q);
  assert.equal(c.pct, 100, JSON.stringify(c.lista.filter((x) => !x.ok)));
  assert.ok(q.riesgos.length > 0 && q.riesgos.every((r) => r.m.length > 5));
  const pu = puertasSqa(q, k);
  assert.ok(pu.total === q.kpis.length && pu.ok <= pu.medidas);
  assert.deepEqual(riesgosDe({ riesgos: 'texto antiguo largo' }), [{ t: 'texto antiguo largo', m: '', n: 'medio' }]);
  assert.deepEqual(riesgosDe({}), []);
});

test('práctica: herramientas, ISO 25010 y proceso cubiertos con KPI reales', async () => {
  const P = await import('../js/practica.js');
  const k = medirKpis({ g: G, c: ctxClickUp({ resumen: C, listas: {} }), e: { nivel: 2 } });
  assert.equal(P.HERRAMIENTAS[0].id, 'propia');
  assert.ok(P.puntaje(P.HERRAMIENTAS[0]) > P.puntaje(P.HERRAMIENTAS[1]));
  const iso = P.coberturaIso(k);
  assert.equal(iso.length, 8);
  assert.ok(iso.every((c) => c.subs.length >= 2 && c.propuestos.length >= 1));
  assert.ok(iso.filter((c) => c.cubierta).length === 4);
  const proc = P.coberturaProceso(k);
  assert.equal(proc.length, 7);
  assert.ok(proc.find((x) => x.etapa === 'Pruebas').activos.length >= 2);
  assert.ok(P.propuestosTodos().length >= 15);
  const pasos = P.pasosConfiguracion({ github: G, clickup: { resumen: C }, kpis: k, historial: [{ f: 'x' }] });
  assert.ok(pasos.every((p) => p.ok));
  const md = P.construirMarkdownPractica({ pareja: { a: 'A', b: 'B' }, fecha: '2026-11-30', mejora: { practica: { herramienta: 'grafana', checks: { t1: true } } } }, k, { github: G, clickup: { resumen: C } }, 'aviso');
  for (const t of ['## 1. Herramienta', 'Grafana', '## 2. Aspectos de calidad', 'Fiabilidad', '## 3. Aspectos del proceso', 'Integración y entrega', '- [x] Investigar', '- [ ] Identificar aspectos de calidad']) assert.ok(md.includes(t), t);
});

test('documentación: cada KPI tiene definición, dato, procedimiento, frecuencia e interpretación', async () => {
  const D = await import('../js/documentacion.js');
  for (const k of KPIS) {
    const d = D.DOC_KPI[k.id];
    assert.ok(d, `falta documentación de ${k.id}`);
    for (const c of ['def', 'dato', 'proc', 'frec', 'alto', 'bajo', 'porMeta']) assert.ok(d[c]?.length > 15, `${k.id}.${c}`);
  }
  assert.ok(D.ASPECTO.incluye.length >= 4 && D.ASPECTO.excluye.length >= 2 && D.ASPECTO.importancia.length >= 2);
  const k = medirKpis({ g: G, c: ctxClickUp({ resumen: C, listas: {} }), e: { nivel: 2 } })[0];
  assert.match(D.criterioSemaforo(k).ok, /≥/);
  assert.ok(D.VISUALIZACIONES.length >= 8 && D.RELACIONES.length >= 5);
});
