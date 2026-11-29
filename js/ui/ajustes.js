import { store } from '../store.js';
import { token, github } from '../github.js';

export function abrirAjustes() {
  let d = document.getElementById('ajustes');
  if (!d) {
    d = document.createElement('dialog'); d.id = 'ajustes'; d.className = 'ajustes';
    d.innerHTML = `<h2>Ajustes</h2>
      <label class="fila-aj"><span><input type="checkbox" id="aj-sonido"> Sonido de clic en las teclas</span></label>
      <label class="fila-aj">Token personal de GitHub (opcional, solo lectura)
        <input type="password" id="aj-token" autocomplete="off" placeholder="ghp_…">
        <small>Se guarda solo en esta pestaña (sessionStorage), nunca en el repositorio. Sube el límite de 60 a 5000 solicitudes por hora.</small></label>
      <div class="acciones"><button class="btn" id="aj-cerrar" type="button">Cerrar</button><button class="btn primario" id="aj-guardar" type="button">Guardar</button></div>`;
    document.getElementById('ventana').append(d);
    d.querySelector('#aj-cerrar').onclick = () => d.close();
    d.querySelector('#aj-guardar').onclick = () => {
      store.mutar((s) => { s.ajustes.sonido = d.querySelector('#aj-sonido').checked; }, { historia: false });
      const t = d.querySelector('#aj-token').value;
      if (t !== token.get()) { token.set(t); github.cancelar(); github.refrescar(); }
      d.close();
    };
  }
  d.querySelector('#aj-sonido').checked = !!store.get().ajustes.sonido;
  d.querySelector('#aj-token').value = token.get();
  d.showModal();
}
