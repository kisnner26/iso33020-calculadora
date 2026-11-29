export function toast(texto, ms = 2200) {
  const zona = document.querySelector('.toast-zona');
  if (!zona) return;
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = texto; t.setAttribute('role', 'status');
  zona.append(t);
  setTimeout(() => t.remove(), ms);
}
