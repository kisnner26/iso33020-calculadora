// Iconos propios, trazo 1.5px, rejilla 20x20.
const base = (d) => `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const iconos = {
  proceso: base('<rect x="3" y="3" width="14" height="14" rx="2.5"/><path d="M6.5 8h7M6.5 11h7M6.5 14h4"/>'),
  calculadora: base('<rect x="4" y="2.5" width="12" height="15" rx="2.5"/><rect x="6.5" y="5" width="7" height="3.2" rx=".8"/><path d="M7 11.5h.01M10 11.5h.01M13 11.5h.01M7 14.5h.01M10 14.5h.01M13 14.5h.01"/>'),
  evidencia: base('<path d="M3 16.5h14"/><path d="M5.5 16.5V10M10 16.5V5M14.5 16.5v-4.5"/>'),
  brechas: base('<path d="M3 16h3.5v-3.5H10V9h3.5V5.5H17"/><path d="M3 16h14" opacity=".35"/>'),
  informe: base('<path d="M5 2.5h7l3.5 3.5v11a1 1 0 0 1-1 1h-9.5a1 1 0 0 1-1-1v-13.5z"/><path d="M12 2.5V6h3.5M7 10.5h6M7 13.5h4"/>'),
  paleta: base('<circle cx="9" cy="9" r="5.5"/><path d="M13.2 13.2 17 17"/>'),
  colapsar: base('<rect x="3" y="3.5" width="14" height="13" rx="2.5"/><path d="M8 3.5v13"/>'),
  tema: base('<circle cx="10" cy="10" r="3.2"/><path d="M10 2.8v1.6M10 15.6v1.6M2.8 10h1.6M15.6 10h1.6M4.9 4.9l1.1 1.1M14 14l1.1 1.1M15.1 4.9 14 6M6 14l-1.1 1.1"/>'),
  ajustes: base('<path d="M3 6h8M15 6h2M3 14h2M9 14h8"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="14" r="2"/>'),
  externo: base('<path d="M8 4H5a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 5 16h9a1.5 1.5 0 0 0 1.5-1.5V12M11 3.5h5.5V9M16.5 3.5 9 11"/>'),
};
