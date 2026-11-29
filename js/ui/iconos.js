// Iconos propios, trazo 1.6px, rejilla 24x24.
const base = (d, t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const iconos = {
  proceso: base('<rect x="3" y="4" width="6.5" height="5" rx="1.4"/><rect x="14.5" y="4" width="6.5" height="5" rx="1.4"/><rect x="8.7" y="15" width="6.6" height="5" rx="1.4"/><path d="M9.5 6.5h5M6.2 9v2.5a1.5 1.5 0 0 0 1.5 1.5h2M17.8 9v2.5a1.5 1.5 0 0 1-1.5 1.5h-2M12 13v2"/>'),
  calculadora: base('<rect x="4.5" y="2.8" width="15" height="18.4" rx="3"/><rect x="7.4" y="5.8" width="9.2" height="4" rx="1"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.4h.01M12 17.4h.01M16 17.4h.01" stroke-width="2.4"/>'),
  evidencia: base('<path d="M3.5 20.5h17"/><rect x="5" y="12" width="3" height="6.5" rx=".8"/><rect x="10.5" y="7.5" width="3" height="11" rx=".8"/><rect x="16" y="10" width="3" height="8.5" rx=".8"/><path d="M4.5 6.5 9 4l4 2 6.5-3" />'),
  brechas: base('<path d="M3.5 20h4v-4h4.5v-4h4.5V8h4"/><path d="M3.5 20h17" opacity=".4"/><path d="M17 4.5v2.5M15.8 5.8 17 4.5l1.2 1.3"/>'),
  informe: base('<path d="M6 2.8h8.5l4 4v13a1.4 1.4 0 0 1-1.4 1.4H6a1.4 1.4 0 0 1-1.4-1.4V4.2A1.4 1.4 0 0 1 6 2.8z"/><path d="M14.2 3v4h4M8 16.5v-3M11.5 16.5v-5.5M15 16.5v-2"/>'),
  asistente: base('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5z"/><path d="M8.5 9.3h.01M12 9.3h.01M15.5 9.3h.01" stroke-width="2.4"/>'),
  cmmi: base('<path d="M3.5 20.5h17"/><rect x="4" y="15" width="3.4" height="5.5" rx=".8"/><rect x="8.9" y="11.5" width="3.4" height="9" rx=".8"/><rect x="13.8" y="8" width="3.4" height="12.5" rx=".8"/><path d="M18.5 3.5l.8 1.6 1.7.3-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.700-1.200-1.200 1.700-.300z" />'),
  piloto: base('<path d="M13 2.5 5.5 13.2H11L10 21.5l8-11.2h-5.6z"/>'),
  paleta: base('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 20.5 20.5"/>'),
  tema: base('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>'),
  ajustes: base('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
  presentacion: base('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20.5h8"/>'),
  pantalla: base('<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>'),
  chev: base('<path d="m14.5 6-6 6 6 6"/>', 16),
  mover: base('<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>', 16),
  posIzq: base('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/><rect x="3" y="4" width="6" height="16" rx="2" fill="currentColor" opacity=".35" stroke="none"/>'),
  posDer: base('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M15 4v16"/><rect x="15" y="4" width="6" height="16" rx="2" fill="currentColor" opacity=".35" stroke="none"/>'),
  posArr: base('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9.5h18"/><rect x="3" y="4" width="18" height="5.5" rx="2" fill="currentColor" opacity=".35" stroke="none"/>'),
  posAbj: base('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 14.5h18"/><rect x="3" y="14.5" width="18" height="5.5" rx="2" fill="currentColor" opacity=".35" stroke="none"/>'),
  externo: base('<path d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V14M14 4.5h5.5V10M19.5 4.5 11 13"/>', 16),
};
