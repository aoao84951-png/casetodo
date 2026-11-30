// GitHub Releases에서 새 버전을 확인하고, 받아서 앱을 바꿔 끼운 뒤 다시 켠다.
const { app, net, shell } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, spawn } = require('child_process');

const REPO = require('./package.json').updateRepo; // "owner/name"
const RELEASES = `https://github.com/${REPO}/releases/latest`;
let latest = null;

const parse = (v) => String(v).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
function newer(a, b) {
  const x = parse(a), y = parse(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
const run = (cmd, args) => new Promise((res, rej) => execFile(cmd, args, (err) => (err ? rej(err) : res())));

/** 새 버전이 있으면 { version }, 없으면 {} 를 돌려준다. 네트워크 오류는 throw. */
async function check() {
  const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Todo-updater' }
  });
  if (r.status === 404) return {}; // 아직 릴리스가 없음
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  const version = String(j.tag_name || '').replace(/^v/, '');
  if (!version || !newer(version, app.getVersion())) { latest = null; return {}; }
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
  const asset = (j.assets || []).find((a) => a.name.endsWith(`-${arch}.zip`));
  latest = { version, url: asset ? asset.browser_download_url : null };
  return { version };
}

/** 내려받아 설치하고 앱을 다시 켠다. 성공하면 앱이 곧 종료된다. */
async function install() {
  if (!latest) return { ok: false, msg: '새 버전 정보가 없어요. 다시 확인해 주세요.' };
  const appPath = path.resolve(process.execPath, '../../..');
  const manual = (msg) => { shell.openExternal(RELEASES); return { ok: false, msg }; };
  if (!app.isPackaged || !appPath.endsWith('.app')) return { ok: false, msg: '개발 모드에서는 업데이트할 수 없어요.' };
  if (!latest.url) return manual('이 맥용 파일이 없어서 다운로드 페이지를 열었어요.');
  try { fs.accessSync(path.dirname(appPath), fs.constants.W_OK); } catch (e) {
    return manual('앱 폴더에 쓸 수 없어서 다운로드 페이지를 열었어요.');
  }
  try {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'casetodo-update-'));
    const zip = path.join(dir, 'update.zip'), out = path.join(dir, 'x');
    const r = await net.fetch(latest.url);
    if (!r.ok) throw new Error('download ' + r.status);
    fs.writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
    await run('/usr/bin/ditto', ['-x', '-k', zip, out]);
    const name = fs.readdirSync(out).find((n) => n.endsWith('.app'));
    if (!name) throw new Error('no app in zip');
    const newApp = path.join(out, name);
    await run('/usr/bin/codesign', ['--verify', '--deep', '--strict', newApp]);

    // 앱이 완전히 꺼진 뒤 바꿔 끼우고 다시 연다. 실패하면 이전 앱을 되돌려 놓는다.
    const script = path.join(dir, 'swap.sh');
    fs.writeFileSync(script, [
      '#!/bin/sh',
      'PID="$1"; OLD="$2"; NEW="$3"; BAK="$4"',
      '# 새 앱은 새 이름으로(예: Todo.app) 같은 폴더에 놓는다',
      'TARGET="$(dirname "$OLD")/$(basename "$NEW")"',
      'while kill -0 "$PID" 2>/dev/null; do sleep 0.2; done',
      'mv "$OLD" "$BAK" || { open "$OLD"; exit 1; }',
      'if [ "$TARGET" != "$OLD" ] && [ -e "$TARGET" ]; then mv "$TARGET" "$BAK.other"; fi',
      'if /usr/bin/ditto "$NEW" "$TARGET"; then',
      '  xattr -dr com.apple.quarantine "$TARGET" 2>/dev/null',
      'else',
      '  rm -rf "$TARGET"; mv "$BAK" "$OLD"; TARGET="$OLD"',
      'fi',
      'open "$TARGET"',
      ''
    ].join('\n'));
    spawn('/bin/sh', [script, String(process.pid), appPath, newApp, path.join(dir, 'old.app')], { detached: true, stdio: 'ignore' }).unref();
    setTimeout(() => app.quit(), 150);
    return { ok: true };
  } catch (e) {
    return manual('자동 업데이트에 실패해서 다운로드 페이지를 열었어요.');
  }
}

module.exports = { check, install, available: () => latest };
