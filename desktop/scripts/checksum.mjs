// Gera "<arquivo>.sha256" no formato do sha256sum ("<hash>  <nome>"), para conferir o download:
//   Windows: certutil -hashfile NaoSeMexa-Setup-1.0.0.exe SHA256   ·   Linux/macOS: sha256sum -c NaoSeMexa-Setup-1.0.0.exe.sha256
// Uso direto: node scripts/checksum.mjs <arquivo> [<arquivo>…]
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function writeChecksum(file) {
  const h = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'r'); const buf = Buffer.alloc(8 << 20); let n;
  while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n));
  fs.closeSync(fd);
  const hex = h.digest('hex');
  fs.writeFileSync(file + '.sha256', `${hex}  ${path.basename(file)}\n`);
  console.log(`SHA-256 ${path.basename(file)}: ${hex}`);
  return hex;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const f of process.argv.slice(2)) writeChecksum(f);
}
