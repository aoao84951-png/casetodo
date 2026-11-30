// 앱 아이콘과 메뉴바 아이콘 PNG를 만든다:  npm run icons
// 모양: 두 줄 리스트 (주황 동그라미 + 줄)
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

// 메뉴바용: 두 줄 리스트, 주황 동그라미. 줄 색만 밝은/어두운 메뉴바용으로 두 벌.
const O = '#f0961c';
const tray = (line) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle cx="6.5" cy="8" r="3.1" fill="${O}"/>
  <path d="M5.2 8l1 1 1.7-1.8" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="6.5" cy="16" r="2.4" fill="none" stroke="${O}" stroke-width="1.7"/>
  <path d="M12 8h7.5M12 16h7.5" stroke="${line}" stroke-width="2" stroke-linecap="round"/>
</svg>`;

// 앱 아이콘: 흰 둥근 네모 위에 같은 두 줄 리스트
const APP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs><filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="24" flood-color="#000" flood-opacity=".22"/></filter></defs>
  <rect x="100" y="90" width="824" height="824" rx="185" fill="#fff" filter="url(#sh)"/>
  <circle cx="352" cy="392" r="88" fill="${O}"/>
  <path d="M313 393l29 29 50-52" fill="none" stroke="#fff" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="352" cy="616" r="70" fill="none" stroke="${O}" stroke-width="44"/>
  <path d="M520 392h220M520 616h220" stroke="#c7c7cc" stroke-width="56" stroke-linecap="round"/>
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
    ['assets/trayLight.png', tray('#1d1d1f'), 18],
    ['assets/trayLight@2x.png', tray('#1d1d1f'), 36],
    ['assets/trayDark.png', tray('#f5f5f7'), 18],
    ['assets/trayDark@2x.png', tray('#f5f5f7'), 36]
  ];
  for (const [file, svg, size] of out) {
    const url = await w.webContents.executeJavaScript(render(svg, size));
    fs.writeFileSync(path.join(root, file), Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', file);
  }
  app.quit();
});
