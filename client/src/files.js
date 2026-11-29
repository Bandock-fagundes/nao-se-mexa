// v1.1: "ARQUIVOS OFICIAIS DO JOGO" — visualizador em tela cheia com cara de explorador de arquivos.
// Lê official-files.json e credits.json (gerados no build por scripts/gen-manifest.mjs): só metadados, SHA-256 e
// trechos curtos (≤16 linhas) desenhados em <canvas> com marca d'água (não selecionável). O código completo NÃO vem aqui.
import { W, D, T, CELL } from '../../shared/config.js';

const fmtSize = (n) => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1).replace('.', ',') + ' KB' : (n / 1048576).toFixed(2).replace('.', ',') + ' MB';
const fmtDate = (s) => { try { return new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); } catch { return s; } };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const WATERMARK = '© 2026 Gabriel (Bandock) — NÃO SE MEXA!';
const PROVENANCE = 'Proveniência: arquivo original, criado para este projeto. Conteúdo gerado por código (procedural) — nenhum recurso de terceiros (imagem, modelo, som ou fonte) é usado por ele.';

export class FilesOverlay {
  constructor(app) { this.app = app; this.el = null; this.data = null; this.credits = null; this.cat = 'autoria'; this.sel = null; this.prev = null; }
  async open() {
    if (!this.el) this.build();
    this.el.classList.remove('hidden');
    if (!this.data) {
      this.body.innerHTML = '<p class="fx-muted">Carregando…</p>';
      try {
        const [a, b] = await Promise.all([fetch('official-files.json').then(r => r.json()), fetch('credits.json').then(r => r.json()).catch(() => null)]);
        this.data = a; this.credits = b;
      } catch (e) { this.body.innerHTML = '<p class="fx-muted">Não foi possível carregar a lista de arquivos (gerada no build).</p>'; return; }
      this.renderTree();
    }
    this.show(this.cat);
  }
  close() { if (this.el) this.el.classList.add('hidden'); this.stopPreview(); }
  build() {
    const el = this.el = document.createElement('div');
    el.id = 'filesOverlay'; el.className = 'hidden';
    el.innerHTML = `<div class="fx-win">
      <div class="fx-title"><span class="fx-dots"><i></i><i></i><i></i></span><b>Arquivos oficiais do jogo</b><span class="fx-path"></span><button class="fx-close" title="Fechar (Esc)">✕</button></div>
      <div class="fx-main"><nav class="fx-side"></nav><section class="fx-body"></section></div>
      <div class="fx-status"></div></div>`;
    document.body.appendChild(el);
    this.side = el.querySelector('.fx-side'); this.body = el.querySelector('.fx-body'); this.status = el.querySelector('.fx-status'); this.pathEl = el.querySelector('.fx-path');
    el.querySelector('.fx-close').onclick = () => this.close();
    el.addEventListener('contextmenu', (e) => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
    el.addEventListener('copy', (e) => { if (e.target.closest && e.target.closest('.fx-code')) e.preventDefault(); });
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !el.classList.contains('hidden')) { e.stopPropagation(); this.close(); } }, true);
  }
  renderTree() {
    const cats = this.data.categories;
    const groups = []; for (const c of cats) { let g = groups.find(x => x.folder === c.folder); if (!g) groups.push(g = { folder: c.folder, items: [] }); g.items.push(c); }
    let h = `<div class="fx-item${this.cat === 'autoria' ? ' on' : ''}" data-cat="autoria">✦ Autoria</div>`;
    for (const g of groups) {
      if (g.items.length === 1 && g.items[0].name.startsWith(g.folder.split('/')[0])) h += `<div class="fx-item" data-cat="${g.items[0].id}">▸ ${esc(g.folder)}</div>`;
      else { h += `<div class="fx-folder">▾ ${esc(g.folder)}</div>`; for (const c of g.items) h += `<div class="fx-item sub" data-cat="${c.id}">▸ ${esc(c.name)}</div>`; }
    }
    h += `<div class="fx-item" data-cat="licencas">§ Licenças de terceiros</div>`;
    this.side.innerHTML = h;
    this.side.querySelectorAll('.fx-item').forEach(n => n.onclick = () => this.show(n.dataset.cat));
    const tot = this.data.files.reduce((a, f) => a + f.size, 0);
    this.status.textContent = `${this.data.files.length} arquivos · ${fmtSize(tot)} · versão ${this.data.version} · lista gerada em ${fmtDate(this.data.generated)} · ${this.data.note}`;
  }
  show(cat) {
    this.cat = cat; this.stopPreview();
    this.side.querySelectorAll('.fx-item').forEach(n => n.classList.toggle('on', n.dataset.cat === cat));
    if (cat === 'autoria') return this.showAuthorship();
    if (cat === 'licencas') return this.showLicenses();
    const c = this.data.categories.find(x => x.id === cat); if (!c) return;
    this.pathEl.textContent = `NÃO SE MEXA! › ${c.folder}${c.name !== c.folder ? ' › ' + c.name : ''}`;
    const files = this.data.files.filter(f => f.cat === cat);
    let extra = '';
    if (c.map) extra = `<div class="fx-card"><h3>Mapa da mansão (gerado agora pelo shared/mapgen.js)</h3><p class="fx-muted">Planta vista de cima dos 4 andares, criada no seu navegador a partir de uma semente — a mesma função que o servidor usa. Cada partida tem uma casa diferente.</p><canvas class="fx-map" width="880" height="560"></canvas><div class="row"><button class="ghost small fx-newmap">Gerar outra mansão</button><span class="fx-muted fx-seed"></span></div></div>`;
    if (c.creature) extra = `<div class="fx-card"><h3>A criatura (modelo 3D gerado por código)</h3><canvas class="fx-cr" width="520" height="420"></canvas><p class="fx-muted">Esqueleto, malha e animações são construídos em JavaScript (render/creature.js) — sem modelo 3D importado.</p></div>`;
    if (c.audio) extra = `<div class="fx-card"><h3>Todo o áudio é procedural</h3><p>Nenhuma amostra de áudio externa: cada som (passos, portas, respiração e rugido da criatura, apagão) e toda a música (canção de ninar do menu, drone de tensão, camada de pavor) são sintetizados em tempo real com a Web Audio API — osciladores, ruído filtrado, envelopes e reverb gerado em código.</p><div class="row fx-sounds">${['breath', 'growl', 'roar', 'cstep', 'heartbeat', 'power_down', 'creak'].map(k => `<button class="ghost small" data-snd="${k}">▶ ${k}</button>`).join('')}</div></div>`;
    this.body.innerHTML = `${extra}<div class="fx-split"><ul class="fx-list">${files.map((f, i) => `<li data-i="${this.data.files.indexOf(f)}"><span class="fx-fn">◦ ${esc(f.name)}</span><span class="fx-sz">${fmtSize(f.size)}</span><span class="fx-ds">${esc(f.desc)}</span></li>`).join('')}</ul><div class="fx-detail"></div></div>`;
    this.body.querySelectorAll('.fx-list li').forEach(li => li.onclick = () => this.detail(this.data.files[+li.dataset.i], li));
    const first = this.body.querySelector('.fx-list li'); if (first) first.click();
    if (c.map) this.drawMansion();
    if (c.creature) this.creaturePreview();
    if (c.audio) this.body.querySelectorAll('[data-snd]').forEach(b => b.onclick = () => { const a = this.app.audio; a.init(); a.play(b.dataset.snd, null, { volume: 0.8 }); });
  }
  detail(f, li) {
    this.body.querySelectorAll('.fx-list li').forEach(n => n.classList.toggle('on', n === li));
    const d = this.body.querySelector('.fx-detail');
    d.innerHTML = `<h3>${esc(f.name)}</h3><table class="fx-meta">
      <tr><th>Caminho</th><td>${esc(f.path)}</td></tr><tr><th>Tamanho</th><td>${fmtSize(f.size)} · ${f.lines} linhas</td></tr>
      <tr><th>O que faz</th><td>${esc(f.desc)}</td></tr><tr><th>Criado</th><td>${fmtDate(f.created)} <span class="fx-muted">(data do arquivo no sistema)</span></td></tr>
      <tr><th>Modificado</th><td>${fmtDate(f.modified)}</td></tr><tr><th>SHA-256</th><td class="fx-hash">${f.sha256}</td></tr></table>
      <p class="fx-prov">${PROVENANCE}</p>
      <div class="fx-code"><canvas></canvas></div><p class="fx-muted">Trecho ilustrativo: linhas ${f.excerpt.from}–${f.excerpt.from + f.excerpt.lines.length - 1} de ${f.lines}. Imagem, não texto.</p>`;
    this.drawCode(d.querySelector('canvas'), f);
  }
  drawCode(cv, f) {
    const lines = f.excerpt.lines, lh = 17, pad = 12, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = 760, h = pad * 2 + lines.length * lh + 6;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = '100%'; cv.style.maxWidth = w + 'px';
    const x = cv.getContext('2d'); x.scale(dpr, dpr);
    x.fillStyle = '#0d0b0a'; x.fillRect(0, 0, w, h);
    x.font = '12.5px Consolas, "DejaVu Sans Mono", monospace'; x.textBaseline = 'top';
    lines.forEach((l, i) => {
      const y = pad + i * lh;
      x.fillStyle = '#5a5048'; x.fillText(String(f.excerpt.from + i).padStart(4, ' '), 6, y);
      const cmt = /^\s*(\/\/|#|;|\*|\/\*|<!--)/.test(l);
      x.fillStyle = cmt ? '#7f8f6a' : /\b(const|let|function|class|return|import|export|if|for|case|new)\b/.test(l) ? '#e3c590' : '#d8cfc2';
      x.fillText(l.replace(/\t/g, '  '), 46, y);
    });
    // marca d'água em diagonal, repetida
    x.save(); x.translate(w / 2, h / 2); x.rotate(-0.32); x.font = 'bold 15px Georgia, serif'; x.fillStyle = 'rgba(200,60,45,0.16)'; x.textAlign = 'center';
    for (let k = -3; k <= 3; k++) x.fillText(WATERMARK, (k % 2) * 140, k * 46);
    x.restore();
    x.font = '11px Georgia, serif'; x.fillStyle = 'rgba(230,200,170,0.55)'; x.textAlign = 'right'; x.fillText(WATERMARK, w - 8, h - 15);
  }
  async drawMansion(seed) {
    const cv = this.body.querySelector('.fx-map'); if (!cv) return;
    seed = seed || 'arquivos-oficiais';
    this.body.querySelector('.fx-seed').textContent = 'gerando…';
    const { generateMansion } = await import('../../shared/mapgen.js');
    const m = generateMansion(seed, { noCache: true, size: 3 });
    const g = cv.getContext('2d');
    g.fillStyle = '#0a0807'; g.fillRect(0, 0, cv.width, cv.height);
    const col = { [T.FLOOR]: '#3b332c', [T.WALL]: '#b19a78', [T.DOOR]: '#d47a3a', [T.STAIR]: '#5f8fd0', [T.LOW]: '#5e4c3a', [T.TALL]: '#7f5e3c', [T.EXIT]: '#4fe04f', [T.HOLE]: '#101828', [T.CURTAIN]: '#7a2030' };
    const names = ['Porão', 'Térreo', 'Segundo andar', 'Sótão'];
    const s = Math.min((cv.width / 2 - 20) / W, (cv.height / 2 - 34) / D);
    for (let L = 0; L < 4; L++) {
      const ox = (L % 2) * cv.width / 2 + 10, oy = Math.floor(L / 2) * cv.height / 2 + 26;
      g.fillStyle = '#e8d8c0'; g.font = '14px Georgia, serif'; g.fillText(names[L], ox, oy - 8);
      for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const t = m.levels[L].grid[z * W + x]; if (t === T.VOID) continue; g.fillStyle = col[t] || '#333'; g.fillRect(ox + x * s, oy + (D - 1 - z) * s, s + 0.4, s + 0.4); }
      g.fillStyle = 'rgba(232,216,192,.75)'; g.font = '9px Georgia, serif';
      for (const r of m.rooms) if (r.level === L && r.type !== 'corridor' && r.type !== 'stairs' && r.name) { const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; g.fillText(String(r.name).slice(0, 14), ox + cx * s - 18, oy + (D - cz) * s); }
      if (m.creatureSpawn && m.creatureSpawn.level === L) { g.fillStyle = '#ff3030'; g.beginPath(); g.arc(ox + m.creatureSpawn.x / CELL * s, oy + (D - m.creatureSpawn.z / CELL) * s, 4, 0, 7); g.fill(); }
    }
    g.fillStyle = 'rgba(200,60,45,0.5)'; g.font = '11px Georgia, serif'; g.textAlign = 'right'; g.fillText(WATERMARK, cv.width - 8, cv.height - 8); g.textAlign = 'left';
    this.body.querySelector('.fx-seed').textContent = `semente "${seed}" · ${m.rooms.length} cômodos · ${m.doors.length} portas · hash ${m.hash} · ● vermelho = onde ela acorda · verde = saída`;
    this.body.querySelector('.fx-newmap').onclick = () => this.drawMansion(Math.random().toString(36).slice(2, 9));
  }
  async creaturePreview() {
    const cv = this.body.querySelector('.fx-cr'); if (!cv) return;
    try {
      const THREE = await import('three');
      const { buildMaterials } = await import('./render/materials.js');
      const { buildCreature } = await import('./render/creature.js');
      const M = this.app.M || (this._M ||= buildMaterials(256));
      const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });
      r.setPixelRatio(1); r.setSize(cv.width, cv.height, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
      const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0b0908);
      sc.add(new THREE.HemisphereLight(0x8090b0, 0x201410, 1.6));
      const key = new THREE.SpotLight(0xffd6a0, 60, 20, 0.5, 0.6, 1.6); key.position.set(2.5, 3.5, 4); sc.add(key);
      const rim = new THREE.DirectionalLight(0x6070ff, 1.2); rim.position.set(-3, 3, -3); sc.add(rim);
      const cr = buildCreature(M); sc.add(cr.root); cr.root.traverse(o => { o.frustumCulled = false; });
      const cam = new THREE.PerspectiveCamera(38, cv.width / cv.height, 0.1, 50); cam.position.set(0, 1.9, 6.2); cam.lookAt(0, 1.55, 0);
      this.prev = { r, run: true };
      const t0 = performance.now();
      const loop = () => { if (!this.prev || !this.prev.run) return; const t = (performance.now() - t0) / 1000; cr.root.rotation.y = Math.sin(t * 0.35) * 0.9; try { cr.anim && cr.anim.update && cr.anim.update(1 / 60, { anim: 'idle', speed: 0 }); } catch { } r.render(sc, cam); requestAnimationFrame(loop); };
      loop();
    } catch (e) { console.warn(e); const g = cv.getContext('2d'); if (g) { g.fillStyle = '#ccc'; g.fillText('Prévia 3D indisponível neste dispositivo.', 20, 30); } }
  }
  stopPreview() { if (this.prev) { this.prev.run = false; try { this.prev.r.dispose(); } catch { } this.prev = null; } }
  showAuthorship() {
    this.pathEl.textContent = 'NÃO SE MEXA! › Autoria';
    const a = (this.credits && this.credits.authorship) || {};
    this.body.innerHTML = `<div class="fx-card fx-auth"><h3>Autoria e proveniência</h3>
      <p><b>${esc(a.design || 'Direção criativa, conceito, história, personagens, mecânicas e decisões de design: Gabriel (Bandock)')}</b></p>
      <p>${esc(a.production || 'Programação, gráficos procedurais, áudio procedural e build: produzidos com auxílio de IA (Hark), sob a direção do Gabriel')}</p>
      <p class="fx-muted">A IA foi uma ferramenta: o Gabriel decidiu o que o jogo é, como funciona e o que entra; o código e os recursos procedurais foram produzidos com auxílio de IA a partir dessas decisões.</p>
      <h3>O que estes arquivos comprovam</h3>
      <ul><li><b>Original e feito para este projeto:</b> cada arquivo listado aqui foi criado para o NÃO SE MEXA!.</li>
      <li><b>Procedural:</b> a mansão, os móveis, a criatura, as texturas, a música e os efeitos sonoros são gerados por código em tempo real.</li>
      <li><b>Sem recursos de terceiros no jogo:</b> nenhuma imagem, modelo 3D, som ou fonte externa é baixada ou embutida no jogo (fontes do sistema). As únicas fontes de terceiros ficam nas artes do instalador (licenças em "Licenças de terceiros").</li>
      <li><b>Bibliotecas de código aberto:</b> three.js, ws, Vite, Electron, electron-builder e NSIS — veja as licenças.</li>
      <li><b>Integridade:</b> o SHA-256 de cada arquivo identifica exatamente a versão publicada; a lista é gerada automaticamente no build.</li></ul>
      <p class="fx-muted">Este visualizador mostra só trechos curtos como imagem; o código-fonte completo não é distribuído aqui.</p></div>`;
  }
  showLicenses() {
    this.pathEl.textContent = 'NÃO SE MEXA! › Licenças de terceiros';
    const c = this.credits;
    if (!c) { this.body.innerHTML = '<p class="fx-muted">credits.json indisponível.</p>'; return; }
    this.body.innerHTML = `<div class="fx-card"><h3>Licenças de terceiros</h3><p class="fx-muted">${esc(c.assetsNote)}</p>
      <table class="fx-lic"><tr><th>Componente</th><th>Versão</th><th>Licença</th><th>Autor</th><th>Uso</th></tr>
      ${c.main.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.version)}</td><td>${esc(p.license)}</td><td>${esc(p.author)}</td><td>${esc(p.why)}</td></tr>`).join('')}</table>
      <p>Lista completa (${c.all.length} pacotes dos lockfiles, inclusive ferramentas de build) e os textos das licenças: <a href="THIRD_PARTY_LICENSES.md" target="_blank" rel="noopener">THIRD_PARTY_LICENSES.md</a>.</p></div>`;
  }
}
