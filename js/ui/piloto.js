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
import { registrarHito } from '../hitos.js';

const pausa = (ms) => new Promise((r) => setTimeout(r, document.documentElement.dataset.anim === 'ninguna' ? 0 : ms));
const vozOk = typeof speechSynthesis !== 'undefined';
const hablar = (t) => { if (!vozOk || localStorage.getItem('iso33020:piloto-voz') !== '1') return; try { const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; u.rate = 1.05; speechSynthesis.speak(u); } catch { /* sin voz */ } };
const delLetra = (l) => (l === 'L' || l === 'F' ? 'alcanzado' : l === 'P' ? 'parcial' : l === 'N' ? 'no' : null);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function abrirPiloto() {
  if (document.getElementById('piloto')) return;
  let mutaciones = 0, cancelar = false;
  const aplicar = (fn) => { store.mutar(fn); mutaciones++; };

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
  const pintar = (fin) => {
    const hechos = estado.filter((x) => x.s === 'hecho' || x.s === 'revisar').length, pct = Math.round((100 * hechos) / PASOS.length);
    const rev = estado.flatMap((x, i) => x.revisar.map((t) => ({ t, ir: x.ir, paso: PASOS[i].t })));
    d.innerHTML = `<div class="pil"><aside class="pil-lado"><div class="pil-marca"><span class="orbe" data-e="${fin ? 'vivo' : 'pensando'}"><i></i><i></i><b>${iconos.piloto.replace(/width="22" height="22"/, 'width="26" height="26"')}</b></span><div><b>Piloto automático</b><small class="mono">${fin ? 'LISTO' : 'TRABAJANDO'}</small></div></div>
      <ol class="pil-pasos">${PASOS.map((p, i) => `<li class="${estado[i].s}"><span class="pil-ic" aria-hidden="true">${estado[i].s === 'hecho' ? '✓' : estado[i].s === 'revisar' ? '!' : estado[i].s === 'corriendo' ? '' : i + 1}</span><div><b>${p.t}</b><small>${estado[i].detalle ? esc(estado[i].detalle) : p.d}</small></div></li>`).join('')}</ol></aside>
      <section class="pil-cuerpo"><div class="pil-lcd" aria-live="polite"><small class="mono">${fin ? 'RESULTADO' : `PASO ${Math.min(hechos + 1, PASOS.length)} / ${PASOS.length}`}</small><b class="mono">${pct}<em>%</em></b><i style="width:${pct}%"></i></div>
        ${fin ? `<h2>${rev.length ? 'Borrador listo, falta tu revisión' : 'Todo resuelto'}</h2><p class="pil-nota">Lo rellené con tus datos reales. Es un borrador: léelo antes de entregarlo. Puedes deshacerlo.</p>
          ${rev.length ? `<ul class="pil-rev">${rev.map((r) => `<li><span>${esc(r.t)}</span>${r.ir ? `<button type="button" class="btn" data-ir="${r.ir}">Ir</button>` : ''}</li>`).join('')}</ul>` : ''}
          <div class="pil-acc"><button type="button" class="btn primario" data-ir="calculadora">Revisar en la calculadora</button><button type="button" class="btn" data-ir="informe">Ver informe ISO</button><button type="button" class="btn" data-ir="cmmi">Ver CMMI</button><button type="button" class="btn" id="pil-deshacer">Deshacer lo hecho</button><button type="button" class="btn" id="pil-cerrar">Cerrar</button></div>`
        : `<h2>${esc(PASOS[Math.min(hechos, PASOS.length - 1)].t)}</h2><p class="pil-nota">${esc(PASOS[Math.min(hechos, PASOS.length - 1)].d)}…</p>
          <div class="pil-cinta" aria-live="polite"><div class="cinta-cab mono"><span>CINTA DE CÁLCULO</span><span>${new Date().toLocaleDateString('es')}</span></div>${estado.map((x, i) => (x.s === 'pendiente' ? '' : `<div class="cinta-l ${x.s}"><span class="mono">${String(i + 1).padStart(2, '0')}</span><b>${PASOS[i].t}</b><em>${x.s === 'corriendo' ? 'trabajando…' : esc(x.detalle)}</em></div>`)).join('')}<div class="cinta-borde" aria-hidden="true"></div></div>
          <div class="pil-acc"><button type="button" class="btn" id="pil-cancelar">Detener</button></div>`}</section></div>`;
    d.querySelectorAll('[data-ir]').forEach((b) => (b.onclick = () => { d.close(); ir(b.dataset.ir); }));
    d.querySelector('#pil-cerrar')?.addEventListener('click', () => d.close());
    d.querySelector('#pil-cancelar')?.addEventListener('click', () => { cancelar = true; });
    d.querySelector('#pil-deshacer')?.addEventListener('click', () => { for (let i = 0; i < mutaciones; i++) store.deshacer(); mutaciones = 0; toast('Deshecho'); d.close(); });
  };
  d.addEventListener('close', () => { try { if (vozOk) speechSynthesis.cancel(); } catch { /* sin voz */ } d.remove(); });
  async function iniciar() {
    hablar('Empiezo a resolver la actividad paso por paso.');
    for (let i = 0; i < PASOS.length && !cancelar; i++) {
      estado[i].s = 'corriendo'; pintar(false); hablar(`${PASOS[i].t}. ${PASOS[i].d}.`); await pausa(650);
      let r; try { r = await PASOS[i].run(); } catch (err) { r = { ok: false, detalle: 'Error: ' + err.message, revisar: ['Falló este paso'] }; }
      estado[i] = { s: r.revisar?.length ? 'revisar' : 'hecho', detalle: r.detalle || '', revisar: r.revisar || [], ir: r.ir }; pintar(false); hablar(r.detalle || ''); await pausa(380);
    }
    registrarHito('piloto'); pintar(true);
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
    d.innerHTML = `<div class="pil previa"><section class="pil-cuerpo"><small class="mono pil-k">VISTA PREVIA</small><h2>Esto es lo que voy a hacer</h2><p class="pil-nota">Solo rellena un borrador. Lo ya calificado no se toca y todo se puede deshacer.</p>
      <ul class="pil-prev">${filas.map(([t, x]) => `<li><b>${t}</b><span>${esc(x)}</span></li>`).join('')}</ul>
      ${vozOk ? `<label class="pil-voz"><input type="checkbox" id="pil-voz" ${localStorage.getItem('iso33020:piloto-voz') === '1' ? 'checked' : ''}> Narrar con voz mientras trabajo</label>` : ''}
      <div class="pil-acc"><button type="button" class="btn primario" id="pil-ir">Empezar</button><button type="button" class="btn" id="pil-no">Cancelar</button></div></section></div>`;
    d.querySelector('#pil-voz')?.addEventListener('change', (ev) => localStorage.setItem('iso33020:piloto-voz', ev.target.checked ? '1' : '0'));
    d.querySelector('#pil-no').onclick = () => d.close();
    d.querySelector('#pil-ir').onclick = () => { pintar(false); iniciar(); };
  }
  d.showModal(); previa();
}
