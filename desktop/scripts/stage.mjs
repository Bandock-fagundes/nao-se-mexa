// Prepara desktop/game/: compila o cliente (vite build na raiz) e copia server/, shared/, dist/ e public-eva/.
// O jogo em si continua na raiz do repositório (o deploy do Render não muda); aqui só ficam cópias para empacotar.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DESK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(DESK, '..');
const OUT = path.join(DESK, 'game'); // (não pode se chamar app/: o electron-builder trataria como pasta do app)
if (!process.argv.includes('--no-build')) execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const d of ['server', 'shared', 'dist', 'public-eva']) {
  const src = path.join(ROOT, d);
  if (!fs.existsSync(src)) { if (d === 'public-eva') continue; throw new Error('faltando: ' + src); }
  fs.cpSync(src, path.join(OUT, d), { recursive: true });
}
// o servidor e o código compartilhado são ES modules (o package.json da raiz tem "type": "module")
fs.writeFileSync(path.join(OUT, 'package.json'), JSON.stringify({ type: 'module', private: true }, null, 2));
console.log('desktop/game pronto:', fs.readdirSync(OUT).join(', '));
