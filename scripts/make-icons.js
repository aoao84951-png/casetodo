// 앱 아이콘과 메뉴바 아이콘 PNG를 만든다:  npm run icons
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const draw = `(${function (size, tray) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), s = size / 256;
  if (!tray) {
    x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 14 * s; x.shadowOffsetY = 5 * s;
    x.beginPath(); x.roundRect(26 * s, 22 * s, 204 * s, 204 * s, 46 * s); x.fill(); x.shadowColor = 'transparent';
  }
  x.lineCap = 'round';
  const rows = tray ? [[58, 1], [128, 0], [198, 0]] : [[78, 1], [126, 0], [174, 0]];
  const cx = tray ? 50 : 82, r = tray ? 21 : 16, lw = tray ? 20 : 11, x1 = tray ? 108 : 120, x2 = tray ? 236 : 184;
  rows.forEach(([y, d]) => {
    x.strokeStyle = x.fillStyle = tray ? '#000' : '#f0961c'; x.lineWidth = lw * s;
    x.beginPath(); x.arc(cx * s, y * s, r * s, 0, 7); d ? x.fill() : x.stroke();
    x.strokeStyle = tray ? '#000' : '#c7c7cc'; x.beginPath(); x.moveTo(x1 * s, y * s); x.lineTo(x2 * s, y * s); x.stroke();
  });
  return c.toDataURL('image/png');
}})`;

app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false });
  await w.loadURL('data:text/html,<html></html>');
  const root = path.join(__dirname, '..');
  const out = [
    ['build/icon.png', 1024, false],
    ['assets/trayTemplate.png', 18, true],
    ['assets/trayTemplate@2x.png', 36, true]
  ];
  for (const [file, size, tray] of out) {
    const url = await w.webContents.executeJavaScript(`${draw}(${size}, ${tray})`);
    fs.writeFileSync(path.join(root, file), Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', file);
  }
  app.quit();
});
