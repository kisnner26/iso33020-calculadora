import { hablar as hablarVoz, callar, vozDisponible } from './voz.js';
// Piloto automático: resuelve la actividad paso por paso con los datos reales y deja un borrador que la persona revisa.
// Todo se aplica con deshacer disponible; no se entrega nada: solo se rellena.
import { store } from '../store.js';
import { github } from '../github.js';
import { clickup } from '../clickup.js';
import { resultadoSugerido, autoPropuesta, medirCmmi } from '../evidencia.js';
import { nivelAlcanzado, brechas } from '../calculo.js';
import { accionDe } from '../acciones.js';
import { analizar, NIVELES_CMMI } from '../cmmi.js';
import { RESULTADOS } from '../modelo.js';
import { personas } from '../personas.js';
import { iconos } from './iconos.js';
import { ir } from '../main.js';
import { toast } from './toast.js';
import { sieteSegmentos } from './lcd.js';
import { clic } from './sonido.js';
import { ATRIBUTOS } from '../modelo.js';
import { registrarHito } from '../hitos.js';

const pausa = (ms) => new Promise((r) => setTimeout(r, document.documentElement.dataset.anim === 'ninguna' ? 0 : ms));
const vozOk = vozDisponible;
const hablar = (t) => { if (!vozOk || localStorage.getItem('iso33020:piloto-voz') !== '1') return; hablarVoz(t); };
const delLetra = (l) => (l === 'L' || l === 'F' ? 'alcanzado' : l === 'P' ? 'parcial' : l === 'N' ? 'no' : null);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function abrirPiloto() {
  if (document.getElementById('piloto')) return;
  let mutaciones = 0, cancelar = false;
  const aplicar = (fn) => { store.mutar(fn); mutaciones++; };
  const sonido = () => !!store.get().ajustes.sonido;
  const animado = () => document.documentElement.dataset.anim === 'completa' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dormir = (ms) => new Promise((r) => setTimeout(r, animado() ? ms : 0));
  let teclas = {}; // letra aplicada por atributo, para el teclado animado
  let atributosAplicados = [];

  const PASOS = [
    { t: 'Datos en vivo', d: 'Lee GitHub y ClickUp', async run() {
      await Promise.all([github.refrescar().catch(() => {}), clickup.refrescar().catch(() => {})]);
      const g = github.datos, c = clickup.datos;
      return { ok: !!(g && c), detalle: `${g ? g.ci.total + ' runs de CI, ' + g.pr.fusionados + ' PR fusionados' : 'GitHub sin datos'} · ${c ? c.resumen.total + ' tareas en ClickUp' : 'ClickUp sin datos'}`, revisar: g && c ? [] : ['Faltan datos en vivo: reintenta más tarde'] };
    } },
    { t: 'Pareja', d: 'Comprueba los integrantes', async run() {
      const e = store.get(); if (e.pareja.a && e.pareja.b) return { ok: true, detalle: `${e.pareja.a} y ${e.pareja.b}` };
      let n = 0; try { n = (await personas()).length; } catch { /* sin lista */ }
      return { ok: false, detalle: n ? `${n} personas disponibles` : 'Sin lista de personas', revisar: ['Elige a tu pareja en Proceso (no puedo decidirlo por ti)'], ir: 'proceso' };
    } },
    { t: 'Resultados esperados', d: 'Marca a–f con la evidencia sugerida', async run() {
      const e = store.get(), cambios = {}, sin = [];
      for (const r of RESULTADOS) { if (e.resultados[r.id]) continue; const sg = resultadoSugerido(r.id).estado; if (sg === 'sin') sin.push(r.id); else cambios[r.id] = sg; }
      if (Object.keys(cambios).length) aplicar((s) => Object.assign(s.resultados, cambios));
      return { ok: true, detalle: `${Object.keys(cambios).length} resultados marcados`, revisar: sin.length ? [`Sin datos para los resultados ${sin.join(', ')}`] : [] };
    } },
    { t: 'Atributos ISO 33020', d: 'Letra, justificación y evidencia', async run() {
      const e = store.get(), prop = autoPropuesta().filter((p) => p.letra && !e.ratings[p.id]);
      atributosAplicados = prop.map((p) => ({ id: p.id, letra: p.letra }));
      if (prop.length) aplicar((s) => { for (const p of prop) { s.ratings[p.id] = p.letra; if (!(s.justificaciones[p.id] || '').trim()) s.justificaciones[p.id] = p.justificacion; const l = (s.evidencias[p.id] ||= []); for (const ev of p.evidencias) if (!l.some((x) => x.texto === ev.texto)) l.push({ ...ev, fecha: new Date().toISOString() }); } });
      return { ok: true, detalle: `${prop.length} atributos calificados (borrador)`, revisar: prop.length ? ['Lee y ajusta las justificaciones: son un borrador armado con los datos'] : [] };
    } },
    { t: 'Nivel de capacidad', d: 'Calcula el nivel ISO', async run() {
      const r = nivelAlcanzado(store.get().ratings); return { ok: true, detalle: `Nivel ${r.nivel}${r.razon ? ' · ' + r.razon : ''}`, nivel: r.nivel };
    } },
    { t: 'CMMI', d: 'Valora cada nivel con los datos', async run() {
      const e = store.get(), c = e.cmmi || { manual: {}, juicios: {}, alcance: {} }, { valores, textos } = medirCmmi(), a = analizar(valores, c.manual || {}, c.alcance || {});
      const nuevos = {};
      for (const n of NIVELES_CMMI) {
        if (c.juicios?.[n.nivel]?.est) continue; const p = a.porNivel[n.nivel], est = delLetra(p.letra); if (!est) continue;
        const evid = a.preguntas.filter((x) => x.nivel === n.nivel && x.pct !== null && x.tipo !== 'manual').slice(0, 2).map((x) => textos[x.clave]).filter(Boolean).join('; ');
        nuevos[n.nivel] = { est, just: `Cobertura ${Math.round(p.cob)} % en el nivel ${n.nivel}${evid ? ': ' + evid : ''}. Valoración generada con los datos reales; falta confirmar las preguntas manuales.`.slice(0, 300) };
      }
      if (Object.keys(nuevos).length) aplicar((s) => { s.cmmi ||= { manual: {}, juicios: {}, alcance: {} }; s.cmmi.juicios ||= {}; for (const [k, v] of Object.entries(nuevos)) s.cmmi.juicios[k] = v; });
      const manuales = a.preguntas.filter((x) => x.tipo === 'manual' && x.pct === null).length;
      return { ok: true, detalle: `${Object.keys(nuevos).length} niveles valorados · sugerido ${a.sugerido}`, revisar: manuales ? [`Confirma ${manuales} preguntas manuales en CMMI (Sí o No)`] : [], ir: manuales ? 'cmmi' : null };
    } },
    { t: 'Brechas y mejoras', d: 'Prioriza las acciones', async run() {
      const e = store.get(), b = brechas(e.ratings).slice(0, 3).map((x) => `PA ${x.id}: ${accionDe(x.id, e.acciones[x.id]).accion}`);
      return { ok: true, detalle: b.length ? b.join(' · ') : 'Sin brechas' };
    } },
    { t: 'Informes', d: 'Deja ISO y CMMI listos', async run() { return { ok: true, detalle: 'Informe ISO e Informe CMMI actualizados con lo resuelto' }; } },
  ];


  const d = document.createElement('dialog'); d.id = 'piloto'; d.className = 'piloto-d';
  document.getElementById('ventana').append(d);
  const estado = PASOS.map(() => ({ s: 'pendiente', detalle: '', revisar: [] }));
  const q = (sel) => d.querySelector(sel);
  d.addEventListener('close', () => { callar(); d.remove(); });

  /* ---------- Intro: encendido de la calculadora, cuenta atrás y cascada de teclas ---------- */
  async function intro() {
    d.innerHTML = `<div class="pil-intro" data-e="a"><div class="intro-anillos" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="intro-lcd"><small class="mono" id="in-t">PILOTO AUTOMÁTICO</small><div class="intro-dig" id="in-d" aria-hidden="true">${sieteSegmentos('8888', { alto: 96, ancho: 54, sep: 12 })}</div><p class="mono" id="in-m">ENCENDIENDO…</p></div>
      <div class="intro-teclas" aria-hidden="true">${ATRIBUTOS.map((a, i) => `<span style="--i:${i}" class="mono">${a.id}</span>`).join('')}</div>
      <button type="button" class="btn intro-saltar" id="in-saltar">Saltar</button><div class="intro-flash" aria-hidden="true"></div></div>`;
    let saltar = !animado(); q('#in-saltar').onclick = () => { saltar = true; };
    const esp = (ms) => (saltar ? Promise.resolve() : dormir(ms));
    const dig = (t, o = {}) => { q('#in-d').innerHTML = sieteSegmentos(t, { alto: 96, ancho: 54, sep: 12, ...o }); };
    const msg = (t) => { q('#in-m').textContent = t; };
    // 1) parpadeo de segmentos
    for (const t of ['8888', '    ', '8888', '  8 ', '8888']) { if (saltar) break; dig(t); clic(sonido()); await esp(110); }
    // 2) cascada de teclas mientras se escribe el mensaje
    const ks = [...d.querySelectorAll('.intro-teclas span')];
    msg('LEYENDO DATOS…'); hablar('Piloto automático.');
    for (let i = 0; i < ks.length && !saltar; i++) { ks[i].classList.add('on'); clic(sonido()); await esp(65); }
    // 3) cuenta atrás con onda de choque
    for (const n of [3, 2, 1]) {
      if (saltar) break; dig(' ' + n + ' '); msg(['CALCULANDO…', 'LISTO…', '¡VA!'][3 - n]);
      const raiz = q('.pil-intro'); raiz.classList.remove('onda'); void raiz.offsetWidth; raiz.classList.add('onda'); clic(sonido()); await esp(520);
    }
    // 4) destello y paso al panel de trabajo
    q('.pil-intro').classList.add('salida'); await esp(420);
  }

  /* ---------- Panel de trabajo: se construye una vez y se actualiza por partes ---------- */
  function base() {
    const ratings = store.get().ratings; teclas = { ...Object.fromEntries(Object.entries(ratings).map(([k, v]) => [k, v])) };
    d.innerHTML = `<div class="pil entra" data-fase="run"><aside class="pil-lado"><div class="pil-marca"><span class="emb" data-e="pensando" data-t="pil" id="pil-orbe"><span class="emb-lcd"><span class="emb-txt">AUTO</span><u></u></span><span class="emb-keys"><i></i><i></i><i></i><i></i><i></i><i class="on">=</i></span></span><div><b>Piloto automático</b><small class="mono" id="pil-est">TRABAJANDO</small></div></div>
      <ol class="pil-pasos">${PASOS.map((p, i) => `<li data-i="${i}" class="pendiente" style="--i:${i}"><span class="pil-ic" aria-hidden="true">${i + 1}</span><div><b>${p.t}</b><small>${p.d}</small></div></li>`).join('')}</ol></aside>
      <section class="pil-cuerpo"><div class="pil-lcd" aria-live="polite"><small class="mono" id="pil-k">PASO 1 / ${PASOS.length}</small><span class="pil-dig" id="pil-dig"></span><i id="pil-bar"></i></div>
        <h2 id="pil-t">${PASOS[0].t}</h2><p class="pil-nota" id="pil-n">${PASOS[0].d}…</p>
        <div class="pil-ticker mono" aria-hidden="true"><span id="pil-tick-k">LEYENDO</span><b id="pil-tick-t">…</b></div>
        <div class="pil-medio"><div class="pil-cinta"><div class="cinta-cab mono"><span>CINTA DE CÁLCULO</span><span>${new Date().toLocaleDateString('es')}</span></div><div id="cinta-l" aria-live="polite"></div><div class="cinta-borde" aria-hidden="true"></div></div>
          <div class="pil-teclado" aria-label="Atributos calificados"><div class="tec-cab mono">TECLADO ISO</div><div class="tec-grid">${ATRIBUTOS.map((a) => `<span class="tec" data-id="${a.id}" data-l="${teclas[a.id] || ''}"><small class="mono">${a.id}</small><b>${teclas[a.id] || ''}</b></span>`).join('')}</div><div class="tec-nivel mono" id="tec-nivel">NIVEL –</div></div></div>
        <div class="pil-acc" id="pil-acc"><button type="button" class="btn" id="pil-cancelar">Detener</button></div></section></div>`;
    q('#pil-cancelar').onclick = () => { cancelar = true; };
    digitos(0);
  }
  /** Mientras un paso calcula: el visor escanea, el porcentaje avanza solo y el rótulo recorre datos reales. */
  let reloj = null, rueda = null, pctMostrado = 0;
  function empezarCalculo(i) {
    const lcd = q('.pil-lcd'); lcd?.classList.add('calculando');
    const pool = [...Object.values(medirCmmi().textos || {}), ...autoPropuesta().flatMap((p) => p.evidencias.map((e) => e.texto))].filter((t) => t && t !== 'Sin datos');
    const k = ['LEYENDO', 'MIDIENDO', 'COMPARANDO', 'SUMANDO'][i % 4]; q('#pil-tick-k').textContent = k;
    let n = 0; clearInterval(reloj);
    reloj = setInterval(() => { const t = pool.length ? pool[n++ % pool.length] : 'datos del proyecto'; const e = q('#pil-tick-t'); if (e) { e.textContent = t; e.classList.remove('tic'); void e.offsetWidth; e.classList.add('tic'); } }, animado() ? 220 : 9999);
    // El porcentaje sube poco a poco hacia el siguiente hito
    const meta = Math.round((100 * (i + 1)) / PASOS.length) - 2; clearInterval(rueda);
    rueda = setInterval(() => { if (pctMostrado < meta) { pctMostrado++; digitos(pctMostrado, true); const b = q('#pil-bar'); if (b) b.style.width = pctMostrado + '%'; } }, animado() ? 55 : 9999);
    onda(true);
    if (PASOS[i].t === 'Atributos ISO 33020') ruleta(true);
  }
  function pararCalculo() { clearInterval(reloj); clearInterval(rueda); onda(false); q('.pil-lcd')?.classList.remove('calculando'); ruleta(false); }
  /** Onda: un haz recorre el teclado en serpiente mientras la cinta calcula (mismo pulso que el rótulo). */
  let oc = null;
  const SERP = [0, 1, 2, 5, 4, 3, 6, 7, 8];
  function onda(on) {
    clearInterval(oc); const tl = q('.pil-teclado'), ts = [...d.querySelectorAll('.tec')];
    ts.forEach((t) => t.classList.remove('haz', 'haz2')); tl?.classList.toggle('calc', !!on && animado());
    if (!on || !animado()) return;
    let n = 0; oc = setInterval(() => { ts.forEach((t) => t.classList.remove('haz', 'haz2')); ts[SERP[n % 9]]?.classList.add('haz'); ts[SERP[(n + 8) % 9]]?.classList.add('haz2'); n++; const lv = q('#tec-nivel'); if (lv && !lv.classList.contains('listo')) lv.textContent = 'CALC ' + '|/-\\'[n % 4]; }, 110);
  }
  /** Pulso: cada línea impresa en la cinta hace latir el teclado. */
  function pulso() { const tl = q('.pil-teclado'); if (!tl) return; tl.classList.remove('late'); void tl.offsetWidth; tl.classList.add('late'); }
  /** Ruleta del teclado: las teclas sin letra giran N/P/L/F antes de recibir la suya. */
  let giro = null;
  function ruleta(on) {
    clearInterval(giro); const ts = [...d.querySelectorAll('.tec')].filter((t) => !t.dataset.l);
    if (!on || !animado()) { ts.forEach((t) => t.classList.remove('gira')); return; }
    ts.forEach((t) => t.classList.add('gira'));
    giro = setInterval(() => ts.forEach((t) => { if (!t.dataset.l) t.querySelector('b').textContent = 'NPLF'[Math.floor(Math.random() * 4)]; }), 70);
  }
  function digitos(pct, suave) { const e = q('#pil-dig'); if (e) { e.innerHTML = sieteSegmentos(String(pct).padStart(3, ' '), { alto: 64, ancho: 36, sep: 9 }) + '<em class="mono">%</em>'; if (!suave) { e.classList.remove('rueda'); void e.offsetWidth; e.classList.add('rueda'); } } }
  function progreso() { const hechos = estado.filter((x) => x.s === 'hecho' || x.s === 'revisar').length, pct = Math.round((100 * hechos) / PASOS.length); pctMostrado = pct; digitos(pct); const b = q('#pil-bar'); if (b) b.style.width = pct + '%'; return { hechos, pct }; }
  function pasoActual(i) { q('#pil-k').textContent = `PASO ${Math.min(i + 1, PASOS.length)} / ${PASOS.length}`; q('#pil-t').textContent = PASOS[i].t; q('#pil-n').textContent = PASOS[i].d + '…'; }
  function marcar(i, s, detalle) {
    const li = q(`.pil-pasos li[data-i="${i}"]`); li.className = s; if (detalle) li.querySelector('small').textContent = detalle;
    const ic = li.querySelector('.pil-ic'); ic.textContent = s === 'hecho' ? '✓' : s === 'revisar' ? '!' : s === 'corriendo' ? '' : String(i + 1);
    if (s === 'corriendo') li.scrollIntoView?.({ block: 'nearest' });
  }
  /** Línea de la cinta: se «imprime» letra a letra y el papel sube. */
  function linea(i, texto, clase) {
    pulso(); const c = q('#cinta-l'), l = document.createElement('div'); l.className = 'cinta-l nueva ' + clase; l.innerHTML = `<span class="mono">${String(i + 1).padStart(2, '0')}</span><b>${PASOS[i].t}</b><em></em>`; c.append(l);
    const em = l.querySelector('em'); const cuerpo = c.parentElement;
    const escribir = async () => { if (!animado()) { em.textContent = texto; } else { for (let k = 1; k <= texto.length; k += 3) { em.textContent = texto.slice(0, k); cuerpo.scrollTop = cuerpo.scrollHeight; await dormir(12); } em.textContent = texto; } cuerpo.scrollTop = cuerpo.scrollHeight; };
    return escribir();
  }
  async function animarTeclas() {
    let hechas = 0; const lv = q('#tec-nivel');
    for (const { id, letra } of atributosAplicados) {
      const t = q(`.tec[data-id="${id}"]`); if (!t) continue; t.dataset.l = letra; t.querySelector('b').textContent = letra; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); clic(sonido()); hechas++; if (lv) lv.textContent = `${hechas}/${atributosAplicados.length} LISTAS`; pulso(); await dormir(110);
    }
  }
  function confeti() {
    if (!animado()) return; const caja = document.createElement('div'); caja.className = 'confeti'; caja.setAttribute('aria-hidden', 'true');
    const col = ['#f0a33a', '#2fa57c', '#7d8cff', '#e8577e', '#35c4c4', '#fff'];
    for (let i = 0; i < 44; i++) { const p = document.createElement('i'), ang = Math.random() * Math.PI * 2, dist = 140 + Math.random() * 260; p.style.cssText = `--dx:${Math.cos(ang) * dist}px;--dy:${Math.sin(ang) * dist - 80}px;--r:${Math.random() * 720 - 360}deg;background:${col[i % col.length]};animation-delay:${Math.random() * 120}ms`; caja.append(p); }
    q('.pil')?.append(caja); setTimeout(() => caja.remove(), 1800);
  }
  function final() {
    q('.pil').dataset.fase = 'fin';
    const rev = estado.flatMap((x, i) => x.revisar.map((t) => ({ t, ir: x.ir, paso: PASOS[i].t })));
    q('#pil-est').textContent = 'LISTO'; q('#pil-orbe').dataset.e = 'vivo'; q('#pil-k').textContent = 'RESULTADO'; digitos(100); q('#pil-bar').style.width = '100%';
    q('#pil-t').textContent = rev.length ? 'Borrador listo, falta tu revisión' : 'Todo resuelto';
    q('#pil-n').textContent = 'Lo rellené con tus datos reales. Es un borrador: léelo antes de entregarlo. Puedes deshacerlo.';
    const nivel = nivelAlcanzado(store.get().ratings).nivel; q('#tec-nivel').textContent = `NIVEL ${nivel}`; q('#tec-nivel').classList.add('listo');
    q('#pil-acc').innerHTML = `${rev.length ? `<ul class="pil-rev">${rev.map((r) => `<li><span>${esc(r.t)}</span>${r.ir ? `<button type="button" class="btn" data-ir="${r.ir}">Ir</button>` : ''}</li>`).join('')}</ul>` : ''}
      <div class="pil-botones"><button type="button" class="btn primario" data-ir="calculadora">Revisar en la calculadora</button><button type="button" class="btn" data-ir="informe">Ver informe ISO</button><button type="button" class="btn" data-ir="cmmi">Ver CMMI</button><button type="button" class="btn" id="pil-deshacer">Deshacer lo hecho</button><button type="button" class="btn" id="pil-cerrar">Cerrar</button></div>`;
    d.querySelectorAll('[data-ir]').forEach((b) => (b.onclick = () => { d.close(); ir(b.dataset.ir); }));
    q('#pil-cerrar').onclick = () => d.close();
    q('#pil-deshacer').onclick = () => { for (let i = 0; i < mutaciones; i++) store.deshacer(); mutaciones = 0; toast('Deshecho'); d.close(); };
    confeti(); const s = d.querySelector('.pil-lcd'); s?.classList.add('destello');
  }
  async function iniciar() {
    hablar('Empiezo a resolver la actividad paso por paso.');
    for (let i = 0; i < PASOS.length && !cancelar; i++) {
      pasoActual(i); marcar(i, 'corriendo'); hablar(`${PASOS[i].t}. ${PASOS[i].d}.`); empezarCalculo(i); await dormir(900);
      let r; try { r = await PASOS[i].run(); } catch (err) { r = { ok: false, detalle: 'Error: ' + err.message, revisar: ['Falló este paso'] }; }
      await dormir(PASOS[i].t === 'Atributos ISO 33020' ? 1100 : 450); pararCalculo();
      estado[i] = { s: r.revisar?.length ? 'revisar' : 'hecho', detalle: r.detalle || '', revisar: r.revisar || [], ir: r.ir };
      marcar(i, estado[i].s, r.detalle); await linea(i, r.detalle || '', estado[i].s); progreso(); hablar(r.detalle || '');
      if (PASOS[i].t === 'Atributos ISO 33020') await animarTeclas();
      if (PASOS[i].t === 'Nivel de capacidad' && r.nivel !== undefined) { q('#tec-nivel').textContent = `NIVEL ${r.nivel}`; }
      await dormir(260);
    }
    pararCalculo(); registrarHito('piloto'); final();
    const rev = estado.reduce((n, x) => n + x.revisar.length, 0);
    hablar(rev ? `Terminé. Es un borrador y tienes ${rev} puntos por revisar.` : 'Terminé. Todo quedó resuelto.');
    if (cancelar) toast('Piloto detenido; lo hecho hasta aquí se conserva');
  }
  /** Vista previa: qué va a cambiar antes de tocar nada. */
  function previa() {
    const e = store.get(), prop = autoPropuesta().filter((p) => p.letra && !e.ratings[p.id]).length;
    const res = RESULTADOS.filter((r) => !e.resultados[r.id] && resultadoSugerido(r.id).estado !== 'sin').length;
    const jui = NIVELES_CMMI.filter((n) => !e.cmmi?.juicios?.[n.nivel]?.est).length;
    const filas = [['Datos', 'Se leen GitHub y ClickUp (no se escribe nada en ellos)'], ['Pareja', e.pareja.a && e.pareja.b ? 'Ya está registrada' : 'No la decido yo: te la dejo marcada para revisar'], ['Resultados a–f', `${res} se marcarán con la evidencia sugerida`], ['Atributos ISO', `${prop} sin calificar recibirán letra, justificación y evidencia`], ['CMMI', `${jui} niveles recibirán una valoración con los datos`], ['Brechas e informes', 'Se prepararán; no se entrega nada']];
    d.innerHTML = `<div class="pil previa"><section class="pil-cuerpo"><header class="pv-cab"><span class="emb" data-e="vivo"><span class="emb-lcd"><span class="emb-txt">AUTO</span><u></u></span><span class="emb-keys"><i></i><i></i><i></i><i></i><i></i><i class="on">=</i></span></span><div class="pv-lcd"><small class="mono">VISTA PREVIA · NADA SE ENTREGA</small><h2>Esto es lo que voy a hacer<u></u></h2></div></header><p class="pil-nota">Solo rellena un borrador. Lo ya calificado no se toca y todo se puede deshacer.</p>
      <ol class="pv-cinta">${filas.map(([t, x], i) => `<li style="animation-delay:${i * 70}ms"><span class="pv-n mono">${String(i + 1).padStart(2, '0')}</span><b>${t}</b><i class="pv-pts"></i><span class="pv-x">${esc(x)}</span></li>`).join('')}</ol>
      ${vozOk ? `<label class="pil-voz"><input type="checkbox" id="pil-voz" ${localStorage.getItem('iso33020:piloto-voz') === '1' ? 'checked' : ''}> Narrar con voz mientras trabajo</label>` : ''}
      <div class="pv-teclas"><button type="button" class="pv-no" id="pil-no"><span class="mono">C</span>Cancelar</button><button type="button" class="pv-ir" id="pil-ir"><span class="mono">=</span>Empezar</button></div></section></div>`;
    q('#pil-voz')?.addEventListener('change', (ev) => localStorage.setItem('iso33020:piloto-voz', ev.target.checked ? '1' : '0'));
    q('#pil-no').onclick = () => d.close();
    q('#pil-ir').onclick = async () => { await intro(); base(); iniciar(); };
  }
  d.showModal(); previa();
}
