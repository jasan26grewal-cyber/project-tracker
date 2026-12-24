const { app, BrowserWindow, Menu, Tray, nativeImage, screen, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const PAGE = 'https://jasan26grewal-cyber.github.io/project-tracker/widget/index.html';   // screen is loaded from the website
// A newly started copy replaces an older running one (so updates just work).
const gotLock = app.requestSingleInstanceLock();

const W = 300, H = 440;
let win, tray, cfg = { pinned: true };
const cfgFile = () => path.join(app.getPath('userData'), 'widget.json');
const load = () => { try { cfg = Object.assign(cfg, JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); } catch (_) {} };
const save = () => { try { fs.writeFileSync(cfgFile(), JSON.stringify(cfg)); } catch (_) {} };

function startPos() {
  const wa = screen.getPrimaryDisplay().workArea;
  let { x, y } = cfg;
  const ok = typeof x === 'number' && screen.getAllDisplays().some(d => x >= d.bounds.x - 50 && x < d.bounds.x + d.bounds.width - 50 && y >= d.bounds.y && y < d.bounds.y + d.bounds.height - 50);
  return ok ? { x, y } : { x: wa.x + wa.width - W - 16, y: wa.y + wa.height - H - 16 };
}
function applyPin() {
  if (!win) return;
  win.setAlwaysOnTop(!!cfg.pinned, 'screen-saver');
  win.webContents.send('pinned', !!cfg.pinned);
  buildMenu();
}
function buildMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show widget', click: () => { win.show(); win.focus(); } },
    { label: 'Keep on top of other windows', type: 'checkbox', checked: !!cfg.pinned, click: () => { cfg.pinned = !cfg.pinned; save(); applyPin(); } },
    { label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: m => app.setLoginItemSettings({ openAtLogin: m.checked }) },
    { type: 'separator' },
    { label: 'Quit', click: () => { app.isQuitting = true; app.quit(); } }
  ]));
}
function create() {
  Menu.setApplicationMenu(null);
  load();
  const p = startPos();
  win = new BrowserWindow({
    width: W, height: H, x: p.x, y: p.y, minWidth: 240, minHeight: 200,
    frame: false, skipTaskbar: true, resizable: true, maximizable: false, fullscreenable: false,
    backgroundColor: '#16171a', title: 'Team Widget', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  // The screen itself is loaded from the website, so design/wording updates reach every computer without re-downloading the exe.
  win.loadURL(PAGE + '?t=' + Date.now());
  win.webContents.on('did-fail-load', (_e, code, _d, url, isMain) => { if (isMain && /^https:/.test(url)) win.loadFile(path.join(__dirname, 'index.html')); });
  win.webContents.on('did-finish-load', applyPin);
  win.on('moved', () => { const [x, y] = win.getPosition(); cfg.x = x; cfg.y = y; save(); });
  win.on('close', e => { if (!app.isQuitting) { e.preventDefault(); win.hide(); } });
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 }));
  tray.setToolTip('Team Widget');
  tray.on('click', () => { win.isVisible() ? win.focus() : win.show(); });
  buildMenu();
}
ipcMain.on('hide', () => win && win.hide());
ipcMain.on('toggle-pin', () => { cfg.pinned = !cfg.pinned; save(); applyPin(); });
app.on('second-instance', () => { app.isQuitting = true; app.quit(); });
async function boot() {
  let ok = gotLock;
  for (let i = 0; !ok && i < 12; i++) {           // wait for the older copy to quit
    await new Promise(r => setTimeout(r, 500));
    ok = app.requestSingleInstanceLock();
  }
  if (!ok) return app.quit();
  create();
}
app.whenReady().then(boot);
