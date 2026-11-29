// Gera o instalador do Windows: NaoSeMexa-Setup-<versão>.exe (NSIS 64 bits, tema escuro do jogo).
//  1) electron-builder --win dir --x64  → win-unpacked/ (NaoSeMexa.exe com ícone e metadados; assinado se houver CSC_LINK)
//  2) arte do instalador (build/installer/make-art.py + make-sound.py, Python 3 + Pillow) se ainda não existir
//  3) makensis build/installer/installer.nsi (NSIS ≥ 3.08 nativo: Linux `apt install nsis`, Windows `winget install NSIS.NSIS`)
//     — funciona igual em Linux (x64/ARM64), macOS e Windows, sem wine.
//  4) arquivo .sha256 ao lado do instalador
// Variáveis: NSM_OUT=<pasta de saída> · CSC_LINK=<.pfx> + CSC_KEY_PASSWORD=<senha> (assinatura; ver README)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeChecksum } from './checksum.mjs';

const DESK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(DESK, 'package.json'), 'utf8'));
const OUT = process.env.NSM_OUT ? path.resolve(process.env.NSM_OUT) : path.resolve(DESK, pkg.build.directories.output);
const INST = path.join(DESK, 'build', 'installer');
const ART = path.join(INST, 'art');
const isWin = process.platform === 'win32';
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { cwd: DESK, stdio: 'inherit', shell: isWin, ...opts });
  if (r.status !== 0) { console.error(`falhou: ${cmd} ${args.join(' ')}`); process.exit(r.status ?? 1); }
};

// 1) app empacotado
run(path.join('node_modules', '.bin', isWin ? 'electron-builder.cmd' : 'electron-builder'), ['--win', 'dir', '--x64', '--publish', 'never', '-c.directories.output=' + OUT]);
const SRC = path.join(OUT, 'win-unpacked');
if (!fs.existsSync(path.join(SRC, 'NaoSeMexa.exe'))) throw new Error('win-unpacked/NaoSeMexa.exe não foi gerado');

// 2) arte (gerada; não vai para o repositório)
const VERSION = pkg.version;
const stamp = path.join(ART, '.version');
if (!fs.existsSync(path.join(ART, 'inst-welcome.bmp')) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== VERSION) {
  const py = isWin ? 'python' : 'python3';
  run(py, [path.join(INST, 'make-art.py')], { env: { ...process.env, NSM_VERSION: VERSION } });
  run(py, [path.join(INST, 'make-sound.py')]);
  fs.writeFileSync(stamp, VERSION);
}

// 3) makensis
function findMakensis() {
  const c = isWin
    ? [process.env.MAKENSIS, 'C:\\Program Files (x86)\\NSIS\\makensis.exe', 'C:\\Program Files\\NSIS\\makensis.exe']
    : [process.env.MAKENSIS, '/usr/bin/makensis', '/usr/local/bin/makensis', '/opt/homebrew/bin/makensis'];
  return c.find(p => p && fs.existsSync(p));
}
const makensis = findMakensis();
if (!makensis) throw new Error('makensis (NSIS ≥ 3.08) não encontrado. Linux: sudo apt-get install -y nsis · Windows: winget install NSIS.NSIS · macOS: brew install makensis');
const sizeKB = Math.ceil(dirSize(SRC) / 1024);
const outFile = path.join(OUT, `NaoSeMexa-Setup-${VERSION}.exe`);
const defs = [
  `-DVERSION=${VERSION}`, `-DSRC=${SRC}`, `-DOUTFILE=${outFile}`, `-DART=${ART}`,
  `-DAPPICON=${path.join(DESK, 'build', 'icon.ico')}`, `-DSIZE_KB=${sizeKB}`,
];
if (process.env.CSC_LINK) defs.push(`-DSIGNCMD=node "${path.join(DESK, 'scripts', 'sign.mjs')}"`); // assina instalador e desinstalador
const sep = isWin ? '/' : '-';
run(makensis, [`${sep}V2`, `${sep}INPUTCHARSET`, 'UTF8', ...defs.map(d => sep + d.slice(1)), path.join(INST, 'installer.nsi')], { shell: false });

// 4) SHA-256
writeChecksum(outFile);
console.log(`\nInstalador: ${outFile} (${(fs.statSync(outFile).size / 1048576).toFixed(1)} MB)`);

function dirSize(d) {
  let n = 0;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    n += e.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return n;
}
