// NÃO SE MEXA! — versão para PC (Electron).
// O processo principal sobe o MESMO servidor do jogo (server/index.js) dentro do app, em 127.0.0.1 numa porta livre,
// servindo o cliente compilado (dist/), e abre a janela nele. Solo funciona 100% offline.
// "Hospedar na rede local" abre uma segunda porta em 0.0.0.0 (padrão 7777) que entrega as conexões ao mesmo servidor.
import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_DIR = path.join(__dirname, 'game');        // preenchida por scripts/stage.mjs (server/, shared/, dist/, public-eva/)
const TITLE = 'NÃO SE MEXA!';
const LAN_PORT = Number(process.env.NSM_LAN_PORT) || 7777;
const SELFTEST = process.env.NSM_SELFTEST === '1';   // usado só na verificação automática (capturas de tela)

let srv = null, win = null, lan = null, lanPort = 0;

if (SELFTEST || process.env.NSM_SOFTWARE_GL === '1') app.commandLine.appendSwitch('enable-unsafe-swiftshader'); // WebGL sem GPU (xvfb)
const gotLock = SELFTEST || app.requestSingleInstanceLock(); // uma janela só: abrir de novo foca a existente
if (!gotLock) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

async function startServer() {
  const { createGameServer } = await import(pathToFileURL(path.join(APP_DIR, 'server', 'index.js')).href);
  srv = await createGameServer({ port: 0, host: '127.0.0.1', dist: path.join(APP_DIR, 'dist') });
  return srv.port;
}

function lanIps() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== 'IPv4' && a.family !== 4) continue;
      if (a.internal || a.address.startsWith('169.254.')) continue;
      out.push({ ip: a.address, name });
    }
  }
  const score = (ip) => ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3;
  const virt = (n) => /vbox|virtual|vmware|docker|wsl|hyper-v|vethernet|tailscale|zerotier|hamachi/i.test(n) ? 1 : 0;
  out.sort((a, b) => virt(a.name) - virt(b.name) || score(a.ip) - score(b.ip));
  return [...new Set(out.map(o => o.ip))];
}

function listen(server, port) {
  return new Promise((resolve, reject) => {
    const onErr = (e) => { server.off('listening', onOk); reject(e); };
    const onOk = () => { server.off('error', onErr); resolve(server.address().port); };
    server.once('error', onErr); server.once('listening', onOk);
    server.listen(port, '0.0.0.0');
  });
}

async function hostLan() {
  if (!lan) {
    const s = net.createServer((sock) => srv.server.emit('connection', sock)); // HTTP + WebSocket do mesmo servidor
    try { lanPort = await listen(s, LAN_PORT); } catch { lanPort = await listen(s, 0); }
    lan = s;
  }
  return { port: lanPort, ips: lanIps() };
}
function stopLan() { if (lan) { try { lan.close(); } catch { } lan = null; } return true; }

ipcMain.on('desktop:info', (e) => { e.returnValue = { version: app.getVersion(), platform: process.platform, port: srv ? srv.port : 0 }; });
ipcMain.handle('desktop:hostLan', () => hostLan());
ipcMain.handle('desktop:stopLan', () => stopLan());
ipcMain.handle('desktop:fullscreen', () => { if (win) win.setFullScreen(!win.isFullScreen()); return win ? win.isFullScreen() : false; });

function createWindow(port) {
  const origin = `http://127.0.0.1:${port}`;
  const iconFile = path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png');
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600,
    backgroundColor: '#000000', title: `${TITLE} — v${app.getVersion()}`,
    icon: fs.existsSync(iconFile) ? iconFile : undefined,
    autoHideMenuBar: true, show: false, fullscreenable: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false },
  });
  win.removeMenu();
  win.on('page-title-updated', (e) => e.preventDefault()); // mantém a versão no título
  win.once('ready-to-show', () => { if (!SELFTEST) win.show(); });
  // F11 = tela cheia · Ctrl+Shift+I = ferramentas de desenvolvedor (diagnóstico)
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (input.control && input.shift && input.key.toLowerCase() === 'i') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  // links externos abrem no navegador; a janela nunca sai do servidor local
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url) && !url.startsWith(origin)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(origin)) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  win.on('closed', () => { win = null; });
  win.loadURL(origin + '/');
  return win;
}

// ---- verificação automática (NSM_SELFTEST=1 NSM_SHOT_DIR=…): captura o menu e uma partida solo, depois fecha ----
async function selfTest(w) {
  const dir = process.env.NSM_SHOT_DIR || path.join(os.tmpdir(), 'nsm-shots');
  fs.mkdirSync(dir, { recursive: true });
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const js = (code) => w.webContents.executeJavaScript(code, true);
  const shot = async (name) => { const img = await w.webContents.capturePage(); fs.writeFileSync(path.join(dir, name + '.png'), img.toPNG()); };
  const result = { version: app.getVersion(), title: w.getTitle(), steps: [] };
  const step = (k, v) => { result.steps.push({ k, v }); console.log('[selftest]', k, JSON.stringify(v)); };
  try {
    await new Promise(r => w.webContents.once('did-finish-load', r));
    w.showInactive();
    await wait(9000); // intro/menu 3D
    await js(`window.__intro && window.__intro.skip && window.__intro.skip(); true`); // pula a abertura
    await wait(2500);
    step('desktop', await js(`({ isDesktop: !!window.desktop, version: window.desktop && window.desktop.version, title: document.title, corner: document.querySelector('#menuCorner').textContent, screen: window.__app.screen })`));
    await shot('01-menu');
    await js(`document.querySelector('[data-go=mode][data-mode=solo]').click(); true`);
    await wait(2000);
    step('mode', await js(`({ screen: window.__app.screen, deskNetVisible: !document.querySelector('#deskNet').classList.contains('hidden'), options: [...document.querySelectorAll('#deskNetSeg button')].map(b => b.textContent) })`));
    await js(`document.querySelector('[data-net=lan]').click(); true`);
    await wait(1500);
    await js(`document.querySelector('#deskNet').scrollIntoView({ block: 'center' }); true`);
    await wait(500);
    step('lan', await js(`({ info: document.querySelector('#deskNetInfo').textContent, lan: window.__app.desk.lan })`));
    await shot('02-modo-servidor');
    await js(`document.querySelector('[data-net=local]').click(); document.querySelector('#name').value = 'Teste PC'; document.querySelector('#btnSolo').click(); true`);
    let ok = false;
    for (let i = 0; i < 90 && !ok; i++) { await wait(1000); ok = await js(`!!(window.__app.game && window.__app.room && window.__app.screen !== 'loading')`); }
    for (let i = 0; i < 90; i++) { if (!(await js(`!!(window.__app.loading && window.__app.loading.active)`))) break; await wait(1000); }
    await wait(5000);
    step('solo', await js(`({ game: !!window.__app.game, solo: !!(window.__app.room && window.__app.room.solo), screen: window.__app.screen, net: window.__app.net.state, url: window.__app.net.url, phase: window.__app.game && window.__app.game.phase })`));
    await shot('03-solo');
    result.ok = ok;
  } catch (e) { result.error = String(e && e.stack || e); console.error('[selftest] erro', e); }
  fs.writeFileSync(path.join(dir, 'selftest.json'), JSON.stringify(result, null, 2));
  app.quit();
}

if (process.platform === 'win32') app.setAppUserModelId('com.naosemexa.game'); // agrupa na barra de tarefas (= appId)
app.whenReady().then(async () => {
  if (!gotLock) return;
  Menu.setApplicationMenu(null);
  const port = await startServer();
  const w = createWindow(port);
  if (SELFTEST) selfTest(w);
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { stopLan(); if (srv) srv.close().catch(() => { }); });
