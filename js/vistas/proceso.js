import { store } from '../store.js';
import { PROCESO, RESULTADOS } from '../modelo.js';
import { resultadoSugerido } from '../evidencia.js';
import { personas, personasRapido, estadoPersonas } from '../personas.js';
import { abrirAjustes } from '../ui/ajustes.js';
import { toast } from '../ui/toast.js';
import { nivelAlcanzado } from '../calculo.js';
import { github } from '../github.js';
import { clickup } from '../clickup.js';
import { animarNumeros } from '../ui/animar.js';
import { abrirPiloto } from '../ui/piloto.js';
import { iconos } from '../ui/iconos.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const OPC = [['cumplido', 'Cumplido'], ['parcial', 'Parcial'], ['no', 'No']];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const sv = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONOS_HK = {
  res: sv('<circle cx="12" cy="12" r="8.5"/><path d="M8 12.2l2.8 2.8L16.2 9.4"/>'),
  atr: sv('<rect x="4" y="4" width="4.5" height="4.5" rx="1"/><rect x="9.8" y="4" width="4.5" height="4.5" rx="1"/><rect x="15.5" y="4" width="4.5" height="4.5" rx="1"/><rect x="4" y="9.8" width="4.5" height="4.5" rx="1"/><rect x="9.8" y="9.8" width="4.5" height="4.5" rx="1"/><rect x="15.5" y="9.8" width="4.5" height="4.5" rx="1"/><rect x="4" y="15.5" width="4.5" height="4.5" rx="1"/><rect x="9.8" y="15.5" width="4.5" height="4.5" rx="1"/><rect x="15.5" y="15.5" width="4.5" height="4.5" rx="1"/>'),
  niv: sv('<path d="M4 20h5v-5h5v-5h6"/><path d="M16 6l4 4-4 4" transform="translate(0 -3)"/>'),
  tar: sv('<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M8.8 12.5l2.2 2.2 4-4.2"/>'),
  ci: sv('<path d="M20 11a8 8 0 0 0-14.3-4.5L4 8.5"/><path d="M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.5l1.7-2"/><path d="M20 20v-4.5h-4.5"/>'),
};

export async function montar(el) {
  const e = store.get();
  el.innerHTML = `<div class="hoja proceso">
    <section class="hero-p"><div class="glow g1"></div><div class="glow g2"></div><div class="glow g3"></div>
      <div class="hero-txt"><span class="marca-k">Pasos 1 y 2 · Verificación 6.4.9</span><h1>Proceso a evaluar</h1>
        <p>Pareja, alcance y los seis resultados esperados, con evidencia en vivo.</p><button type="button" class="btn-piloto" id="btn-piloto-h">${iconos.piloto} Resolver todo paso por paso</button></div>
      <div class="hero-kpis" id="hero-kpis"></div></section>
    <section class="ruta-p panel-i" aria-label="Ruta de los resultados esperados"><h2>Ruta de verificación</h2><div id="ruta"></div></section>
    <div class="ficha">
      <section class="bloque pareja-card"><h2>Pareja</h2>
        <div class="avatares" id="avatares"></div>
        <label>Integrante 1<input id="pa-a" type="text" autocomplete="off" role="combobox" aria-expanded="false" value="${esc(e.pareja.a)}"><div class="sugs" id="sug-a" hidden role="listbox"></div></label>
        <label>Integrante 2<input id="pa-b" type="text" autocomplete="off" role="combobox" aria-expanded="false" value="${esc(e.pareja.b)}"><div class="sugs" id="sug-b" hidden role="listbox"></div></label>
        <label>Fecha<input id="pa-fecha" type="date" value="${esc(e.fecha)}"></label></section>
      <section class="bloque proceso-card"><h2>Proceso</h2>
        <div class="proc-titulo"><b>${PROCESO.nombre}</b><span class="mono">${PROCESO.norma}</span></div>
        <dl class="datos"><dt>Alcance</dt><dd>${PROCESO.alcance}</dd>
        <dt>Repositorio</dt><dd><a href="https://github.com/${PROCESO.repo}" target="_blank" rel="noopener">${PROCESO.repo}</a></dd>
        <dt>ClickUp</dt><dd>Folder Desarrollo del producto, 6 listas</dd><dt>Propósito</dt><dd>${PROCESO.proposito}</dd></dl></section>
    </div>
    <h2 class="sub-g">Resultados esperados</h2>
    <div class="resultados" id="resultados"></div></div>`;

  el.querySelector('#btn-piloto-h').onclick = abrirPiloto;
  const NOMBRES = { a: 'Restricciones', b: 'Estrategia', c: 'Elementos', d: 'Verificación', e: 'Defectos', f: 'Trazabilidad' };
  const matiz = (t) => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const iniciales = (t) => (t || '?').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';
  function pintarHero() {
    const st = store.get(), res = st.resultados, ok = RESULTADOS.filter((r) => res[r.id] === 'cumplido').length;
    const lis = (st.ratings && Object.keys(st.ratings).length) || 0;
    const nivel = nivelAlcanzado(st.ratings).nivel;
    const tareas = clickup.datos?.resumen?.total ?? 0, runs = github.datos?.ci?.total ?? 0;
    el.querySelector('#hero-kpis').innerHTML = [['Resultados', ok, '/6', '#2fa57c', 'res'], ['Atributos', lis, '/9', '#f0a33a', 'atr'], ['Nivel ISO', nivel, '', '#7d8cff', 'niv'], ['Tareas', tareas, '', '#e8577e', 'tar'], ['Runs de CI', runs, '', '#35c4c4', 'ci']]
      .map(([t, v, suf, c, ic]) => `<div class="hk" style="--c:${c}"><small>${t}</small><b class="mono"><i aria-hidden="true">${ICONOS_HK[ic]}</i><span class="hk-v"><span data-cuenta="${v}">${v}</span>${suf}</span></b></div>`).join('');
    if (!el._heroListo) { animarNumeros(el.querySelector('#hero-kpis')); el._heroListo = true; }
    // Ruta: seis nodos unidos por una línea con pulso
    const nodos = RESULTADOS.map((r, i) => {
      const elegido = res[r.id] || '', sg = resultadoSugerido(r.id).estado, est = elegido || (sg === 'sin' ? '' : sg), propio = !!elegido;
      return `<a class="nodo ${est ? 'e-' + est : ''} ${propio ? 'propio' : ''}" href="#/proceso" data-nodo="${r.id}" style="--i:${i}" aria-label="Resultado ${r.id}: ${NOMBRES[r.id]}, ${est || 'sin datos'}"><span class="hex mono">${r.id}</span><b>${NOMBRES[r.id]}</b><em>${propio ? est : est ? 'sugerido' : '–'}</em></a>`;
    }).join('<i class="enlace" aria-hidden="true"></i>');
    el.querySelector('#ruta').innerHTML = `<div class="ruta">${nodos}</div>`;
    el.querySelectorAll('[data-nodo]').forEach((n) => (n.onclick = (ev) => { ev.preventDefault(); const c = el.querySelectorAll('.ficha-res')[RESULTADOS.findIndex((r) => r.id === n.dataset.nodo)]; c?.scrollIntoView({ behavior: 'smooth', block: 'center' }); c?.classList.add('destello'); setTimeout(() => c?.classList.remove('destello'), 1200); }));
    const a = st.pareja.a, b = st.pareja.b;
    el.querySelector('#avatares').innerHTML = `<div class="av-p" style="--h:${matiz(a || 'a')}"><span>${a ? esc(iniciales(a)) : '?'}</span><small>${esc(a || 'Integrante 1')}</small></div><i class="link-p ${a && b ? 'on' : ''}" aria-hidden="true"></i><div class="av-p" style="--h:${matiz(b || 'b')}"><span>${b ? esc(iniciales(b)) : '?'}</span><small>${esc(b || 'Integrante 2')}</small></div>${a && b ? '<em class="lista-p">Pareja lista</em>' : ''}`;
  }

  // Autocompletado de integrantes
  let gente = personasRapido();
  const cargar = () => personas().then((l) => { gente = l; });
  cargar();
  const alVivo = () => { if (!gente.length || !estadoPersonas().fuentes.length) cargar(); };
  addEventListener('vivo', alVivo);
  for (const k of ['a', 'b']) {
    const inp = el.querySelector('#pa-' + k), lista = el.querySelector('#sug-' + k);
    let sel = 0, visibles = [];
    const pintar = () => {
      const q = norm(inp.value.trim()), otro = norm(store.get().pareja[k === 'a' ? 'b' : 'a'] || '');
      visibles = gente.filter((p) => norm(p.nombre) !== otro && (!q || norm(p.nombre).includes(q))).slice(0, 30);
      sel = Math.min(sel, Math.max(0, visibles.length - 1));
      const sinCu = !estadoPersonas().fuentes.includes('ClickUp');
      lista.innerHTML = (visibles.length
        ? `<div class="cab">${gente.length} personas del proyecto</div>` + visibles.map((p, i) => `<button type="button" role="option" data-i="${i}" class="${i === sel ? 'sel' : ''}">${p.avatar ? `<img src="${esc(p.avatar)}&s=48" alt="">` : `<span class="av">${esc(p.nombre.slice(0, 2).toUpperCase())}</span>`}<span>${esc(p.nombre)}</span><small>${esc(p.origen)}${p.extra ? ' · ' + esc(p.extra) : ''}</small></button>`).join('')
        : `<div class="cab">${gente.length ? 'Sin coincidencias; puedes escribir el nombre' : 'Cargando personas… puedes escribir el nombre'}</div>`)
        + (sinCu ? '<button type="button" class="conectar-cu" data-conectar>Conectar ClickUp para ver a todo el equipo</button>' : '');
      abrirFlotante();
    };
    const raiz = document.getElementById('ventana');
    /** La lista flota sobre todo (fuera de las tarjetas) y se coloca arriba o abajo según el espacio libre. */
    const colocar = () => {
      const r = inp.getBoundingClientRect(), abajo = innerHeight - r.bottom - 16, arriba = r.top - 16, sobre = abajo < 220 && arriba > abajo;
      lista.style.left = `${Math.max(8, r.left)}px`; lista.style.width = `${Math.min(r.width, innerWidth - 16)}px`;
      lista.style.maxHeight = `${Math.max(140, Math.min(340, sobre ? arriba : abajo))}px`;
      if (sobre) { lista.style.top = 'auto'; lista.style.bottom = `${innerHeight - r.top + 8}px`; } else { lista.style.bottom = 'auto'; lista.style.top = `${r.bottom + 8}px`; }
    };
    const abrirFlotante = () => { if (lista.parentElement !== raiz) raiz.append(lista); lista.classList.add('flotante'); lista.hidden = false; inp.setAttribute('aria-expanded', 'true'); colocar(); };
    const cerrar = () => { lista.hidden = true; inp.setAttribute('aria-expanded', 'false'); };
    addEventListener('resize', () => { if (!lista.hidden) colocar(); });
    el.addEventListener('scroll', () => { if (!lista.hidden) colocar(); }, true);
    const elegir = (p) => { inp.value = p.nombre; store.mutar((s) => { s.pareja[k] = p.nombre; }, { historia: false }); cerrar(); toast(`${p.nombre} añadido`); };
    inp.addEventListener('focus', async () => { if (!gente.length) gente = await personas(); pintar(); });
    inp.addEventListener('click', pintar);
    inp.addEventListener('input', () => { store.mutar((s) => { s.pareja[k] = inp.value; }, { historia: false }); sel = 0; pintar(); });
    inp.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); sel = Math.min(sel + 1, visibles.length - 1); pintar(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); sel = Math.max(sel - 1, 0); pintar(); }
      else if (ev.key === 'Enter' && !lista.hidden && visibles[sel]) { ev.preventDefault(); elegir(visibles[sel]); }
      else if (ev.key === 'Escape') cerrar();
    });
    lista.addEventListener('pointerdown', (ev) => { if (ev.target.closest('[data-conectar]')) { ev.preventDefault(); cerrar(); abrirAjustes(); return; } const b = ev.target.closest('[data-i]'); if (b) { ev.preventDefault(); elegir(visibles[+b.dataset.i]); } });
    inp.addEventListener('blur', () => setTimeout(cerrar, 120));
  }
  el.querySelector('#pa-fecha').addEventListener('input', (ev) => store.mutar((s) => { s.fecha = ev.target.value; }, { historia: false }));

  const cont = el.querySelector('#resultados');
  function pintar() {
    const res = store.get().resultados;
    cont.innerHTML = RESULTADOS.map((r) => {
      const sg = resultadoSugerido(r.id), elegido = res[r.id] || '';
      return `<article class="ficha-res" data-e="${elegido}"><header><span class="letra-r mono">${r.id}</span><p>${esc(r.texto)}</p></header>
        <div class="grupo" role="radiogroup" aria-label="Estado del resultado ${r.id}">${OPC.map(([v, t]) => `<button type="button" role="radio" aria-checked="${elegido === v}" data-v="${v}" data-r="${r.id}" class="op ${elegido === v ? 'sel' : ''}">${t}</button>`).join('')}</div>
        <p class="sug"><span class="mono">sugerido: ${sg.estado}</span> ${esc(sg.texto)} ${sg.url ? `<a href="${esc(sg.url)}" target="_blank" rel="noopener">evidencia</a>` : ''}</p>
        ${sg.estado !== 'sin' && !elegido ? `<button type="button" class="btn" data-aceptar="${r.id}" data-v="${sg.estado}">aceptar sugerencia</button>` : ''}</article>`;
    }).join('');
    pintarHero();
    cont.querySelectorAll('.op').forEach((b) => (b.onclick = () => { store.mutar((s) => { s.resultados[b.dataset.r] = b.dataset.v; }); const c = el.querySelector(`.ficha-res:nth-child(${RESULTADOS.findIndex((r) => r.id === b.dataset.r) + 1})`); c?.classList.add('pop'); setTimeout(() => c?.classList.remove('pop'), 500); }));
    cont.querySelectorAll('[data-aceptar]').forEach((b) => (b.onclick = () => { store.mutar((s) => { s.resultados[b.dataset.aceptar] = b.dataset.v; }); toast('Resultado ' + b.dataset.aceptar + ' marcado'); }));
  }
  pintar();
  const baja = store.suscribir(pintar);
  addEventListener('vivo', pintar);
  return () => { baja(); removeEventListener('vivo', pintar); removeEventListener('vivo', alVivo); document.querySelectorAll('.sugs.flotante').forEach((x) => x.remove()); };
}
