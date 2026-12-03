import { store } from '../js/store.js';
import { fmt, CARACTERISTICAS } from '../js/mejora.js';
import { toast } from '../js/ui/toast.js';
import { VISUALIZACIONES, RELACIONES } from '../js/documentacion.js';
import { esc, COL, mejora, mut, kpisActuales, registrarActual, pulso, porCaracteristica } from './comun.js';
import { ESTADOS, seleccionarKpis, puntosHistorial, csvKpis, csvHistorial } from './indicadores.js';
import { detalleKpi, grafica, historialAmpliado, textoComparacion } from './detalle.js';
import { estadoFuentes, refrescarFuentes } from './fuentes.js';

const opcion = (v, n = v) => `<option value="${esc(v)}">${esc(n)}</option>`;
const rangos = [[0, 'Todo el historial'], [7, 'Últimos 7 días'], [30, 'Últimos 30 días'], [90, 'Últimos 90 días']];
const selector = (id, texto, atributo, opciones) => `<div class="dash-control">
  <label for="${id}">${texto}</label><select id="${id}" ${atributo}>${opciones}</select></div>`;
const controlRango = (id, atributo) => selector(id, 'Rango del historial', atributo, rangos.map(([v, n]) => opcion(v, n)).join(''));
const semaforo = (k) => `<span class="dash-semaforo" data-estado="${k.estado}"><i aria-hidden="true"></i>${ESTADOS[k.estado]}</span>`;
const meta = (k) => `${k.mejor === 'menor' ? '≤' : '≥'} ${esc(fmt(k.meta, k.unidad))}`;
const detalle = (k) => `<button type="button" class="dash-abrir" data-detalle="${esc(k.id)}" aria-haspopup="dialog">${esc(k.nombre)}</button>`;
const editar = (k) => `<label class="dash-meta"><span>Meta ${k.mejor === 'menor' ? '≤' : '≥'}</span>
  <input type="number" step="any" inputmode="decimal" value="${esc(k.meta ?? '')}" data-meta="${esc(k.id)}" aria-label="Meta de ${esc(k.nombre)}"></label>`;

function tarjeta(k, puntos, comparacion) {
  return `<article class="mj-card dash-tarjeta" data-e="${k.estado}" style="--c:${COL[k.estado]}">
    <header>${detalle(k)}<span aria-hidden="true" class="dash-flecha">↗</span></header>
    <div class="mj-chips"><span>${esc(k.car)}</span><span>${esc(k.fuente)}</span></div>
    <div class="dash-visor"><b class="mono" data-valor="${esc(k.id)}">${esc(fmt(k.valor, k.unidad))}</b>${semaforo(k)}</div>
    <div class="dash-meta-fila">${editar(k)}${k.propio ? `<button type="button" class="btn dash-quitar" data-quitar="${esc(k.id)}" aria-label="Quitar ${esc(k.nombre)}">Quitar</button>` : ''}</div>
    <figure class="dash-graf">${grafica(puntos, k)}</figure><small class="dash-delta">${comparacion}</small>
    <div class="mj-cumple" role="meter" aria-label="Cumplimiento de la meta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${k.cumple ?? 0}" ${k.cumple === null ? 'hidden' : ''}><i style="width:${k.cumple ?? 0}%"></i></div>
  </article>`;
}

function tabla(kpis, comparacion, imprimir = false) {
  return `<table class="dash-tabla" aria-label="Indicadores de calidad"><thead><tr>
    ${['Indicador', 'Valor', 'Meta', 'Estado', ...(imprimir ? [] : ['Tendencia'])].map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>
    <tbody>${kpis.map((k) => `<tr><th scope="row">${imprimir ? esc(k.nombre) : detalle(k)}<small>${esc(k.car)} · ${esc(k.fuente)}</small></th>
      <td class="mono"><span class="dash-etq-celda" aria-hidden="true">Valor</span><span ${imprimir ? '' : `data-valor="${esc(k.id)}"`}>${esc(fmt(k.valor, k.unidad))}</span></td>
      <td>${imprimir ? meta(k) : editar(k)}</td><td>${semaforo(k)}</td>
      ${imprimir ? '' : `<td><span class="dash-etq-celda" aria-hidden="true">Tendencia</span>${comparacion(k)}</td>`}</tr>`).join('')}</tbody></table>`;
}

function resumenEjecutivo(kpis) {
  const medidos = kpis.filter((k) => k.estado !== 'sin');
  const conCumplimiento = medidos.filter((k) => k.cumple !== null);
  const salud = conCumplimiento.length ? Math.round(conCumplimiento.reduce((s, k) => s + k.cumple, 0) / conCumplimiento.length) : null;
  const orden = seleccionarKpis(medidos);
  const debil = orden[0];
  const pendientes = orden.filter((k) => k.estado !== 'ok');
  const cuenta = (s) => medidos.filter((k) => k.estado === s).length;
  const sin = kpis.length - medidos.length;
  const lectura = !medidos.length ? 'Aún no hay indicadores con valor y meta para evaluar.'
    : pendientes.length ? `${pendientes.length} de ${medidos.length} KPI evaluables no alcanzan su meta. ${esc(debil.nombre)} registra ${esc(fmt(debil.valor, debil.unidad))} frente a la meta ${meta(debil)}.`
      : 'Todos los indicadores evaluables alcanzan su meta.';
  return { salud, debil, pendientes, lectura, sin, total: medidos.length, ok: cuenta('ok'), alerta: cuenta('alerta'), mal: cuenta('mal') };
}

function resumenVisual(r) {
  const visor = (titulo, numero, pie, estado = '') => `<div class="mj-k dash-contador" data-estado="${estado}"><small>${titulo}</small><b class="mono">${numero}</b><em>${pie}</em></div>`;
  return `<div class="dash-resumen">
    ${visor('Salud general', r.salud === null ? '–' : r.salud + ' %', 'Promedio de cumplimiento')}
    ${visor('En meta', r.ok, `De ${r.total} KPI evaluables`, 'ok')}
    ${visor('En alerta', r.alerta, 'Hasta un 20 % de la meta', 'alerta')}
    ${visor('Fuera de meta', r.mal, 'Más de un 20 % de la meta', 'mal')}
  </div><div class="dash-lectura"><div><strong>Lectura ejecutiva</strong><p>${r.lectura}${r.sin ? ` ${r.sin} sin valor o meta.` : ''}</p></div>
    <div><strong>KPI más débil</strong>${r.debil ? detalle(r.debil) : '<p>Sin indicadores evaluables.</p>'}</div></div>`;
}

const guias = () => `<section class="panel-i mj-sec"><h2>Cómo leer el dashboard</h2>
  <div class="kd-vis">${VISUALIZACIONES.map((v) => `<div class="kd-v"><b>${esc(v.nombre)}</b><p>${esc(v.que)}</p><small>${esc(v.leer)}</small></div>`).join('')}</div></section>
  <section class="panel-i mj-sec"><h2>Relación entre los elementos</h2>
    <div class="kd-rel">${RELACIONES.map((x) => `<div class="kd-r"><span>${esc(x.de)}</span><i aria-hidden="true">→</i><b>${esc(x.a)}</b><i aria-hidden="true">→</i><em>${esc(x.para)}</em></div>`).join('')}</div></section>`;

function descargar(texto, nombre) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function montarTablero(el, cab) {
  el.innerHTML = `<div class="hoja mj dash dash-tablero">
    ${cab('Dashboard de KPI', 'Estado de la calidad del proceso', 'Seguimiento de GitHub, ClickUp y la evaluación local.')}
    <section class="dash-fuentes panel-i" aria-label="Estado de las fuentes">
      <div data-zona="fuentes" role="status"></div><button type="button" class="btn" data-accion="actualizar">Actualizar datos</button>
    </section>
    <section aria-label="Resumen ejecutivo" data-zona="resumen"></section>
    <section class="panel-i mj-sec dash-explorar" aria-labelledby="dash-listado">
      <header class="dash-sec-cab"><h2 id="dash-listado">Explorar indicadores</h2>
        <div class="vista-sel" role="group" aria-label="Vista de indicadores">
          <button type="button" class="btn" data-modo="tarjetas" aria-pressed="true">Tarjetas</button>
          <button type="button" class="btn" data-modo="tabla" aria-pressed="false">Tabla</button>
        </div></header>
      <div class="dash-filtros">
        <label>Buscar por nombre<input type="search" placeholder="Ej. duración del CI" data-filtro="buscar"></label>
        ${selector('dash-car', 'Característica ISO 25010', 'data-filtro="car"', opcion('', 'Todas') + CARACTERISTICAS.map((c) => opcion(c)).join(''))}
        ${selector('dash-fuente', 'Fuente', 'data-filtro="fuente"', opcion('', 'Todas') + ['GitHub', 'ClickUp', 'Calculadora', 'Manual'].map((f) => opcion(f)).join(''))}
        ${selector('dash-estado', 'Semáforo', 'data-filtro="estado"', opcion('', 'Todos') + Object.entries(ESTADOS).map(([id, n]) => opcion(id, n)).join(''))}
        ${selector('dash-orden', 'Orden', 'data-filtro="orden"', opcion('debilidad', 'Más débil primero') + opcion('caracteristica', 'Por característica'))}
        ${controlRango('dash-rango', 'data-filtro="rango"')}
      </div>
      <div class="dash-acciones"><p data-zona="cuenta" role="status"></p><div>
        <button type="button" class="btn" data-accion="medir">Guardar medición</button>
        <button type="button" class="btn" data-accion="csv">CSV de KPI</button>
        <button type="button" class="btn" data-accion="historial">CSV de historial</button>
        <button type="button" class="btn" data-accion="imprimir">Imprimir / PDF</button>
      </div></div>
      <div data-zona="resultados"></div>
    </section>
    <div data-zona="pulso"></div>
    <div class="mj-dos mj-igual" data-zona="prioridades"></div>
    ${guias()}
  </div>
  <article class="dash-informe" data-zona="informe"></article>
  <dialog class="dash-detalle" aria-labelledby="dash-det-titulo">
    <div class="dash-det-cab"><div><p class="mono" data-zona="det-fuente"></p><h2 id="dash-det-titulo" data-zona="det-nombre"></h2></div>
      <form method="dialog"><button class="btn" autofocus>Cerrar</button></form></div>
    <div class="dash-det-cuerpo">
      <div class="dash-det-valores" data-zona="det-valor"></div>
      <section aria-labelledby="dash-hist-titulo"><div class="dash-sec-cab"><h3 id="dash-hist-titulo">Historial de mediciones</h3>${controlRango('dash-rango-detalle', 'data-rango-detalle')}</div>
        <p data-zona="det-comparacion"></p><div data-zona="det-historial"></div></section>
      <section aria-label="Documentación del indicador" data-zona="det-doc"></section>
    </div>
  </dialog>`;
  const zonas = Object.fromEntries([...el.querySelectorAll('[data-zona]')].map((n) => [n.dataset.zona, n]));
  const html = {};
  const escribir = (id, contenido) => {
    if (html[id] === contenido) return;
    html[id] = contenido;
    zonas[id].innerHTML = contenido;
    return true;
  };
  const dialogo = el.querySelector('dialog');
  const rangoDetalle = dialogo.querySelector('[data-rango-detalle]');
  const actualizar = el.querySelector('[data-accion="actualizar"]');
  const filtros = {};
  const eventos = new AbortController(), { signal } = eventos;
  let valores = new Map();
  let kpis, historial, modo = 'tarjetas', abierto, disparador, actualizando = false, cuadro = 0;

  const rango = () => Number(filtros.rango ?? 0);
  const registro = (k, dias) => puntosHistorial(historial, k.id, dias);
  const cambio = (k) => textoComparacion(registro(k, 0), k);
  const filtrados = () => seleccionarKpis(kpis, filtros);
  function resultados(forzar = false) {
    if (!forzar && zonas.resultados.contains(document.activeElement)) return;
    const lista = filtrados();
    escribir('cuenta', `${lista.length} de ${kpis.length} indicadores`);
    const cambioVista = escribir('resultados', !lista.length ? '<p class="dash-vacio">Ningún indicador coincide con estos filtros.</p>'
      : modo === 'tabla' ? tabla(lista, cambio)
        : `<div class="mj-grid dash-tarjetas">${lista.map((k) => tarjeta(k, registro(k, rango()), cambio(k))).join('')}</div>`);
    if (cambioVista) {
      for (const visor of zonas.resultados.querySelectorAll('[data-valor]')) {
        const valorPrevio = valores.get(visor.dataset.valor);
        if (valorPrevio !== undefined && valorPrevio !== visor.textContent) visor.classList.add('dash-actualiza-valor');
      }
      valores = new Map([...zonas.resultados.querySelectorAll('[data-valor]')].map((visor) => [visor.dataset.valor, visor.textContent]));
    }
  }
  function fuentes() {
    const estados = estadoFuentes();
    escribir('fuentes', `${navigator.onLine ? '' : '<strong class="dash-sin-red">Sin conexión. Se muestran las últimas copias disponibles.</strong>'}
      <ul>${estados.map((f) => `<li data-estado="${f.marca}"><b>${f.nombre}</b> <span>${f.texto}</span>${f.fecha ? ` <time datetime="${f.iso}">${esc(f.fecha)}</time>` : ''}</li>`).join('')}</ul>
      ${actualizando ? '<small>Consultando las fuentes…</small>' : ''}`);
  }
  function pintarDetalle() {
    const k = kpis.find((x) => x.id === abierto);
    if (!k) { if (dialogo.open) dialogo.close(); return; }
    escribir('det-nombre', esc(k.nombre));
    escribir('det-fuente', esc(k.car + ' · ' + k.fuente));
    escribir('det-valor', `<div class="dash-visor"><b class="mono">${esc(fmt(k.valor, k.unidad))}</b>${semaforo(k)}</div><p>Meta vigente <b class="mono">${meta(k)}</b></p>`);
    escribir('det-comparacion', esc(textoComparacion(registro(k, 0), k)));
    if (!zonas['det-historial'].contains(document.activeElement)) escribir('det-historial', historialAmpliado(registro(k, +rangoDetalle.value), k));
    escribir('det-doc', detalleKpi(k));
  }
  function informe(r) {
    escribir('informe', `<h1>Resumen de calidad del proceso</h1>
      <p>autoevaluación académica simplificada · ${esc(new Date().toLocaleDateString('es'))}</p>
      <p><b>Salud general:</b> ${r.salud === null ? 'sin datos' : r.salud + ' %'} · ${r.ok} en meta · ${r.alerta} en alerta · ${r.mal} fuera de meta · ${r.sin} sin valor o meta.</p>
      <p>${r.lectura}${r.debil ? ` <b>KPI más débil:</b> ${esc(r.debil.nombre)}.` : ''}</p>
      <ul>${estadoFuentes().map((f) => `<li>${f.nombre} · ${f.texto}${f.fecha ? ' · ' + esc(f.fecha) : ''}</li>`).join('')}</ul>
      ${tabla(seleccionarKpis(kpis), cambio, true)}`);
  }
  function pintar() {
    kpis = kpisActuales();
    historial = mejora().historial;
    const r = resumenEjecutivo(kpis);
    fuentes();
    if (!zonas.resumen.contains(document.activeElement)) escribir('resumen', resumenVisual(r));
    resultados();
    if (!zonas.pulso.contains(document.activeElement)) escribir('pulso', pulso());
    if (!zonas.prioridades.contains(document.activeElement)) escribir('prioridades', `<section class="panel-i mj-sec"><h2>Calidad por característica</h2>${porCaracteristica(kpis)}</section>
      <section class="panel-i mj-sec"><h2>Qué mejorar primero</h2>${r.pendientes.length ? r.pendientes.slice(0, 3).map((k, i) => `<div class="mj-peor"><span class="n mono">${i + 1}</span><div>${detalle(k)}<small>${esc(k.por || ESTADOS[k.estado])}</small></div></div>`).join('') : `<p>${r.lectura}</p>`}</section>`);
    if (dialogo.open) pintarDetalle();
  }
  const programar = () => {
    if (cuadro) return;
    cuadro = requestAnimationFrame(() => { cuadro = 0; pintar(); });
  };

  el.addEventListener('input', (e) => {
    if (e.target.dataset.filtro !== 'buscar') return;
    filtros.buscar = e.target.value;
    resultados(true);
  }, { signal });
  el.addEventListener('change', (e) => {
    const i = e.target;
    if (i.dataset.filtro && i.dataset.filtro !== 'buscar') {
      filtros[i.dataset.filtro] = i.value;
      resultados(true);
    } else if (i === rangoDetalle) {
      pintarDetalle();
    } else if (i.matches('[data-meta]') && i.validity.valid) {
      const valor = i.value === '' ? null : i.valueAsNumber;
      mut((m) => {
        const propio = m.propios.find((p) => p.id === i.dataset.meta);
        if (propio) propio.meta = valor;
        else if (valor === null) delete m.metas[i.dataset.meta];
        else m.metas[i.dataset.meta] = valor;
      });
      const k = kpisActuales().find((x) => x.id === i.dataset.meta);
      if (k) {
        i.value = k.meta ?? '';
        const estado = i.closest('.dash-tarjeta, tr').querySelector('.dash-semaforo');
        estado.outerHTML = semaforo(k);
        const tarjeta = i.closest('.dash-tarjeta');
        if (tarjeta) {
          tarjeta.dataset.e = k.estado;
          tarjeta.style.setProperty('--c', COL[k.estado]);
          const barra = tarjeta.querySelector('.mj-cumple');
          barra.hidden = k.cumple === null;
          barra.setAttribute('aria-valuenow', k.cumple ?? 0);
          barra.firstElementChild.style.width = (k.cumple ?? 0) + '%';
        }
      }
    }
  }, { signal });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-meta]') && e.target.reportValidity()) {
      e.target.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, { signal });
  el.addEventListener('focusout', programar, { signal });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.modo) {
      modo = b.dataset.modo;
      el.querySelectorAll('[data-modo]').forEach((n) => n.setAttribute('aria-pressed', String(n === b)));
      resultados(true);
    }
    if (b.dataset.detalle) {
      abierto = b.dataset.detalle;
      disparador = b;
      rangoDetalle.value = rango();
      pintarDetalle();
      dialogo.showModal();
    }
    if (b.dataset.quitar) {
      mut((m) => { m.propios = m.propios.filter((p) => p.id !== b.dataset.quitar); }, true);
      el.querySelector('[data-filtro="buscar"]').focus({ preventScroll: true });
    }
    switch (b.dataset.accion) {
      case 'actualizar':
        if (actualizando) break;
        actualizando = true;
        actualizar.setAttribute('aria-disabled', 'true');
        fuentes();
        try { await refrescarFuentes(); }
        finally {
          actualizando = false;
          actualizar.removeAttribute('aria-disabled');
          if (!signal.aborted) programar();
        }
        break;
      case 'medir':
        toast(registrarActual(kpisActuales()) ? 'Medición del día guardada en este navegador' : 'No hay valores para guardar.');
        break;
      case 'csv':
        descargar(csvKpis(filtrados()), 'kpi-filtrados.csv');
        break;
      case 'historial':
        descargar(csvHistorial(historial, kpis), 'historial-kpi.csv');
        break;
      case 'imprimir':
        window.print();
        break;
    }
  }, { signal });
  dialogo.addEventListener('close', () => {
    abierto = null;
    if (disparador?.isConnected) disparador.focus({ preventScroll: true });
    else el.querySelector('[data-filtro="buscar"]').focus({ preventScroll: true });
    disparador = null;
  }, { signal });
  const baja = store.suscribir(programar);
  addEventListener('vivo', programar, { signal });
  addEventListener('offline', programar, { signal });
  addEventListener('online', () => { programar(); refrescarFuentes(); }, { signal });
  addEventListener('beforeprint', () => { informe(resumenEjecutivo(kpis)); }, { signal });
  pintar();
  return () => { eventos.abort(); baja(); cancelAnimationFrame(cuadro); };
}
