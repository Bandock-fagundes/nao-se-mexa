// v1.1: build HTML5 para o itch.io → dist-itch/nao-se-mexa-web.zip (index.html na raiz, caminhos relativos).
// O jogo é o mesmo; como a página não é servida pelo servidor do jogo, solo e multiplayer usam o servidor online
// (client/src/serverUrl.js), com a tela "Acordando o servidor…" e novas tentativas.
import { execFileSync } from 'node:child_process';
import { rmSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist-itch'), WEB = join(OUT, 'web'), ZIP = join(OUT, 'nao-se-mexa-web.zip');
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
execFileSync(process.execPath, [join(ROOT, 'scripts/gen-manifest.mjs')], { stdio: 'inherit', cwd: ROOT });
const vite = join(ROOT, 'node_modules/vite/bin/vite.js');
execFileSync(process.execPath, [vite, 'build', '--base', './', '--outDir', WEB, '--emptyOutDir'], { stdio: 'inherit', cwd: ROOT, env: { ...process.env, VITE_STANDALONE: '1' } });
if (!existsSync(join(WEB, 'index.html'))) throw new Error('index.html não gerado');
// zip com index.html na raiz (usa o 'zip' do sistema; no Windows, PowerShell Compress-Archive)
if (process.platform === 'win32') execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${WEB}\\*' -DestinationPath '${ZIP}' -Force`], { stdio: 'inherit' });
else execFileSync('zip', ['-qr9', ZIP, '.'], { cwd: WEB, stdio: 'inherit' });
console.log('[itch] pronto:', ZIP);
