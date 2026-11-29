// v1.1: fumaça + capturas — menu (hover), Configurações → Créditos → Arquivos oficiais (+ mapa), partida solo (sala de
// teste): barra de detecção, lanterna no corredor, chave → porta → apagão "FASE 2 — ELA OUVE".
// Uso: node e2e/v11-smoke.mjs [pasta]
import fs from 'node:fs'; import path from 'node:path';
import { createGameServer } from '../server/index.js';
import { launch, newPage, sleep } from './launch.mjs';
const OUT = path.resolve(process.argv[2] || 'shots/v11'); fs.mkdirSync(OUT, { recursive: true });
const ONLY = (process.env.ONLY || 'menu,files,game').split(',');
const srv = await createGameServer({ port: 0 });
const errs = [];
const log = (...a) => { console.log('[v11]', ...a); if (String(a.join(' ')).includes('pageerror')) errs.push(a.join(' ')); };
const shot = (pg, n) => pg.screenshot({ path: path.join(OUT, n) }).then(() => log('captura', n));
let browser = await launch();
try {
  if (ONLY.includes('menu') || ONLY.includes('files')) {
    const pg = await newPage(browser, `http://localhost:${srv.port}/?intro=0&e2e=1&quality=low`, (...a) => log('page', ...a), 1280, 720);
    await pg.waitForSelector('#menu.on', { timeout: 120000 }); await sleep(2500);
    if (ONLY.includes('menu')) {
      await pg.hover('[data-go="settings"]'); await sleep(700);
      const vis = await pg.$$eval('#menu .menu-buttons > .mi', els => els.map(e => [e.textContent.trim(), getComputedStyle(e).opacity]));
      log('opacidade das opções com hover:', JSON.stringify(vis));
      await pg.mouse.move(1200, 700); await sleep(500);
      const vis2 = await pg.$$eval('#menu .menu-buttons > .mi', els => els.map(e => getComputedStyle(e).opacity));
      log('opacidade logo após tirar o mouse:', JSON.stringify(vis2));
      await pg.hover('[data-go="settings"]'); await sleep(400);
      await shot(pg, '1-menu.png');
    }
    if (ONLY.includes('files')) {
      await pg.click('[data-go="settings"]'); await sleep(900);
      await pg.click('#btnTestGame'); await sleep(500); await shot(pg, '2-testar-modal.png');
      await pg.evaluate(() => document.querySelector('#modalBtns button').click()); await sleep(300);
      await pg.click('#btnSetCredits'); await sleep(900);
      await pg.click('#btnOfficialFiles'); await sleep(1500);
      await shot(pg, '3-arquivos-autoria.png');
      await pg.evaluate(() => document.querySelector('#filesOverlay [data-cat="cliente"]').click()); await sleep(900);
      await shot(pg, '4-arquivos-codigo.png');
      await pg.evaluate(() => document.querySelector('#filesOverlay [data-cat="mapa"]').click()); await sleep(3500);
      await shot(pg, '5-arquivos-mapa.png');
      await pg.evaluate(() => document.querySelector('#filesOverlay [data-cat="criatura"]').click()); await sleep(5000);
      await shot(pg, '6-arquivos-criatura.png');
    }
    await pg.close();
  }
  if (ONLY.includes('game')) {
    await browser.close(); browser = await launch();
    const pg = await newPage(browser, `http://localhost:${srv.port}/testar?e2e=1&quality=medium`, (...a) => log('page', ...a), 1280, 720);
    await pg.waitForSelector('#testar.on');
    await pg.$eval('#tSeed', (e) => { e.value = 'jam-v11-1'; });
    await pg.evaluate(() => { const d = document.querySelector('#tDiag'); if (d) d.checked = false; });
    await pg.click('#tSolo');
    await pg.waitForFunction('window.__game && window.__game.lastSnap && !window.__game.frozen', { timeout: 300000, polling: 500 });
    log('partida no ar');
    await pg.evaluate(() => { window.__dres = []; window.__app.net.on('dres', (m) => window.__dres.push(m)); const cc = document.getElementById('controlsCard'); });
    await sleep(1200);
    await shot(pg, '7-jogo-inicio.png');
    // corredor reto mais longo do andar: lanterna olhando até o fim
    const cor = await pg.evaluate(() => {
      const g = window.__game, m = g.map, W = 84, D = 50, FLOOR = 1, CELL = 0.5;
      let best = null;
      for (const L of [1, 2, 0, 3]) { const lv = m.levels[L];
        for (let row = 2; row < D - 2; row++) { let st = null;
          for (let x = 1; x < W - 1; x++) { let ok = true; for (let dz = -1; dz <= 1; dz++) if (lv.grid[(row + dz) * W + x] !== FLOOR) ok = false;
            if (ok) { if (st === null) st = x; const len = x - st; if (!best || len > best.len) best = { L, row, x0: st, len }; } else st = null; } } }
      return { L: best.L, x: (best.x0 + 1.5) * CELL, z: (best.row + 0.5) * CELL, len: best.len * CELL };
    });
    log('corredor', JSON.stringify(cor));
    await pg.evaluate((c) => window.__app.net.send({ t: 'debug', cmd: 'creature', x: 2, z: 2, level: c.L === 0 ? 3 : 0, state: 'freeze' }), cor);
    await pg.evaluate((c) => window.__app.net.send({ t: 'debug', cmd: 'tp', x: c.x, z: c.z, level: c.L, yaw: -Math.PI / 2 }), cor);
    await sleep(800);
    await pg.evaluate(() => { const g = window.__game; g.setLook(-Math.PI / 2, -0.05); g.p.fl = true; });
    await sleep(1500);
    await shot(pg, '8-lanterna-corredor.png');
    // tira a criatura de perto, pega a 1ª chave e coloca na porta → apagão + cartão da FASE 2
    await pg.evaluate((c) => window.__app.net.send({ t: 'debug', cmd: 'creature', x: 2, z: 2, level: 3, state: 'freeze' }), cor);
    await pg.evaluate(() => window.__app.net.send({ t: 'debug', cmd: 'keys' })); await sleep(600);
    const keys = await pg.evaluate(() => (window.__dres.find(d => d.keys) || {}).keys);
    const k = keys && keys[0]; log('chave', JSON.stringify(k));
    if (k) {
      await pg.evaluate((k) => window.__app.net.send({ t: 'debug', cmd: 'tp', x: k.ax ?? k.x, z: k.az ?? k.z, level: k.level }), k); await sleep(700);
      if (k.id !== null && k.id !== undefined) { await pg.evaluate((k) => window.__app.net.send({ t: 'act', kind: 'container', id: k.id, part: k.part ?? 0, open: true }), k); await sleep(400); }
      await pg.evaluate((k) => window.__app.net.send({ t: 'act', kind: 'key', key: k.key, id: k.id }), k); await sleep(600);
      const ex = await pg.evaluate(() => window.__game.map.exit);
      await pg.evaluate((e) => window.__app.net.send({ t: 'debug', cmd: 'tp', x: e.x, z: e.z + 1.2, level: e.level ?? 1, yaw: 0 }), ex); await sleep(700);
      await pg.evaluate(() => window.__app.net.send({ t: 'act', kind: 'exit', id: 0 }));
      await pg.waitForFunction(() => document.querySelector('#blackout .bo-l2.on'), { timeout: 20000, polling: 50 }).catch(() => log('cartão não apareceu'));
      log('blackout', JSON.stringify(await pg.evaluate(() => { const b = document.getElementById('blackout'); return { cls: b.className, op: b.querySelector('.bo-black').style.opacity, l1: b.querySelector('.bo-l1').textContent, parent: b.parentElement.id || b.parentElement.tagName, z: getComputedStyle(b).zIndex, disp: getComputedStyle(b).display }; })));
      await pg.evaluate(() => { const b = window.__app.blackout; cancelAnimationFrame(b.raf); }); // congela o quadro (o navegador de teste é lento demais para a captura)
      await shot(pg, '10-apagao-fase2.png');
      await pg.evaluate(() => window.__app.blackout.finish());
      const st = await pg.evaluate(() => ({ phase: window.__game.phase, frozen: window.__game.frozen, dep: window.__game.deposited, bo: !document.getElementById('blackout').classList.contains('hidden') }));
      log('fase', JSON.stringify(st));
      await pg.waitForFunction(() => !window.__game.frozen && document.getElementById('blackout').classList.contains('hidden'), { timeout: 20000 }).catch(() => { }); await sleep(500);
      const st2 = await pg.evaluate(() => ({ phase: window.__game.phase, frozen: window.__game.frozen, hud: document.getElementById('hObj').textContent }));
      log('depois do apagão', JSON.stringify(st2));
      await shot(pg, '11-fase2-hud.png');
    }
    await pg.evaluate((c) => window.__app.net.send({ t: 'debug', cmd: 'tp', x: c.x, z: c.z, level: c.L, yaw: -Math.PI / 2 }), cor); await sleep(800);
    await pg.evaluate(() => { window.__game.setLook(-Math.PI / 2, -0.05); }); await sleep(400);
    // visual do HUD/barra 3D: criatura CONGELADA à vista e medidor injetado no cliente (o navegador de teste roda a ~1-2 fps,
    // lento demais para o jogador sobreviver ao medidor real — a lógica do servidor é coberta por test/detection.test.js)
    if (!(await pg.evaluate(() => window.__game.p.alive))) { log('jogador morto: pulando captura da barra'); }
    else {
      const q = await pg.evaluate(() => { const p = window.__game.p; return { x: p.x, z: p.z, level: p.level, yaw: p.yaw }; });
      const gx = -Math.sin(q.yaw), gz = -Math.cos(q.yaw);
      await pg.evaluate((m) => window.__app.net.send(m), { t: 'debug', cmd: 'creature', x: q.x + gx * 6, z: q.z + gz * 6, level: q.level, yaw: Math.atan2(-gx, -gz), state: 'freeze' });
      for (let i = 0; i < 14; i++) { await pg.evaluate((v) => window.__game.onSus({ v, up: 1 }), Math.min(0.62, i * 0.06)); await sleep(150); }
      await pg.evaluate(() => { const d = window.__game.detect; d.shown = 0.62; d.v = 0.62; d.lastMsg = performance.now(); });
      await sleep(300);
      await shot(pg, '9-barra-deteccao.png');
    }
  }
} catch (e) { log('ERRO', e.stack || e.message); }
log('erros de página:', errs.length, errs.slice(0, 5).join(' | '));
await browser.close(); await srv.close();
