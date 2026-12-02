// Copia la aplicación web (la misma de GitHub Pages) dentro del paquete de escritorio.
import { cpSync, rmSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..');
const destino = join(aqui, 'app');
rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });
for (const x of ['index.html', 'css', 'js', 'assets', 'datos', 'dashboard']) if (existsSync(join(raiz, x))) cpSync(join(raiz, x), join(destino, x), { recursive: true });
mkdirSync(join(destino, 'puente'), { recursive: true });
cpSync(join(raiz, 'puente', 'asistente.mjs'), join(destino, 'puente', 'asistente.mjs'));
writeFileSync(join(destino, 'version.json'), JSON.stringify({ v: 'escritorio' }));
console.log('Aplicación copiada en', destino);
