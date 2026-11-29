import { store } from '../store.js';
import { AREAS, NIVELES_CMMI, analizar, nivelDeclarado, juiciosSinTexto, MIN_JUST } from '../cmmi.js';
import { equivalenteCmmi, CMMI } from '../modelo.js';
import { nivelAlcanzado } from '../calculo.js';
import { medirCmmi } from '../evidencia.js';
import { github } from '../github.js';
import { clickup } from '../clickup.js';
import { sieteSegmentos } from '../ui/lcd.js';
import { radarGenerico, anillo, barrasDocPrac } from '../ui/graficos.js';
import { toast } from '../ui/toast.js';
import { ir } from '../main.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const redondo = (v) => (v === null || v === undefined ? '–' : Math.round(v));
const FUENTE = { github: 'GitHub', clickup: 'ClickUp', manual: 'Manual' };
const TIPO = { doc: 'documento', practica: 'práctica', manual: 'confirmar' };
const EST = [['alcanzado', 'Sí'], ['parcial', 'Parcial'], ['no', 'No']];
const delLetra = (l) => (l === 'L' || l === 'F' ? 'alcanzado' : l === 'P' ? 'parcial' : l === 'N' ? 'no' : null);
let nivelAbierto = 2;

export async function montar(el) {
  const cfg = () => { const c = store.get().cmmi || {}; return { manual: c.manual || {}, juicios: c.juicios || {}, alcance: c.alcance || {} }; };
  const mut = (fn, historia = true) => store.mutar((s) => { s.cmmi ||= { manual: {}, juicios: {}, alcance: {} }; s.cmmi.manual ||= {}; s.cmmi.juicios ||= {}; s.cmmi.alcance ||= {}; fn(s.cmmi); }, { historia });

  function calcular() {
    const { valores, textos, urls } = medirCmmi(), c = cfg();
    const a = analizar(valores, c.manual, c.alcance);
    const declarado = nivelDeclarado(c.juicios), sinTexto = juiciosSinTexto(c.juicios);
    const juzgados = NIVELES_CMMI.filter((n) => c.juicios[n.nivel]?.est).length;
    const e = store.get();
    const pasos = [
      { n: 1, t: 'Pareja y proceso', ok: !!(e.pareja.a && e.pareja.b), ancla: 's1' },
      { n: 2, t: 'Guía', ok: a.preguntas.filter((x) => x.tipo === 'manual').every((x) => x.pct !== null) && a.preguntas.some((x) => x.pct !== null && x.tipo !== 'manual'), ancla: 's2' },
      { n: 3, t: 'Evidencia y nivel', ok: juzgados === 4 && !sinTexto.length, ancla: 's3' },
      { n: 4, t: 'Brechas y mejoras', ok: juzgados === 4 && !sinTexto.length && a.brechas.length >= 0, ancla: 's4' },
    ];
    return { v: { valores, textos, urls }, c, a, declarado, sinTexto, juzgados, pasos, e };
  }

  function cabecera(d) {
    const { a, declarado, pasos } = d;
    const eqIso = equivalenteCmmi(nivelAlcanzado(d.e.ratings).nivel);
    return `<div class="stepper" role="list">${pasos.map((p) => `<a role="listitem" class="paso-s ${p.ok ? 'ok' : ''}" href="#/cmmi" data-ancla="${p.ancla}"><span class="num mono">${p.n}</span><b>${p.t}</b><i class="led" aria-label="${p.ok ? 'completo' : 'pendiente'}"></i></a>`).join('')}</div>
      <div class="kpis-c">
        <div class="kpi"><small>Sugerido por datos</small><span>${sieteSegmentos(String(a.sugerido), { alto: 54, ancho: 30, sep: 8 })}</span></div>
        <div class="kpi"><small>Declarado por ti</small><span>${sieteSegmentos(String(declarado), { alto: 54, ancho: 30, sep: 8 })}</span></div>
        <div class="kpi"><small>Cobertura</small><b class="mono">${redondo(a.global)}<em>%</em></b></div>
        <div class="kpi"><small>Documentos / práctica</small><b class="mono">${redondo(a.doc)}<em>/</em>${redondo(a.prac)}</b></div>
        <div class="kpi"><small>ISO ≈ CMMI</small><b class="mono">${nivelAlcanzado(d.e.ratings).nivel}<em>≈</em>${(eqIso.nombre.match(/Nivel (\d)/) || [])[1] || '–'}</b></div>
      </div>`;
  }

  function graficas(d) {
    const { a } = d;
    const radar = AREAS.map((x) => ({ etq: x.nombre, v: a.porArea[x.id] ?? null }));
    const filas = NIVELES_CMMI.map((n) => ({ etq: `Nivel ${n.nivel}`, doc: a.porNivel[n.nivel].doc, prac: a.porNivel[n.nivel].prac }));
    return `<div class="graf-c">
      <section class="panel-i"><h2>Cobertura por área</h2>${radarGenerico(radar)}</section>
      <section class="panel-i"><h2>Por nivel · <span class="ley-d"><i style="background:#7d8cff"></i>documentos</span> <span class="ley-d"><i style="background:#2fa57c"></i>práctica</span></h2>${barrasDocPrac(filas)}
        ${a.soloDocumentos ? '<p class="alerta-c">Más documentos que práctica: no basta con tenerlos para subir de nivel.</p>' : ''}</section>
      <section class="panel-i anillos"><h2>Evidencia</h2><div class="trio"><figure>${anillo(a.global, { etq: 'Total' })}<figcaption>Total</figcaption></figure><figure>${anillo(a.doc, { color: '#7d8cff', etq: 'Documentos' })}<figcaption>Documentos</figcaption></figure><figure>${anillo(a.prac, { etq: 'Práctica' })}<figcaption>Práctica</figcaption></figure></div></section></div>`;
  }

  function paso1(d) {
    const { c, e } = d, gh = github.datos?.repo?.areas, cu = clickup.datos?.resumen?.areas;
    return `<section class="panel-i" id="s1"><h2><span class="n-paso mono">1</span> Pareja y proceso</h2>
      <div class="paso1-c"><div class="pareja-c"><span class="chip-p">${esc(e.pareja.a || 'Integrante 1')}</span><span class="chip-p">${esc(e.pareja.b || 'Integrante 2')}</span><button type="button" class="btn" data-ir="proceso">Editar</button><span class="proc-c">Verificación · pruebas</span></div>
      <div class="areas-c">${AREAS.map((x) => { const on = c.alcance[x.id] !== false; return `<button type="button" class="area-k ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-area="${x.id}"><b>${x.nombre}</b><span class="mono"><em>${gh?.[x.id] ?? '–'}</em> docs <em>${cu?.[x.id] ?? '–'}</em> tareas</span><i class="sw" aria-hidden="true"></i></button>`; }).join('')}</div></div></section>`;
  }

  function paso2(d) {
    const { a, v } = d, preg = a.preguntas.filter((x) => x.nivel === nivelAbierto), cel = (n, ar) => { const g = a.preguntas.filter((x) => x.nivel === n && x.area === ar); const p = g.length ? g.map((x) => x.pct).filter((x) => x !== null) : []; return g.length ? (p.length ? p.reduce((s, x) => s + x, 0) / p.length : null) : undefined; };
    const letraDe = (p) => (p === null || p === undefined ? '' : p > 85 ? 'F' : p > 50 ? 'L' : p > 15 ? 'P' : 'N');
    const heat = `<div class="heat" role="grid"><span></span>${AREAS.map((x) => `<span class="hc">${x.nombre}</span>`).join('')}${NIVELES_CMMI.map((n) => `<button type="button" class="hn ${nivelAbierto === n.nivel ? 'sel' : ''}" data-nivel="${n.nivel}" aria-label="Ver preguntas del nivel ${n.nivel}">N${n.nivel}</button>${AREAS.map((x) => { const p = cel(n.nivel, x.id); return `<span class="celda-h" data-l="${letraDe(p)}" data-x="${p === undefined ? 1 : 0}">${p === undefined ? '' : redondo(p)}</span>`; }).join('')}`).join('')}</div>`;
    const filas = NIVELES_CMMI.map((n) => ({ etq: `Nivel ${n.nivel}`, doc: a.porNivel[n.nivel].doc, prac: a.porNivel[n.nivel].prac }));
    return `<div class="graf-c">
      <section class="panel-i"><h2>Cobertura por área</h2>${radarGenerico(radar)}</section>
      <section class="panel-i"><h2>Por nivel · <span class="ley-d"><i style="background:#7d8cff"></i>documentos</span> <span class="ley-d"><i style="background:#2fa57c"></i>práctica</span></h2>${barrasDocPrac(filas)}
        ${a.soloDocumentos ? '<p class="alerta-c">Más documentos que práctica: no basta con tenerlos para subir de nivel.</p>' : ''}</section>
      <section class="panel-i anillos"><h2>Evidencia</h2><div class="trio"><figure>${anillo(a.global, { etq: 'Total' })}<figcaption>Total</figcaption></figure><figure>${anillo(a.doc, { color: '#7d8cff', etq: 'Documentos' })}<figcaption>Documentos</figcaption></figure><figure>${anillo(a.prac, { etq: 'Práctica' })}<figcaption>Práctica</figcaption></figure></div></section></div>`;
  }

  function paso1(d) {
    const { c, e } = d, gh = github.datos?.repo?.areas, cu = clickup.datos?.resumen?.areas;
    return `<section class="panel-i" id="s1"><h2><span class="n-paso mono">1</span> Pareja y proceso</h2>
      <div class="paso1-c"><div class="pareja-c"><span class="chip-p">${esc(e.pareja.a || 'Integrante 1')}</span><span class="chip-p">${esc(e.pareja.b || 'Integrante 2')}</span><button type="button" class="btn" data-ir="proceso">Editar</button><span class="proc-c">Verificación · pruebas</span></div>
      <div class="areas-c">${AREAS.map((x) => { const on = c.alcance[x.id] !== false; return `<button type="button" class="area-k ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-area="${x.id}"><b>${x.nombre}</b><span class="mono"><em>${gh?.[x.id] ?? '–'}</em> docs <em>${cu?.[x.id] ?? '–'}</em> tareas</span><i class="sw" aria-hidden="true"></i></button>`; }).join('')}</div></div></section>`;
  }

  function paso2(d) {
    const { a, v } = d, preg = a.preguntas.filter((x) => x.nivel === nivelAbierto), cel = (n, ar) => { const g = a.preguntas.filter((x) => x.nivel === n && x.area === ar); const p = g.length ? g.map((x) => x.pct).filter((x) => x !== null) : []; return g.length ? (p.length ? p.reduce((s, x) => s + x, 0) / p.length : null) : undefined; };
    const heat = `<div class="heat" role="grid"><span></span>${AREAS.map((x) => `<span class="hc">${x.nombre}</span>`).join('')}${NIVELES_CMMI.map((n) => `<button type="button" class="hn ${nivelAbierto === n.nivel ? 'sel' : ''}" data-nivel="${n.nivel}">N${n.nivel}</button>${AREAS.map((x) => { const p = cel(n.nivel, x.id); return `<span class="celda-h" data-l="${p === undefined ? 'x' : p === null ? '' : a.preguntas.find((q) => q.nivel === n.nivel && q.area === x.id && p === p) ? (p > 85 ? 'F' : p > 50 ? 'L' : p > 15 ? 'P' : 'N') : ''}">${p === undefined ? '' : redondo(p)}</span>`; }).join('')}`).join('')}</div>`;
    const filas = preg.map((x) => { const t = v.textos[x.clave]; const url = v.urls[x.clave];
      return `<div class="q-fila" data-l="${x.letra || ''}"><span class="q-led" aria-hidden="true"></span><span class="q-t">${esc(x.texto)}</span><span class="q-chips"><i>${TIPO[x.tipo]}</i><i>${FUENTE[x.fuente]}</i></span>
        ${x.tipo === 'manual' ? `<span class="q-man"><button type="button" class="op ${a.preguntas.find((q) => q.id === x.id).pct === 100 ? 'sel' : ''}" data-man="${x.id}" data-v="1">Sí</button><button type="button" class="op ${a.preguntas.find((q) => q.id === x.id).pct === 0 ? 'sel' : ''}" data-man="${x.id}" data-v="0">No</button></span>`
        : `<span class="q-v mono">${x.pct === null ? 'sin datos' : redondo(x.pct) + ' %'}</span><span class="q-d" title="${esc(t || '')}">${esc(t || '')}${url && x.pct !== null ? ` <a href="${esc(url)}" target="_blank" rel="noopener" aria-label="abrir evidencia">↗</a>` : ''}</span>`}</div>`; }).join('');
    return `<section class="panel-i" id="s2"><h2><span class="n-paso mono">2</span> Guía y evidencia</h2><div class="guia-c">${heat}<div class="qs"><div class="q-cab"><b>Nivel ${nivelAbierto} · ${NIVELES_CMMI.find((n) => n.nivel === nivelAbierto).nombre}</b><span class="mono">${a.porNivel[nivelAbierto].medidas}/${a.porNivel[nivelAbierto].total} medidas</span></div>${filas || '<p class="nota-t">Sin preguntas en las áreas elegidas.</p>'}</div></div></section>`;
  }

  function paso3(d) {
    const { a, c, declarado } = d;
    return `<section class="panel-i" id="s3"><h2><span class="n-paso mono">3</span> Evidencia y nivel</h2>
      <div class="juicios">${NIVELES_CMMI.map((n) => { const p = a.porNivel[n.nivel], j = c.juicios[n.nivel] || {}, sug = delLetra(p.letra), len = (j.just || '').trim().length; return `<div class="juicio" data-n="${n.nivel}">
        <div class="j-nivel"><b class="mono">N${n.nivel}</b><small>${n.nombre}</small></div>
        <div class="j-barra" aria-label="Cobertura ${redondo(p.cob)} %"><i style="width:${p.cob ?? 0}%" data-l="${p.letra || ''}"></i><span class="mono">${redondo(p.cob)}%</span></div>
        <div class="grupo" role="radiogroup" aria-label="Nivel ${n.nivel} alcanzado">${EST.map(([k, t]) => `<button type="button" role="radio" aria-checked="${j.est === k}" class="op ${j.est === k ? 'sel' : ''} ${!j.est && sug === k ? 'sug' : ''}" data-est="${k}">${t}</button>`).join('')}</div>
        <div class="j-just"><input type="text" maxlength="300" placeholder="Por qué (evidencia observable)" value="${esc(j.just || '')}" aria-label="Justificación del nivel ${n.nivel}"><small class="mono ${len < MIN_JUST && j.est ? 'falta' : ''}">${len}/${MIN_JUST}</small></div></div>`; }).join('')}</div>
      <div class="j-pie"><div class="declarado"><small>Nivel declarado</small>${sieteSegmentos(String(declarado), { alto: 40, ancho: 22, sep: 6 })}<b>${CMMI.find((x) => x.iso === declarado)?.nombre || ''}</b></div><button type="button" class="btn" id="usar-sug">Usar sugerencias de los datos</button></div></section>`;
  }

  function paso4(d) {
    const { a } = d;
    const barra = (x) => `<i class="mb" data-l="${x.letra || ''}"><b style="width:${x.pct ?? 0}%"></b></i>`;
    return `<section class="panel-i" id="s4"><h2><span class="n-paso mono">4</span> Fortalezas, brechas y mejoras</h2><div class="fb">
      <div><h3 class="sub-c">Fortalezas</h3>${a.fortalezas.map((x) => `<div class="fb-f"><span>${esc(x.texto)}</span>${barra(x)}<em class="mono">${redondo(x.pct)}</em></div>`).join('') || '<p class="nota-t">Aún sin datos.</p>'}</div>
      <div><h3 class="sub-c">Brechas y acción</h3>${a.brechas.map((x) => `<div class="fb-b"><span class="nv mono">N${x.nivel}</span><div><b>${esc(x.texto)}</b><small>${esc(x.mejora)}</small></div>${barra(x)}</div>`).join('') || '<p class="nota-t">Sin brechas visibles.</p>'}</div></div>
      <div class="j-pie"><button type="button" class="btn" id="copiar-plan">Copiar plan de mejora</button><button type="button" class="btn primario" data-ir="informe">Ver informe</button></div></section>`;
  }

  function pintar() {
    const d = calcular(); el._d = d;
    el.innerHTML = `<div class="hoja cmmi-v"><header class="tab-cab"><div><span class="marca-k">Actividad de aplicación</span><h1>CMMI</h1></div><p>Cuatro pasos con datos reales de GitHub y ClickUp.</p></header>
      <div id="cab-c">${cabecera(d)}</div>${graficas(d)}
      ${paso1(d)}${paso2(d)}${paso3(d)}${paso4(d)}</div>`;
    enlazar();
  }
  function ligero() { const d = calcular(); el._d = d; const cab = el.querySelector('#cab-c'); if (cab) cab.innerHTML = cabecera(d); enlazarCab(); }

  function enlazarCab() {
    el.querySelectorAll('[data-ancla]').forEach((b) => (b.onclick = (ev) => { ev.preventDefault(); el.querySelector('#' + b.dataset.ancla)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  }
  function enlazar() {
    enlazarCab();
    el.querySelectorAll('[data-ir]').forEach((b) => (b.onclick = () => ir(b.dataset.ir)));
    el.querySelectorAll('[data-area]').forEach((b) => (b.onclick = () => mut((c) => { c.alcance[b.dataset.area] = !(c.alcance[b.dataset.area] !== false); })));
    el.querySelectorAll('[data-nivel]').forEach((b) => (b.onclick = () => { nivelAbierto = +b.dataset.nivel; pintar(); }));
    el.querySelectorAll('[data-man]').forEach((b) => (b.onclick = () => mut((c) => { c.manual[b.dataset.man] = b.dataset.v === '1'; })));
    el.querySelectorAll('.juicio').forEach((j) => {
      const n = +j.dataset.n;
      j.querySelectorAll('[data-est]').forEach((b) => (b.onclick = () => mut((c) => { (c.juicios[n] ||= {}).est = b.dataset.est; })));
      const inp = j.querySelector('input');
      inp.addEventListener('input', () => { mut((c) => { (c.juicios[n] ||= {}).just = inp.value; }, false); const len = inp.value.trim().length, s = j.querySelector('.j-just small'); s.textContent = `${len}/${MIN_JUST}`; s.classList.toggle('falta', len < MIN_JUST); });
    });
    el.querySelector('#usar-sug')?.addEventListener('click', () => { const d = el._d; mut((c) => { for (const n of NIVELES_CMMI) { const s = delLetra(d.a.porNivel[n.nivel].letra); if (s) (c.juicios[n.nivel] ||= {}).est = s; } }); toast('Sugerencias aplicadas; escribe la justificación de cada nivel'); });
    el.querySelector('#copiar-plan')?.addEventListener('click', async () => {
      const d = el._d, t = d.a.brechas.map((x) => `- N${x.nivel} ${x.texto}: ${x.mejora}`).join('\n');
      try { await navigator.clipboard.writeText(`Plan de mejora (CMMI)\n${t}`); toast('Plan copiado'); } catch { toast('El navegador bloqueó el portapapeles'); }
    });
  }

  pintar();
  // Los datos en vivo y los cambios de estado repintan; al escribir una justificación solo se actualiza la cabecera.
  const alCambiar = () => { if (el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') ligero(); else pintar(); };
  const baja = store.suscribir(alCambiar);
  addEventListener('vivo', pintar);
  return () => { baja(); removeEventListener('vivo', pintar); };
}
