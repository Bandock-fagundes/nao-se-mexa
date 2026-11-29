// v1.1: gerado no build (npm run build). Produz, sem copiar o código-fonte inteiro:
//  - client/public/official-files.json  → overlay "Arquivos oficiais do jogo" (lista, tamanho, SHA-256, data, descrição, trecho curto)
//  - client/public/credits.json          → bibliotecas de terceiros (nome, versão, autor, licença, repositório) lidas dos package-lock
//  - client/public/THIRD_PARTY_LICENSES.md e ./THIRD_PARTY_LICENSES.md → avisos/licenças exigidos (textos MIT etc.)
// Só usa módulos nativos do Node (roda no deploy do Render também).
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUB = join(ROOT, 'client', 'public');
mkdirSync(PUB, { recursive: true });
const rd = (p) => readFileSync(join(ROOT, p));

// ---------------- arquivos oficiais ----------------
// at = regex da linha onde começa o trecho exibido (se não achar, começa no topo); n = linhas (10–20)
const CATS = [
  { id: 'cliente', folder: 'Código', name: 'Cliente (navegador)', files: [
    ['client/src/main.js', 'Fluxo do jogo: menus, salas, configurações, HUD e ligação com o servidor.', /v1\.1: objetivo curto/],
    ['client/src/game.js', 'Sessão de jogo no cliente: jogador local, predição, colegas, criatura interpolada, lanterna, interações.', /v1\.1: bem mais forte|this\.spot = new THREE\.SpotLight/],
    ['client/src/detect.js', 'Barra de detecção (HUD + barra 3D sobre a criatura + aviso direcional).', /update\(dt, g\)/],
    ['client/src/blackout.js', 'Apagão entre fases e cartão "FASE N — ELA …".', /play\(card/],
    ['client/src/net.js', 'Conexão WebSocket com o servidor (reconexão, ping).', null],
    ['client/src/input.js', 'Teclado e mouse (pointer lock).', null],
    ['client/src/render/renderer.js', 'Renderizador Three.js: qualidade, resolução dinâmica, pós-processamento.', null],
    ['client/src/files.js', 'Este visualizador de arquivos oficiais.', /export class FilesOverlay/],
  ] },
  { id: 'servidor', folder: 'Código', name: 'Servidor (Node.js)', files: [
    ['server/index.js', 'Servidor HTTP + WebSocket (porta $PORT), /health, arquivos do jogo.', null],
    ['server/rooms.js', 'Salas, códigos de convite, reconexão, envio de estado (inclui o medidor de detecção por jogador).', /barra de detecção — cada cliente/],
    ['server/match.js', 'Partida autoritativa: chaves, portas, saída, mortes, fases e apagão.', /advancePhase\(np, by\)/],
  ] },
  { id: 'compartilhado', folder: 'Código', name: 'Compartilhado', files: [
    ['shared/config.js', 'Constantes do jogo: fases, IA, barra de detecção, iluminação, sons.', /suspicion:/],
    ['shared/world.js', 'Colisão, linha de visão e portas sobre a grade da mansão.', null],
    ['shared/nav.js', 'Navegação (caminhos) da criatura pela casa.', null],
    ['shared/sound.js', 'Propagação de som entre cômodos e andares.', null],
    ['shared/rng.js', 'Gerador pseudoaleatório com semente (mesma mansão no servidor e no cliente).', null],
  ] },
  { id: 'mapa', folder: 'Mapa/Mansão', name: 'Mapa / Mansão', map: true, files: [
    ['shared/mapgen.js', 'Gerador procedural da mansão vitoriana (4 andares) a partir de uma semente.', null],
    ['client/src/render/mansion.js', 'Constrói a mansão 3D (paredes, pisos, portas, luminárias).', null],
    ['client/src/render/props.js', 'Móveis, gavetas, chaves e objetos derrubáveis.', null],
    ['client/src/render/textures.js', 'Texturas procedurais (madeira, papel de parede, pedra) geradas em código.', null],
  ] },
  { id: 'criatura', folder: 'Criatura', name: 'Criatura', creature: true, files: [
    ['server/creature.js', 'Máquina de estados da criatura (patrulha, alerta, perseguição, farejamento…).', /v1\.1: medidor de suspeita/],
    ['server/senses.js', 'Sentidos: visão (só quem se move), audição e olfato.', /export function visionCheck/],
    ['server/director.js', 'Diretor de ritmo/tensão (não revela a posição dos jogadores).', null],
    ['server/scent.js', 'Grade de rastros de cheiro que enfraquecem com o tempo.', null],
    ['client/src/render/creature.js', 'Modelo 3D articulado da criatura (SkinnedMesh) e animações, gerado em código.', null],
  ] },
  { id: 'audio', folder: 'Áudio', name: 'Áudio', audio: true, files: [
    ['client/src/audio.js', 'Efeitos sonoros sintetizados (Web Audio): passos, portas, respiração, rugido, apagão.', /case 'power_down'/],
    ['client/src/music.js', 'Música procedural: canção de ninar do menu, drone de tensão e camada de pavor.', /camada de PAVOR/],
  ] },
  { id: 'interface', folder: 'Interface', name: 'Interface', files: [
    ['client/index.html', 'Estrutura das telas (menu, HUD, pausa, créditos…).', /id="menu"/],
    ['client/src/style.css', 'Visual das telas e do HUD.', /barra de detecção \(HUD\)/],
    ['client/src/menuScene.js', 'Cena 3D do fundo do menu.', null],
    ['client/src/wakeup.js', 'Cena "acordando" no início da partida.', null],
    ['client/src/story.js', 'Bilhetes, diário e quadros da família Albuquerque.', null],
  ] },
  { id: 'instalador', folder: 'Instalador', name: 'Instalador (Windows)', files: [
    ['desktop/main.js', 'App Electron: sobe o servidor embutido e abre a janela do jogo.', null],
    ['desktop/preload.cjs', 'Ponte segura entre a página e o app.', null],
    ['desktop/build/installer/installer.nsi', 'Script NSIS do instalador temático (páginas e textos).', /até 3 jogadores|Function/],
    ['desktop/build/installer/make-art.py', 'Gera as artes do instalador.', null],
    ['desktop/scripts/build-win.mjs', 'Monta o instalador do Windows.', null],
  ] },
];
function excerpt(text, at, n = 16) {
  const lines = text.split(/\r?\n/);
  let i = 0;
  if (at) { const k = lines.findIndex(l => at.test(l)); if (k >= 0) i = Math.max(0, k - 1); }
  return { from: i + 1, lines: lines.slice(i, i + n).map(l => l.length > 110 ? l.slice(0, 107) + '…' : l) };
}
const files = [];
for (const c of CATS) for (const [path, desc, at] of c.files) {
  if (!existsSync(join(ROOT, path))) continue;
  const buf = rd(path), st = statSync(join(ROOT, path));
  const born = st.birthtimeMs && st.birthtimeMs > 0 ? st.birthtime : st.mtime;
  files.push({ cat: c.id, path, name: path.split('/').pop(), size: buf.length, lines: buf.toString('utf8').split('\n').length, sha256: createHash('sha256').update(buf).digest('hex'), created: born.toISOString(), modified: st.mtime.toISOString(), desc, excerpt: excerpt(buf.toString('utf8'), at) });
}
const pkg = JSON.parse(rd('package.json'));
const deskPkg = existsSync(join(ROOT, 'desktop/package.json')) ? JSON.parse(rd('desktop/package.json')) : {};
writeFileSync(join(PUB, 'official-files.json'), JSON.stringify({
  game: 'NÃO SE MEXA!', version: deskPkg.version || pkg.version, generated: new Date().toISOString(),
  note: 'Somente metadados e trechos curtos (até 16 linhas por arquivo). O código-fonte completo não é distribuído neste visualizador.',
  categories: CATS.map(c => ({ id: c.id, folder: c.folder, name: c.name, map: !!c.map, creature: !!c.creature, audio: !!c.audio })), files,
}));

// ---------------- terceiros ----------------
function licText(dir) {
  if (!existsSync(dir)) return null;
  const f = readdirSync(dir).find(n => /^(licen[sc]e|copying)(\.md|\.txt)?$/i.test(n)) || readdirSync(dir).find(n => /^licen[sc]e/i.test(n));
  return f ? readFileSync(join(dir, f), 'utf8') : null;
}
const repoUrl = (r) => { if (!r) return ''; let u = typeof r === 'string' ? r : r.url || ''; u = u.replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://').replace(/^github:/, 'https://github.com/'); if (/^[\w.-]+\/[\w.-]+$/.test(u)) u = 'https://github.com/' + u; return u; };
const author = (a) => !a ? '' : typeof a === 'string' ? a.replace(/\s*<[^>]*>/, '').replace(/\s*\([^)]*\)/, '') : a.name || '';
function fromLock(base, lockFile, scope) {
  const out = [];
  if (!existsSync(join(ROOT, lockFile))) return out;
  const lock = JSON.parse(rd(lockFile));
  for (const [k, v] of Object.entries(lock.packages || {})) {
    if (!k) continue;
    const name = k.split('node_modules/').pop();
    const dir = join(ROOT, base, k);
    let pj = {}; try { pj = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')); } catch { }
    out.push({ name, version: v.version || pj.version || '', license: v.license || pj.license || (pj.licenses && pj.licenses.map(l => l.type).join(' OR ')) || 'desconhecida', author: author(pj.author), repo: repoUrl(pj.repository) || pj.homepage || '', dev: !!v.dev, scope, dir });
  }
  return out;
}
const all = [...fromLock('.', 'package-lock.json', 'jogo (web/servidor)'), ...fromLock('desktop', 'desktop/package-lock.json', 'app de PC')];
// pacotes que vão DENTRO do jogo distribuído (texto completo da licença obrigatório)
const SHIPPED = [
  { name: 'three', scope: 'jogo (web/servidor)', why: 'renderização 3D (incluído no código do cliente)' },
  { name: 'ws', scope: 'jogo (web/servidor)', why: 'servidor WebSocket (multiplayer)' },
  { name: 'vite', scope: 'jogo (web/servidor)', why: 'empacotador; pequenos trechos de runtime vão no cliente' },
  { name: 'electron', scope: 'app de PC', why: 'app de PC (Chromium + Node.js; as licenças do Chromium vão junto em LICENSES.chromium.html)' },
  { name: 'ws', scope: 'app de PC', why: 'servidor embutido no app de PC' },
];
const TOOLS = [
  { name: 'electron-builder', why: 'empacota o app de PC' },
];
const EXTRA = [
  { name: 'NSIS (Nullsoft Scriptable Install System)', version: '3.x', license: 'zlib/libpng (partes bzip2/CPL)', author: 'Nullsoft e colaboradores', repo: 'https://nsis.sourceforge.io/License', why: 'instalador do Windows (o stub do NSIS vai dentro do NaoSeMexa-Setup.exe)' },
  { name: 'Fonte Creepster', version: '', license: 'SIL Open Font License 1.1', author: 'Sideshow', repo: 'https://fonts.google.com/specimen/Creepster', why: 'texto das artes do instalador (desktop/build/installer/src/fonts)' },
  { name: 'Fonte IM Fell English SC', version: '', license: 'SIL Open Font License 1.1', author: 'Igino Marini', repo: 'https://fonts.google.com/specimen/IM+Fell+English+SC', why: 'texto das artes do instalador' },
  { name: 'Fonte Special Elite', version: '', license: 'Apache License 2.0', author: 'Astigmatic', repo: 'https://fonts.google.com/specimen/Special+Elite', why: 'texto das artes do instalador' },
  { name: 'Fonte Cinzel', version: '', license: 'SIL Open Font License 1.1', author: 'Natanael Gama', repo: 'https://fonts.google.com/specimen/Cinzel', why: 'texto das artes do instalador' },
];
const pick = (name, scope) => all.find(p => p.name === name && (!scope || p.scope === scope));
const shipped = SHIPPED.map(s => { const p = pick(s.name, s.scope); return p ? { ...p, why: s.why, text: licText(p.dir) } : null; }).filter(Boolean);
const credits = {
  generated: new Date().toISOString(),
  authorship: {
    design: 'Direção criativa, conceito, história, personagens, mecânicas e decisões de design: Gabriel (Bandock)',
    production: 'Programação, gráficos procedurais, áudio procedural e build: produzidos com auxílio de IA (Hark), sob a direção do Gabriel',
  },
  assetsNote: 'O jogo (navegador e app) não usa fontes, imagens, modelos ou sons de terceiros: modelos, texturas, música e efeitos são gerados por código. Fontes do sistema (Georgia, Arial/Helvetica, monospace). As fontes abaixo aparecem só nas artes do instalador.',
  main: [
    ...shipped.map(p => ({ name: p.name, version: p.version, license: p.license, author: p.author, repo: p.repo, why: p.why, scope: p.scope })),
    ...TOOLS.map(t => { const p = pick(t.name); return p ? { name: p.name, version: p.version, license: p.license, author: p.author, repo: p.repo, why: t.why, scope: p.scope } : null; }).filter(Boolean),
    ...EXTRA,
  ],
  all: all.map(({ dir, ...p }) => p),
};
writeFileSync(join(PUB, 'credits.json'), JSON.stringify(credits));
let md = `# NÃO SE MEXA! — Licenças de terceiros\n\nGerado automaticamente por \`scripts/gen-manifest.mjs\` a partir de \`package-lock.json\` e \`desktop/package-lock.json\` em ${credits.generated}.\n\n`;
md += `## Autoria\n\n- ${credits.authorship.design}\n- ${credits.authorship.production}\n\n${credits.assetsNote}\n\n`;
md += `## Principais componentes\n\n| Componente | Versão | Licença | Autor | Onde | Repositório |\n|---|---|---|---|---|---|\n`;
for (const p of credits.main) md += `| ${p.name} | ${p.version || ''} | ${p.license} | ${p.author || ''} | ${p.why} | ${p.repo || ''} |\n`;
md += `\n## Textos de licença (componentes distribuídos com o jogo)\n\n`;
for (const p of shipped) md += `### ${p.name} ${p.version} (${p.scope})\n\n\`\`\`\n${(p.text || `Licença ${p.license} — texto não encontrado no pacote; ver ${p.repo}`).trim()}\n\`\`\`\n\n`;
md += `### NSIS\n\nO instalador do Windows é feito com o NSIS. Licença zlib/libpng: "This software is provided 'as-is', without any express or implied warranty. In no event will the authors be held liable for any damages arising from the use of this software. Permission is granted to anyone to use this software for any purpose, including commercial applications, and to alter it and redistribute it freely, subject to the following restrictions: 1. The origin of this software must not be misrepresented; you must not claim that you wrote the original software. If you use this software in a product, an acknowledgment in the product documentation would be appreciated but is not required. 2. Altered source versions must be plainly marked as such, and must not be misrepresented as being the original software. 3. This notice may not be removed or altered from any source distribution." Detalhes: https://nsis.sourceforge.io/License\n\n`;
md += `### Fontes das artes do instalador\n\nCreepster, IM Fell English SC e Cinzel: SIL Open Font License 1.1 (https://openfontlicense.org). Special Elite: Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0).\n\n`;
md += `## Todos os pacotes dos lockfiles (inclui ferramentas de build que não vão no jogo)\n\n| Pacote | Versão | Licença | Uso | Repositório |\n|---|---|---|---|---|\n`;
for (const p of credits.all) md += `| ${p.name} | ${p.version} | ${p.license} | ${p.scope}${p.dev ? ' (build)' : ''} | ${p.repo} |\n`;
writeFileSync(join(PUB, 'THIRD_PARTY_LICENSES.md'), md);
writeFileSync(join(ROOT, 'THIRD_PARTY_LICENSES.md'), md);
console.log(`[gen-manifest] ${files.length} arquivos oficiais · ${credits.all.length} pacotes · licenças: ${shipped.map(p => p.name + '@' + p.version + (p.text ? '' : '(sem texto!)')).join(', ')}`);
