import { store } from '../store.js';
import { ATRIBUTOS, ESCALA, NIVELES, PROCESO, RESULTADOS } from '../modelo.js';
import { nivelAlcanzado, brechas } from '../calculo.js';
import { accionDe } from '../acciones.js';
import { construirMarkdown, AVISO } from '../exportar.js';
import { radarSVG } from '../ui/radar.js';
import { toast } from '../ui/toast.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ESTADO_RES = { cumplido: 'Cumplido', parcial: 'Parcial', no: 'No cumplido' };

function descargar(nombre, texto, tipo) {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function documento(e) {
  const { nivel, razon } = nivelAlcanzado(e.ratings);
  const pareja = [e.pareja.a, e.pareja.b].filter(Boolean).join(' y ') || 'Pareja sin registrar';
  const bs = brechas(e.ratings);
  return `
  <section class="pag portada"><p class="uni">Universidad Americana · UAM</p><p class="curso">Ingeniería de Software II</p>
    <h1>Autoevaluación ISO/IEC 33020</h1><p class="sub-p">Proceso de Verificación (pruebas) · ${esc(PROCESO.repo)}</p>
    <dl class="firma"><dt>Pareja</dt><dd>${esc(pareja)}</dd><dt>Fecha</dt><dd>${esc(e.fecha)}</dd><dt>Nivel alcanzado</dt><dd class="mono">${nivel} · ${NIVELES[nivel].nombre}</dd></dl>
    <p class="aviso-p">${AVISO}</p></section>
  <section class="pag"><h2>1. Proceso y propósito</h2>
    <p><b>${PROCESO.nombre}</b> (${PROCESO.norma}), delimitado a ${esc(PROCESO.alcance)}.</p><p>${PROCESO.proposito}</p>
    <h3>Resultados esperados</h3><ul class="res-i">${RESULTADOS.map((r) => `<li><span class="mono">${r.id})</span> ${esc(r.texto)} <b>${ESTADO_RES[e.resultados[r.id]] || 'Sin valorar'}</b></li>`).join('')}</ul>
    <h2>2. Calificación por atributo</h2>
    <table class="tabla-a"><thead><tr><th>PA</th><th>Atributo</th><th>Letra</th><th>Justificación y evidencia</th></tr></thead><tbody>
    ${ATRIBUTOS.map((a) => { const l = e.ratings[a.id]; const ev = e.evidencias[a.id] || [];
      return `<tr><td class="mono">${a.id}</td><td>${esc(a.nombre)}</td><td class="mono letra-t" data-l="${l || ''}">${l || '–'}</td><td>${esc(e.justificaciones[a.id]) || '<i>Sin justificación</i>'}${ev.length ? `<ul class="ev-i">${ev.map((x) => `<li>${x.url ? `<a href="${esc(x.url)}">${esc(x.texto)}</a>` : esc(x.texto)}</li>`).join('')}</ul>` : ''}</td></tr>`; }).join('')}
    </tbody></table>
    <p class="escala-i">${ESCALA.map((x) => `<span class="mono">${x.letra}</span> ${x.nombre} (${x.rango})`).join(' · ')}</p></section>
  <section class="pag"><h2>3. Nivel alcanzado</h2><div class="nivel-i"><div class="radar-i">${radarSVG(e.ratings, { tam: 260, punteado: false, tinta: '#1d2763', rejilla: 'rgba(0,0,0,.2)', texto: '#333' })}</div>
    <div><p class="mono gran">Nivel ${nivel}</p><p><b>${NIVELES[nivel].nombre}</b></p>${razon ? `<p>${esc(razon)}.</p>` : ''}
    <p class="nota-i">Regla: un nivel se alcanza si sus atributos son L o F y todos los de niveles inferiores son F.</p></div></div>
    <h2>4. Brechas y acciones de mejora</h2>
    ${bs.length ? `<table class="tabla-a"><thead><tr><th>PA</th><th>De a F</th><th>Acción</th><th>Responsable</th><th>Esf.</th><th>Impacto</th></tr></thead><tbody>
    ${bs.map((b) => { const a = accionDe(b.id, e.acciones[b.id]); return `<tr><td class="mono">${b.id}</td><td class="mono">${b.actual || '–'}</td><td>${esc(a.accion)}</td><td>${a.rol}</td><td class="mono">${a.esfuerzo}</td><td>${a.impacto}</td></tr>`; }).join('')}</tbody></table>` : '<p>Todos los atributos están en F.</p>'}
    <p class="aviso-p fin">${AVISO}</p></section>`;
}

export async function montar(el) {
  el.innerHTML = `<div class="informe"><div class="barra-i" role="toolbar" aria-label="Acciones del informe">
    <button type="button" class="btn primario" id="i-imprimir">Imprimir o guardar PDF</button><button type="button" class="btn" id="i-md">Exportar Markdown</button>
    <button type="button" class="btn" id="i-json">Exportar JSON</button><button type="button" class="btn" id="i-imp">Importar JSON</button>
    <input type="file" id="i-archivo" accept="application/json,.json" hidden></div><div class="hojas" id="hojas"></div></div>`;
  const hojas = el.querySelector('#hojas');
  const pintar = () => { hojas.innerHTML = documento(store.get()); };
  pintar();
  const baja = store.suscribir(pintar);
  const nombre = () => 'iso33020-verificacion-' + store.get().fecha;
  el.querySelector('#i-imprimir').onclick = () => window.print();
  el.querySelector('#i-md').onclick = () => descargar(nombre() + '.md', construirMarkdown(store.get()), 'text/markdown');
  el.querySelector('#i-json').onclick = () => descargar(nombre() + '.json', store.exportar(), 'application/json');
  const archivo = el.querySelector('#i-archivo');
  el.querySelector('#i-imp').onclick = () => archivo.click();
  archivo.onchange = async () => {
    try { store.importar(await archivo.files[0].text()); toast('Evaluación importada'); } catch (err) { toast('No se pudo importar: ' + err.message); }
    archivo.value = '';
  };
  return baja;
}
