// Assinatura Authenticode (opcional). Chamado pelo makensis (!finalize / !uninstfinalize) com o caminho do .exe.
// Só age se houver certificado: CSC_LINK=<caminho do .pfx/.p12> e CSC_KEY_PASSWORD=<senha>.
//   Windows: usa signtool.exe (Windows SDK) · Linux/macOS: usa osslsigncode (apt install osslsigncode / brew install osslsigncode)
// O NaoSeMexa.exe em si é assinado pelo electron-builder com as mesmas variáveis.
// Azure Trusted Signing: configure build.win.azureSignOptions no package.json (só em Windows) — ver README.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const file = process.argv[2];
const pfx = process.env.CSC_LINK, pass = process.env.CSC_KEY_PASSWORD || '';
const TS = process.env.NSM_TIMESTAMP_URL || 'http://timestamp.digicert.com';
if (!file || !pfx) process.exit(0);
let r;
if (process.platform === 'win32') {
  r = spawnSync('signtool', ['sign', '/f', pfx, '/p', pass, '/fd', 'sha256', '/tr', TS, '/td', 'sha256', '/d', 'NÃO SE MEXA!', file], { stdio: 'inherit' });
} else {
  const tmp = file + '.signed';
  r = spawnSync('osslsigncode', ['sign', '-pkcs12', pfx, '-pass', pass, '-h', 'sha256', '-ts', TS, '-n', 'NÃO SE MEXA!', '-i', 'https://nao-se-mexa-krxo.onrender.com', '-in', file, '-out', tmp], { stdio: 'inherit' });
  if (r.status === 0) fs.renameSync(tmp, file);
}
process.exit(r.status ?? 1);
