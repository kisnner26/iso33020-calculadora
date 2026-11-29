// Apariencia personalizable: colores, visor, chasis, fondo, densidad, bordes y animaciones. Se guarda en este navegador.
const K = 'iso33020:apariencia';
export const DEFECTO = { acento: 'ambar', acentoCustom: '#f0a33a', lcd: 'clasico', chasis: 'crema', fondo: 'grafito', densidad: 'normal', radio: 'normal', anim: 'completa', puntos: true };

export const OPCIONES = {
  acento: { ambar: ['Ámbar', '#f0a33a'], verde: ['Verde', '#2fa57c'], azul: ['Azul', '#4c7dff'], rosa: ['Rosa', '#e8577e'], rojo: ['Rojo', '#d9534f'], violeta: ['Violeta', '#8b6cf0'] },
  lcd: { clasico: ['Clásico', '#dfe5d6', '#25307a', '#e7ecde', '#d4dbca'], ambar: ['Ámbar', '#f1dfb2', '#5a3200', '#f6e8c4', '#e3cf9c'], hielo: ['Hielo', '#d6e6ee', '#0f3b5f', '#e2eef4', '#c3d8e3'], noche: ['Noche', '#0f1a14', '#6dff9a', '#16241c', '#0a120e'] },
  chasis: { crema: ['Crema', '#f3f2ee', '#fbfbf9', '#d6d4cd', '#f8f7f3'], hielo: ['Hielo', '#eaf0f5', '#f6f9fc', '#cdd7e0', '#f2f6fa'], gris: ['Gris', '#dcdde0', '#eceef0', '#b9bbc1', '#e6e7ea'], blanco: ['Blanco', '#ffffff', '#ffffff', '#dcdcdc', '#ffffff'] },
  fondo: { grafito: ['Grafito', '#17181b', '#1f2024'], noche: ['Noche', '#0e1322', '#151b2e'], negro: ['Negro', '#08080a', '#0d0d10'], papel: ['Papel', '#d9d6cc', '#cfccc1'] },
  densidad: { compacta: ['Compacta', 0.78], normal: ['Normal', 1], amplia: ['Amplia', 1.25] },
  radio: { recto: ['Recto', 10], normal: ['Normal', 22], redondo: ['Redondo', 32] },
  anim: { completa: ['Completas'], reducida: ['Reducidas'], ninguna: ['Ninguna'] },
};

export function leerApariencia() { try { return { ...DEFECTO, ...JSON.parse(localStorage.getItem(K)) }; } catch { return { ...DEFECTO }; } }
export function guardarApariencia(a) { localStorage.setItem(K, JSON.stringify(a)); }

/** Aplica la apariencia al documento como variables CSS. */
export function aplicarApariencia(a = leerApariencia()) {
  const r = document.documentElement, st = r.style, set = (k, v) => st.setProperty(k, v);
  const ac = a.acento === 'custom' ? a.acentoCustom : OPCIONES.acento[a.acento]?.[1] || '#f0a33a';
  set('--shift', ac); set('--acento', ac);
  const l = OPCIONES.lcd[a.lcd] || OPCIONES.lcd.clasico;
  set('--lcd-fondo', l[1]); set('--lcd-tinta', l[2]); set('--lcd-claro', l[3]); set('--lcd-oscuro', l[4]);
  const c = OPCIONES.chasis[a.chasis] || OPCIONES.chasis.crema;
  set('--chasis', c[1]); set('--papel', c[1]); set('--papel-2', c[2]); set('--tecla', c[2]); set('--papel-borde', c[3]); set('--tecla-borde', c[3]); set('--papel-top', c[4]);
  const f = OPCIONES.fondo[a.fondo] || OPCIONES.fondo.grafito, claro = a.fondo === 'papel';
  set('--fondo', f[1]); set('--fondo-2', f[2]);
  set('--texto', claro ? '#1b1c1f' : '#ecebe6'); set('--texto-2', claro ? '#55544e' : '#a3a29b'); set('--linea', claro ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.09)');
  set('--punto', a.puntos ? (claro ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.055)') : 'transparent');
  const k = (OPCIONES.densidad[a.densidad] || OPCIONES.densidad.normal)[1];
  [4, 8, 12, 16, 24, 32, 48].forEach((v, i) => set(`--e${i + 1}`, `${Math.round(v * k)}px`));
  set('--radio-panel', `${(OPCIONES.radio[a.radio] || OPCIONES.radio.normal)[1]}px`);
  r.dataset.anim = a.anim;
}
export const animacionReducida = () => document.documentElement.dataset.anim !== 'completa' || matchMedia('(prefers-reduced-motion: reduce)').matches;
