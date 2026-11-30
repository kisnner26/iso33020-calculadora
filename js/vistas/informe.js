import { store } from '../store.js';
import { ATRIBUTOS, ESCALA, NIVELES, PROCESO, RESULTADOS } from '../modelo.js';
import { nivelAlcanzado, brechas } from '../calculo.js';
import { accionDe } from '../acciones.js';
import { construirMarkdown, AVISO } from '../exportar.js';
import { radarSVG } from '../ui/radar.js';
import { lineaEvolucion } from '../ui/graficos.js';
import { sieteSegmentos } from '../ui/lcd.js';
import { NIVELES_CMMI, nivelDeclarado } from '../cmmi.js';
import { equivalenteCmmi } from '../modelo.js';
import { toast } from '../ui/toast.js';
import { descargar } from '../ui/descarga.js';
import { crearEnlace } from '../compartir.js';
import { github } from '../github.js';
import { clickup } from '../clickup.js';
import { ctxClickUp, medirKpis, resumenKpis, fmt, dpmo as calcDpmo, nivelSigma, CICLOS, avanceCiclo } from '../mejora.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ESTADO_RES = { cumplido: 'Cumplido', parcial: 'Parcial', no: 'No cumplido' };

/** Sección «Mejora continua» del documento: KPI medidos, DPMO y ciclo de mejora. */
function mejoraDoc(e, n) {
  const m = e.mejora || {};
  const kpis = medirKpis({ g: github.datos, c: ctxClickUp(clickup.datos), e: { nivel: nivelAlcanzado(e.ratings).nivel } }, m.metas || {}, m.propios || []);
  const r = resumenKpis(kpis), medidos = kpis.filter((k) => k.estado !== 'sin');
  if (!medidos.length && !m.dpmo && !m.ciclo?.metodo) return '';
  const ET = { ok: 'En meta', alerta: 'Alerta', mal: 'Fuera de meta' };
  const v = m.dpmo ? calcDpmo(m.dpmo.defectos, m.dpmo.unidades, m.dpmo.oportunidades) : null, sg = nivelSigma(v);
  const c = m.ciclo, av = c?.metodo && CICLOS[c.metodo] ? avanceCiclo(c.metodo, c) : null;
  return `<h2>${n}. Mejora continua y monitoreo</h2>
    ${medidos.length ? `<p>KPI de calidad (ISO/IEC 25010): ${r.ok} en meta, ${r.alerta} en alerta, ${r.mal} fuera de meta; salud general ${r.salud} %.</p>
    <table class="tabla-a"><thead><tr><th>KPI</th><th>Característica</th><th>Valor</th><th>Meta</th><th>Estado</th></tr></thead><tbody>${medidos.map((k) => `<tr><td>${esc(k.nombre)}</td><td>${esc(k.car)}</td><td class="mono">${fmt(k.valor, k.unidad)}</td><td class="mono">${k.mejor === 'menor' ? '≤' : '≥'} ${fmt(k.meta, k.unidad)}</td><td>${ET[k.estado]}</td></tr>`).join('')}</tbody></table>` : ''}
    ${v !== null ? `<p>DPMO (${esc(m.dpmo.caso || 'libre')}): ${m.dpmo.defectos} × 1.000.000 / (${m.dpmo.unidades} × ${m.dpmo.oportunidades}) = <b>${Math.round(v).toLocaleString('es')}</b>, nivel sigma ≈ <b>${Number.isFinite(sg) ? sg.toFixed(2) : '–'}</b>.</p>` : ''}
    ${av !== null ? `<p>Ciclo de mejora ${c.metodo}: lista de cotejo al ${av} %.</p>${CICLOS[c.metodo].fases.filter((f) => (c.texto?.[c.metodo]?.[f.id] || '').trim()).map((f) => `<p><b>${f.id} · ${f.nombre}.</b> ${esc(c.texto[c.metodo][f.id])}</p>`).join('')}` : ''}`;
}

function documento(e) {
  const { nivel, razon } = nivelAlcanzado(e.ratings);
  const pareja = [e.pareja.a, e.pareja.b].filter(Boolean).join(' y ') || 'Pareja sin registrar';
  const bs = brechas(e.ratings);
  return `
  <section class="pag portada"><p class="uni">Universidad Americana · UAM</p><p class="curso">Ingeniería de Software II</p>
    <h1>Autoevaluación ISO/IEC 33020</h1><p class="sub-p">Proceso de Verificación (pruebas) · ${esc(PROCESO.repo)}</p>
    <dl class="firma"><dt>Pareja</dt><dd>${esc(pareja)}</dd><dt>Fecha</dt><dd>${esc(e.fecha)}</dd><dt>Nivel ISO 33020</dt><dd class="mono">${nivel} · ${NIVELES[nivel].nombre}</dd>${Object.keys(e.cmmi?.juicios || {}).length ? `<dt>Nivel CMMI</dt><dd class="mono">${nivelDeclarado(e.cmmi.juicios)} · ${esc(equivalenteCmmi(nivelDeclarado(e.cmmi.juicios)).nombre)}</dd>` : ''}</dl>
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
    ${Object.keys(e.cmmi?.juicios || {}).length ? `<h2>5. Referencia CMMI</h2><p>Nivel declarado: <b>${nivelDeclarado(e.cmmi.juicios)}</b> (${esc(equivalenteCmmi(nivelDeclarado(e.cmmi.juicios)).nombre)}). Equivalencia aproximada, no una evaluación de conformidad.</p><table class="tabla-a"><thead><tr><th>Nivel</th><th>Valoración</th><th>Justificación</th></tr></thead><tbody>${NIVELES_CMMI.map((n) => `<tr><td>${n.nivel} ${n.nombre}</td><td>${e.cmmi.juicios[n.nivel]?.est || 'sin valorar'}</td><td>${esc(e.cmmi.juicios[n.nivel]?.just || '')}</td></tr>`).join('')}</tbody></table>` : ''}
    ${mejoraDoc(e, Object.keys(e.cmmi?.juicios || {}).length ? 6 : 5)}
    <p class="aviso-p fin">${AVISO}</p></section>`;
}

const VAL = { N: 1, P: 2, L: 3, F: 4 };
const NOM = { N: 'No logrado', P: 'Parcial', L: 'Ampliamente', F: 'Totalmente' };

function medidor(l) {
  return `<div class="medidor"><div class="barras" aria-hidden="true">${['N', 'P', 'L', 'F'].map((c, j) => `<i data-c="${l}" style="--j:${j}" class="${l && j < VAL[l] ? 'on' : ''}"></i>`).join('')}</div>
    <div class="escala-m" aria-hidden="true"><span>N</span><span>P</span><span>L</span><span>F</span></div><span class="nombre-l">${l ? l + ' · ' + NOM[l] : 'Sin calificar'}</span></div>`;
}
function matriz(bs, acciones) {
  const IMP = ['alto', 'medio', 'bajo'], ESF = ['S', 'M', 'L'];
  const celdas = IMP.flatMap((im) => ESF.map((es) => {
    const dentro = bs.filter((b) => { const a = accionDe(b.id, acciones[b.id]); return a.impacto === im && a.esfuerzo === es; });
    const clase = im === 'alto' && es === 'S' ? 'rapida' : im === 'bajo' && es === 'L' ? 'dificil' : '';
    return `<div class="celda ${clase}">${dentro.map((b) => `<b>${b.id}</b>`).join('')}</div>`;
  }));
  const filas = IMP.map((im, i) => `<div class="eje">impacto<br>${im}</div>${celdas.slice(i * 3, i * 3 + 3).join('')}`).join('');
  return `<div class="matriz" role="img" aria-label="Matriz de impacto contra esfuerzo de las acciones de mejora">${filas}<div></div>${ESF.map((x) => `<div class="eje">esfuerzo ${x}</div>`).join('')}</div>`;
}
function cmmiTablero(e) {
  const ju = e.cmmi?.juicios || {}, nd = nivelDeclarado(ju);
  if (!Object.keys(ju).length) return '<p class="razon-i">Sin valorar. Completa la pestaña CMMI.</p>';
  return `<div class="cm-i"><b class="mono">${nd}</b><span>${esc(equivalenteCmmi(nd).nombre)}</span></div><div class="cm-bar">${NIVELES_CMMI.map((n) => `<i data-e="${ju[n.nivel]?.est || ''}" title="Nivel ${n.nivel}"><em>${n.nivel}</em></i>`).join('')}</div>`;
}
function tablero(e) {
  const { nivel, razon } = nivelAlcanzado(e.ratings), bs = brechas(e.ratings);
  const pareja = [e.pareja.a, e.pareja.b].filter(Boolean).join(' y ') || 'Pareja sin registrar';
  return `<div class="tablero-i"><aside class="hero-i">
      <section class="panel-i"><h2>Nivel alcanzado</h2><div class="nivel-lcd"><span>${sieteSegmentos(String(nivel), { alto: 90, ancho: 50 })}</span><div><small>NIVEL</small><b>${NIVELES[nivel].nombre}</b></div></div>
        ${razon ? `<p class="razon-i">${esc(razon)}.</p>` : ''}</section>
      <section class="panel-i"><h2>Perfil de atributos</h2><div class="radar-c">${radarSVG(e.ratings, { tam: 280, punteado: false, tinta: '#25307a', rejilla: 'rgba(37,48,122,.22)' })}</div></section>
      <section class="panel-i"><h2>CMMI</h2>${cmmiTablero(e)}</section>
      <section class="panel-i"><h2>Ficha</h2><dl class="firma-i"><dt>Pareja</dt><dd>${esc(pareja)}</dd><dt>Fecha</dt><dd>${esc(e.fecha)}</dd><dt>Proceso</dt><dd>${PROCESO.nombre} 6.4.9</dd><dt>Curso</dt><dd>Ingeniería de Software II · UAM</dd></dl></section>
    </aside>
    <div class="col-i">
      <section class="panel-i"><h2>Resultados esperados</h2><div class="res-chips">${RESULTADOS.map((r) => `<div class="res-chip"><b>${r.id}</b><span>${esc(r.texto)}</span><i data-e="${e.resultados[r.id] || ''}">${ESTADO_RES[e.resultados[r.id]] || 'sin valorar'}</i></div>`).join('')}</div></section>
      <section class="panel-i"><h2>Atributos, letra y justificación</h2>${ATRIBUTOS.map((a, i) => { const l = e.ratings[a.id], ev = e.evidencias[a.id] || [];
        return `<div class="pa-fila" style="--k:${i}"><span class="pa-id">${a.id}</span><div class="pa-nom">${esc(a.nombre)}<small>${esc(e.justificaciones[a.id]) || 'Sin justificación todavía.'}</small>${ev.length ? `<div class="pa-ev">${ev.map((x) => x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.texto)}</a>` : `<a>${esc(x.texto)}</a>`).join('')}</div>` : ''}</div>${medidor(l)}</div>`; }).join('')}</section>
      <section class="panel-i"><h2>Evolución del nivel</h2>${lineaEvolucion(e.historia)}</section>
      <section class="panel-i"><h2>Brechas por impacto y esfuerzo</h2>${bs.length ? matriz(bs, e.acciones) : '<p>Todos los atributos están en F.</p>'}
        <p class="matriz-nota">Arriba a la izquierda están las acciones de mayor impacto y menor esfuerzo: conviene empezar por ahí.</p></section>
    </div></div>`;
}

let modo = 'tab';
export async function montar(el) {
  el.innerHTML = `<div class="informe" data-modo="${modo}"><header class="tab-cab"><div><span class="marca-k">Paso 5</span><h1>Informe</h1></div><p>Resumen visual de la autoevaluación. Cambia a la vista de documento para imprimir o guardar en PDF.</p></header>
    <div class="barra-i" role="toolbar" aria-label="Acciones del informe">
    <div class="vista-sel" role="group" aria-label="Vista"><button type="button" class="btn" data-modo="tab" aria-pressed="${modo === 'tab'}">Tablero</button><button type="button" class="btn" data-modo="doc" aria-pressed="${modo === 'doc'}">Documento</button></div>
    <span class="espacio"></span><button type="button" class="btn primario" id="i-imprimir">Imprimir o guardar PDF</button><button type="button" class="btn" id="i-md">Exportar Markdown</button>
    <button type="button" class="btn" id="i-json">Exportar JSON</button><button type="button" class="btn" id="i-enlace">Copiar enlace para compartir</button><button type="button" class="btn" id="i-imp">Importar JSON</button>
    <input type="file" id="i-archivo" accept="application/json,.json" hidden></div><div id="tab-i"></div><div class="hojas" id="hojas"></div></div>`;
  const hojas = el.querySelector('#hojas'), tabEl = el.querySelector('#tab-i'), raiz = el.querySelector('.informe');
  const pintar = () => { tabEl.innerHTML = tablero(store.get()); hojas.innerHTML = documento(store.get()); };
  el.querySelectorAll('[data-modo]').forEach((b) => { if (b.tagName === 'BUTTON') b.onclick = () => { modo = b.dataset.modo; raiz.dataset.modo = modo; el.querySelectorAll('.vista-sel .btn').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }; });
  pintar();
  const baja = store.suscribir(pintar);
  const nombre = () => 'iso33020-verificacion-' + store.get().fecha;
  el.querySelector('#i-imprimir').onclick = () => { const previo = raiz.dataset.modo; raiz.dataset.modo = 'doc'; window.print(); raiz.dataset.modo = previo; };
  el.querySelector('#i-md').onclick = () => descargar(nombre() + '.md', construirMarkdown(store.get()), 'text/markdown');
  el.querySelector('#i-enlace').onclick = async () => { try { await navigator.clipboard.writeText(await crearEnlace(store.get())); toast('Enlace copiado: ábrelo en otro equipo para importar'); } catch { toast('No se pudo copiar el enlace'); } };
  el.querySelector('#i-json').onclick = () => descargar(nombre() + '.json', store.exportar(), 'application/json');
  const archivo = el.querySelector('#i-archivo');
  el.querySelector('#i-imp').onclick = () => archivo.click();
  archivo.onchange = async () => {
    try { store.importar(await archivo.files[0].text()); toast('Evaluación importada'); } catch (err) { toast('No se pudo importar: ' + err.message); }
    archivo.value = '';
  };
  return baja;
}
