// Nova versão do app de PC em um comando:
//   cd desktop && npm run release -- 1.0.1            (Windows .exe + Linux .AppImage)
//   cd desktop && npm run release -- 1.0.1 --win      (só Windows)   · --linux (só Linux) · --mac (inclui o .zip do Mac)
//   NSM_OUT=/caminho/dist-desktop npm run release -- 1.0.1   (outra pasta de saída; padrão: dist-desktop/ na raiz do repositório)
// O que faz: grava a versão em desktop/package.json → compila o cliente e copia o jogo (stage) →
// gera NaoSeMexa-Setup-<versão>.exe, NaoSeMexa-<versão>.AppImage (e o .zip do Mac) + um .sha256 para cada um.
// As pastas intermediárias (*-unpacked) são apagadas no fim (use --keep-unpacked para mantê-las).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeChecksum } from './checksum.mjs';

const DESK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const version = args.find(a => /^\d+\.\d+\.\d+$/.test(a));
const pkgFile = path.join(DESK, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
if (version) { pkg.version = version; fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + '\n'); }
const V = pkg.version;
const out = process.env.NSM_OUT ? path.resolve(process.env.NSM_OUT) : path.resolve(DESK, pkg.build.directories.output);
const outArg = ['-c.directories.output=' + out];
console.log(`\n=== NÃO SE MEXA! para PC — versão ${V} → ${out} ===\n`);
const isWin = process.platform === 'win32';
const run = (cmd, a) => { const r = spawnSync(cmd, a, { cwd: DESK, stdio: 'inherit', shell: isWin, env: { ...process.env, NSM_OUT: out } }); if (r.status !== 0) process.exit(r.status ?? 1); };
const EB = path.join('node_modules', '.bin', isWin ? 'electron-builder.cmd' : 'electron-builder');
const only = args.includes('--win') ? 'win' : args.includes('--linux') ? 'linux' : null;
run('node', ['scripts/stage.mjs']);
if (only !== 'linux') run('node', ['scripts/build-win.mjs']);
if (only !== 'win') { run(EB, ['--linux', 'AppImage', '--x64', '--publish', 'never', ...outArg]); writeChecksum(path.join(out, `NaoSeMexa-${V}.AppImage`)); }
if (args.includes('--mac')) { run(EB, ['--mac', 'zip', '--x64', '--publish', 'never', ...outArg]); writeChecksum(path.join(out, `NaoSeMexa-${V}-mac-x64.zip`)); }
if (!args.includes('--keep-unpacked')) {
  for (const f of fs.readdirSync(out)) {
    if (/-unpacked$|^mac$|^mac-arm64$|^builder-debug\.yml$|^builder-effective-config\.yaml$|\.blockmap$|^\.icon-/.test(f)) fs.rmSync(path.join(out, f), { recursive: true, force: true });
  }
}
console.log('\nPronto. Arquivos em ' + out + ':');
for (const f of fs.readdirSync(out).sort()) if (f.includes(V)) console.log('  ' + f + '  (' + (fs.statSync(path.join(out, f)).size / 1048576).toFixed(1) + ' MB)');
