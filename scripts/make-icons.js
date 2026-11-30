// 앱 아이콘과 메뉴바 아이콘 PNG를 만든다:  npm run icons
// 모양: 동글 체크 (동그라미 + 체크)
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

// 메뉴바용: 주황 동그라미 + 흰 체크 (색이 그림 안에서 끝나서 밝은/어두운 메뉴바 모두 잘 보임)
const TRAY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="9.2" fill="#f0961c"/>
  <path d="M8.2 12.3l2.6 2.6 5-5.2" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
// 기한이 오늘이거나 지난 할 일이 있을 때: 오른쪽 위에 빨간 점 (주변은 살짝 비워서 떨어져 보이게)
const TRAY_DOT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <defs><mask id="m"><rect width="24" height="24" fill="#fff"/><circle cx="19.4" cy="4.6" r="5" fill="#000"/></mask></defs>
  <g mask="url(#m)">
    <circle cx="12" cy="12" r="9.2" fill="#f0961c"/>
    <path d="M8.2 12.3l2.6 2.6 5-5.2" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <circle cx="19.4" cy="4.6" r="3.5" fill="#ff3b30"/>
</svg>`;

// 앱 아이콘: 흰 둥근 네모 위에 주황 동그라미와 흰 체크
const APP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs><filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="24" flood-color="#000" flood-opacity=".22"/></filter></defs>
  <rect x="100" y="90" width="824" height="824" rx="185" fill="#fff" filter="url(#sh)"/>
  <circle cx="512" cy="502" r="250" fill="#f0961c"/>
  <path d="M402 509l78 78 150-156" fill="none" stroke="#fff" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const render = (svg, size) => `new Promise((ok) => {
  const img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = ${size};
    c.getContext('2d').drawImage(img, 0, 0, ${size}, ${size}); ok(c.toDataURL('image/png')); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(${JSON.stringify(svg)});
})`;

app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false });
  await w.loadURL('data:text/html,<html></html>');
  const root = path.join(__dirname, '..');
  const out = [
    ['build/icon.png', APP, 1024],
    ['assets/tray.png', TRAY, 18],
    ['assets/tray@2x.png', TRAY, 36],
    ['assets/trayDot.png', TRAY_DOT, 18],
    ['assets/trayDot@2x.png', TRAY_DOT, 36]
  ];
  for (const [file, svg, size] of out) {
    const url = await w.webContents.executeJavaScript(render(svg, size));
    fs.writeFileSync(path.join(root, file), Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', file);
  }
  app.quit();
});
