import { store } from '../store.js';
import { CMMI, ATRIBUTOS, equivalenteCmmi } from '../modelo.js';
import { nivelAlcanzado, contarCalificados, sinJustificacion } from '../calculo.js';
import { sieteSegmentos } from '../ui/lcd.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function montar(el) {
  el.innerHTML = `<div class="hoja"><header class="tab-cab"><div><span class="marca-k">Actividad de clase</span><h1>CMMI</h1></div>
    <p>Referencia breve para ubicar el proceso en la escala de madurez. No sustituye la evaluación: el nivel se justifica con evidencia, no por tener documentos o herramientas.</p></header>
    <div class="cmmi-hero"><section class="panel-i" id="cm-eq"></section><section class="panel-i"><h2>Diferencia clave</h2>
      <div class="cmmi-dif"><div><b>ISO/IEC 33020</b><p>Mide la <em>capacidad de un proceso</em>, atributo por atributo (N, P, L, F).</p></div><div><b>CMMI</b><p>Mide la <em>madurez de la organización</em> y sus áreas de proceso.</p></div></div>
      <p class="nota-t">Por eso la equivalencia es aproximada y sirve solo para ubicarse.</p></section></div>
    <h2 class="sub-g">Escala de madurez</h2><div class="cmmi-esc" id="cm-esc" role="list"></div>
    <h2 class="sub-g">Pasos de la actividad</h2><div class="cmmi-pasos" id="cm-pasos"></div></div>`;
  function pintar() {
    const e = store.get(), n = nivelAlcanzado(e.ratings).nivel, eq = equivalenteCmmi(n);
    const faltaJ = sinJustificacion(e.ratings, e.justificaciones).length, cal = contarCalificados(e.ratings);
    const hayBrechas = ATRIBUTOS.some((a) => e.ratings[a.id] && e.ratings[a.id] !== 'F');
    el.querySelector('#cm-eq').innerHTML = `<h2>Tu nivel</h2><div class="cmmi-eq"><div class="nivel-lcd"><span>${sieteSegmentos(String(n), { alto: 80, ancho: 44 })}</span><div><small>ISO 33020</small><b>Nivel ${n}</b></div></div>
      <span class="aprox" aria-label="aproximadamente">≈</span><div class="eq-cm"><small>CMMI</small><b>${esc(eq.nombre)}</b><p>${esc(eq.nota)}</p></div></div>`;
    el.querySelector('#cm-esc').innerHTML = CMMI.map((c) => `<div role="listitem" class="${c.iso === n ? 'act' : c.iso < n ? 'hecho' : ''}"><span class="mono">ISO ${c.iso}</span><b>${esc(c.nombre)}</b><small>${esc(c.nota)}</small></div>`).join('');
    const pasos = [
      ['1', 'Pareja y proceso delimitados', !!(e.pareja.a && e.pareja.b), 'Registra la pareja en Proceso.'],
      ['2', 'Guía de preguntas observables', true, 'Cada atributo tiene sus preguntas y evidencias.'],
      ['3', 'Evidencias y nivel justificado', cal === 9 && faltaJ === 0, `${cal}/9 calificados, ${faltaJ} sin justificar.`],
      ['4', 'Fortalezas, brechas y mejoras', cal > 0 && hayBrechas, 'Revisa Brechas e Informe.'],
    ];
    el.querySelector('#cm-pasos').innerHTML = pasos.map(([n2, t, ok, d]) => `<article class="paso-c ${ok ? 'ok' : ''}"><span class="num mono">${n2}</span><div><b>${esc(t)}</b><small>${esc(d)}</small></div><i aria-label="${ok ? 'hecho' : 'pendiente'}">${ok ? '■' : '□'}</i></article>`).join('');
  }
  pintar();
  return store.suscribir(pintar);
}
