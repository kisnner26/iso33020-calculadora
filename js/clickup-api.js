// Miembros de ClickUp leídos directamente desde el navegador con TU token personal (solo lectura).
// El token se guarda en este navegador (sessionStorage o, si lo pides, localStorage) y nunca va al repositorio.
const LISTAS = ['1800450000002285', '1800450000001291', '901422673349', '901422672550', '901422672539'];
const K = 'iso33020:cu-token';

export const tokenCu = {
  get: () => sessionStorage.getItem(K) || localStorage.getItem(K) || '',
  recordado: () => !!localStorage.getItem(K),
  set(t, recordar) { sessionStorage.removeItem(K); localStorage.removeItem(K); const v = (t || '').trim(); if (v) (recordar ? localStorage : sessionStorage).setItem(K, v); },
};

/** Devuelve { personas, error }. */
export async function miembrosClickUp() {
  const tk = tokenCu.get();
  if (!tk) return { personas: [], error: 'sin token' };
  const mapa = new Map(); let error = null;
  await Promise.all(LISTAS.map(async (l) => {
    try {
      const r = await fetch(`https://api.clickup.com/api/v2/list/${l}/member`, { headers: { Authorization: tk } });
      if (r.status === 401) { error = 'token no válido'; return; }
      if (!r.ok) return;
      for (const m of (await r.json()).members || []) if (m.username) mapa.set(m.id, { nombre: m.username, iniciales: m.initials || '' });
    } catch { error ||= 'sin conexión con ClickUp'; }
  }));
  return { personas: [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre)), error };
}
