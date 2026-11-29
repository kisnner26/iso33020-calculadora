// Historial de hitos: guarda cómo evoluciona el nivel ISO y el nivel CMMI declarado.
import { store } from './store.js';
import { nivelAlcanzado, contarCalificados } from './calculo.js';
import { nivelDeclarado } from './cmmi.js';

export function registrarHito(motivo = '') {
  const e = store.get(), iso = nivelAlcanzado(e.ratings).nivel, cmmi = nivelDeclarado(e.cmmi?.juicios || {}), n = contarCalificados(e.ratings);
  const h = e.historia || [], u = h[h.length - 1];
  if (u && u.iso === iso && u.cmmi === cmmi && u.n === n && Date.now() - u.t < 60_000) return;
  store.mutar((s) => { s.historia = [...(s.historia || []), { t: Date.now(), iso, cmmi, n, motivo }].slice(-30); }, { historia: false });
}
