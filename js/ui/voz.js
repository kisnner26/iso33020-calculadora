// Voz del navegador: elige la más natural disponible (neuronal / premium) y habla por frases.
const ok = typeof speechSynthesis !== 'undefined';
const PREF = [/natural|neural|online/i, /premium|enhanced|mejorada/i, /google/i, /paulina|m[oó]nica|jorge|diego|sabina|elvira|dalia|helena|laura/i];
let elegida = null;
function elegir() {
  if (!ok) return null;
  const es = speechSynthesis.getVoices().filter((v) => /^es([-_]|$)/i.test(v.lang));
  if (!es.length) return null;
  const punt = (v) => {
    let p = PREF.reduce((a, re, i) => a + (re.test(v.name) ? (PREF.length - i) * 10 : 0), 0);
    if (/es[-_](MX|US|419)/i.test(v.lang)) p += 4; else if (/es[-_]ES/i.test(v.lang)) p += 2;
    if (/eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bells|boing|bubbles|cellos|zarvox/i.test(v.name)) p -= 50;
    if (!v.localService) p += 1;
    return p;
  };
  return (elegida = es.sort((a, b) => punt(b) - punt(a))[0]);
}
if (ok) { speechSynthesis.addEventListener?.('voiceschanged', elegir); elegir(); }
export const vozDisponible = ok;
export const nombreVoz = () => (elegida || elegir())?.name || 'predeterminada';
export function hablar(texto, { rate = 0.98 } = {}) {
  if (!ok || !texto) return;
  try {
    const v = elegida || elegir();
    const frases = String(texto).replace(/\s+/g, ' ').match(/[^.!?;:]+[.!?;:]?/g) || [texto];
    for (const f of frases) {
      if (!f.trim()) continue;
      const u = new SpeechSynthesisUtterance(f.trim());
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-MX';
      u.rate = rate; u.pitch = 1;
      speechSynthesis.speak(u);
    }
  } catch { /* sin voz */ }
}
export const callar = () => { try { if (ok) speechSynthesis.cancel(); } catch { /* sin voz */ } };
