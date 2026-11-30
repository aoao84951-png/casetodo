// 할 일 — 메뉴바 앱 (Electron 메인 프로세스)
const { app, BrowserWindow, Tray, Menu, ipcMain, globalShortcut, screen, nativeImage, nativeTheme, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const updater = require('./updater');

const W = 400, H = 580;
const SHORTCUT = 'Alt+Shift+Space';

let win = null, tray = null;
let lastHide = 0;   // 트레이 클릭 직전 blur로 숨겨진 경우 다시 열리지 않게
let busy = false;   // 파일 대화상자가 떠 있는 동안 blur로 숨기지 않기

// 데이터 폴더는 앱 이름이 바뀌어도 그대로 (~/Library/Application Support/CaseTodo)
// 개발용: 다른 데이터 폴더로 띄우기 (CASETODO_DATA=/tmp/x npm start)
app.setPath('userData', process.env.CASETODO_DATA || path.join(app.getPath('appData'), 'CaseTodo'));
if (!app.requestSingleInstanceLock()) app.quit();

/* ---------- 데이터 파일 ---------- */
const dataDir = () => app.getPath('userData');
const dataFile = () => path.join(dataDir(), 'data.json');

function readData() {
  for (const f of [dataFile(), dataFile() + '.bak']) {
    try { const s = fs.readFileSync(f, 'utf8'); JSON.parse(s); return s; } catch (e) {}
  }
  return null;
}

function writeData(json) {
  JSON.parse(json); // 깨진 데이터는 쓰지 않음
  fs.mkdirSync(dataDir(), { recursive: true });
  const f = dataFile(), tmp = f + '.tmp';
  fs.writeFileSync(tmp, json, 'utf8');
  if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak');
  fs.renameSync(tmp, f);
}

/* ---------- 창 ---------- */
function createWindow() {
  win = new BrowserWindow({
    width: W, height: H, show: false, frame: false, transparent: true, hasShadow: true,
    resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, spellcheck: false }
  });
  win.setAlwaysOnTop(true, 'pop-up-menu');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.on('blur', () => {
    if (busy || win.webContents.isDevToolsOpened()) return;
    hide();
  });
  // 외부 링크는 기본 브라우저로
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

function hide() {
  if (win && win.isVisible()) { win.hide(); lastHide = Date.now(); }
}

function show(quick) {
  const tb = tray.getBounds();
  const cx = tb.width ? tb.x + tb.width / 2 : screen.getCursorScreenPoint().x;
  const disp = screen.getDisplayNearestPoint({ x: Math.round(cx), y: tb.y || 0 });
  const wa = disp.workArea;
  const x = Math.round(Math.min(Math.max(cx - W / 2, wa.x + 4), wa.x + wa.width - W - 4));
  win.setBounds({ x, y: wa.y + 1, width: W, height: H });
  win.webContents.send('arrow', Math.round(cx - x));
  app.focus({ steal: true });
  win.show();
  win.focus();
  // 투명 창의 그림자는 그려진 모양을 따라 macOS가 계산한다. 화면이 그려진 뒤 다시 계산.
  if (win.invalidateShadow) setTimeout(() => { try { win.invalidateShadow(); } catch (e) {} }, 60);
  win.webContents.send('shown', !!quick);
}

function toggle(fromTray) {
  if (win.isVisible() && win.isFocused()) return hide();
  if (fromTray && Date.now() - lastHide < 300) return; // 방금 닫힌 클릭
  show(!fromTray); // 단축키로 열면 바로 입력
}

/* ---------- 메뉴바 아이콘 ---------- */
// 색이 들어간 아이콘이라 macOS가 자동으로 색을 바꿔 주지 않는다. 다크 모드에 맞춰 직접 고른다.
function trayIcon() {
  const name = nativeTheme.shouldUseDarkColors ? 'trayDark.png' : 'trayLight.png';
  return nativeImage.createFromPath(path.join(__dirname, 'assets', name));
}

function trayMenu() {
  return Menu.buildFromTemplate([
    { label: '열기', click: () => show() },
    ...(updater.available() ? [{ label: `새 버전 ${updater.available().version}로 업데이트`, click: () => updater.install() }] : []),
    { type: 'separator' },
    { label: '로그인 시 자동 실행', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked }) },
    { label: '데이터 폴더 열기', click: () => shell.openPath(dataDir()) },
    { type: 'separator' },
    { label: `버전 ${app.getVersion()}`, enabled: false },
    { label: '종료', accelerator: 'Command+Q', click: () => app.quit() }
  ]);
}

function createTray() {
  tray = new Tray(trayIcon());
  tray.setToolTip('할 일');
  tray.on('click', () => toggle(true));
  nativeTheme.on('updated', () => { if (tray) tray.setImage(trayIcon()); });
  tray.on('right-click', () => { hide(); tray.popUpContextMenu(trayMenu()); });
}

/* ---------- 앱 메뉴 (⌘C/⌘V/⌘Z 등이 동작하도록) ---------- */
function appMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: app.name, submenu: [{ role: 'about', label: '할 일에 관하여' }, { type: 'separator' }, { role: 'quit', label: '종료' }] },
    { label: '편집', submenu: [
      { role: 'undo', label: '실행 취소' }, { role: 'redo', label: '다시 실행' }, { type: 'separator' },
      { role: 'cut', label: '잘라내기' }, { role: 'copy', label: '복사' }, { role: 'paste', label: '붙여넣기' },
      { role: 'selectAll', label: '전체 선택' }
    ] },
    { label: '보기', submenu: [{ role: 'reload', label: '새로고침' }, { role: 'toggleDevTools', label: '개발자 도구' }] }
  ]));
}

/* ---------- 렌더러와 통신 ---------- */
ipcMain.on('store:load', (e) => { e.returnValue = readData(); });
ipcMain.on('store:save', (e, json) => {
  try { writeData(json); e.returnValue = true; } catch (err) { e.returnValue = false; }
});
ipcMain.on('tray:update', (_e, { hot, open }) => {
  if (!tray) return;
  tray.setTitle(hot ? String(hot) : '', { fontType: 'monospacedDigit' });
  tray.setToolTip(`남은 할 일 ${open}개, 오늘까지 ${hot}개`);
});
ipcMain.on('win:hide', () => hide());
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('update:check', async () => { const r = await updater.check(); return r; });
ipcMain.handle('update:install', () => updater.install());
ipcMain.on('app:quit', () => app.quit());
ipcMain.handle('login:get', () => app.getLoginItemSettings().openAtLogin);
ipcMain.handle('login:set', (_e, on) => { app.setLoginItemSettings({ openAtLogin: !!on }); return app.getLoginItemSettings().openAtLogin; });

ipcMain.handle('backup:export', async (_e, json) => {
  busy = true;
  try {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      defaultPath: path.join(app.getPath('documents'), `할일-백업-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`),
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (canceled || !filePath) return false;
    fs.writeFileSync(filePath, json, 'utf8');
    return true;
  } finally { busy = false; win.focus(); }
});
ipcMain.handle('backup:import', async () => {
  busy = true;
  try {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (canceled || !filePaths[0]) return null;
    return fs.readFileSync(filePaths[0], 'utf8');
  } finally { busy = false; win.focus(); }
});

/* ---------- 시작 ---------- */
app.on('second-instance', () => show());
app.whenReady().then(() => {
  if (app.dock) app.dock.hide();
  // 앱 이름(위치)이 바뀌었을 수 있으니 자동 실행 등록을 지금 위치로 갱신
  try { if (app.isPackaged && app.getLoginItemSettings().openAtLogin) app.setLoginItemSettings({ openAtLogin: true }); } catch (e) {}
  app.setAboutPanelOptions({ applicationName: '할 일', applicationVersion: app.getVersion() });
  appMenu();
  createWindow();
  createTray();
  globalShortcut.register(SHORTCUT, () => toggle(false));
  // 새 버전 확인: 시작 10초 뒤, 그다음 6시간마다
  const autoCheck = () => updater.check().then((r) => { if (r.version) win.webContents.send('update', r); }).catch(() => {});
  if (app.isPackaged) { setTimeout(autoCheck, 10000); setInterval(autoCheck, 6 * 3600 * 1000); }
  // 처음 실행하면 한 번 열어서 어디 있는지 보여주기
  if (!fs.existsSync(dataFile())) win.webContents.once('did-finish-load', () => setTimeout(show, 300));
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', (e) => e.preventDefault());
