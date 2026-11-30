# 사건 할 일

의뢰인별로 묶어 보는 맥 메뉴바 할 일 앱입니다. 메뉴바 아이콘을 누르면 아이콘 바로 아래에 작은 창이 열리고, 다른 곳을 클릭하면 닫힙니다. 독(Dock)에는 나타나지 않습니다.

- 의뢰인별 묶음, 기한(오늘/내일/모레/날짜), 메모, 부분 취소선(⌘⇧X)
- 오늘까지 해야 할 일 개수가 메뉴바 아이콘 옆에 숫자로 표시
- **⌥⇧Space** 로 어디서든 열고 닫기
- 데이터는 내 맥에만 저장 (`~/Library/Application Support/CaseTodo/data.json`), 백업 파일 내보내기/불러오기 지원

## 설치

1. [Releases](../../releases/latest) 에서 M1/M2/M3/M4 맥은 `CaseTodo-x.y.z-arm64.dmg`, 인텔 맥은 `CaseTodo-x.y.z-x64.dmg` 를 내려받습니다.
2. dmg를 열고 **CaseTodo** 를 Applications 폴더로 끌어다 놓습니다.
3. Applications 폴더에서 **CaseTodo** 를 실행합니다. 메뉴바에 아이콘이 생깁니다.

### 처음 실행할 때

이 앱은 Apple 개발자 인증서로 서명하지 않았기 때문에, 처음 열 때 macOS가 막을 수 있습니다.

- **"Apple이 확인할 수 없습니다"** 가 나오면: *시스템 설정 → 개인정보 보호 및 보안* 을 열고 아래쪽의 **그래도 열기** 를 누릅니다.
- **"손상되었기 때문에 열 수 없습니다"** 가 나오면: 터미널에서 아래 명령을 한 번 실행한 뒤 다시 엽니다.

```bash
xattr -dr com.apple.quarantine /Applications/CaseTodo.app
```

### 로그인할 때 자동으로 켜기

창의 `⋯` 메뉴 → **로그인 시 자동 실행**, 또는 메뉴바 아이콘을 오른쪽 클릭해서 켭니다.

## 사용법

| 동작 | 방법 |
|---|---|
| 열기/닫기 | 메뉴바 아이콘 클릭, ⌥⇧Space, Esc |
| 새 할 일 | 의뢰인과 할 일을 적고 Enter (`[의뢰인] 할 일` 형식도 가능) |
| 편집 | 할 일을 클릭 |
| 검색 | `/` |
| 앱 메뉴(자동 실행, 데이터 폴더, 종료) | 메뉴바 아이콘 오른쪽 클릭 |

## 개발

```bash
npm install
```

```bash
npm start
```

맥 앱(dmg) 만들기:

```bash
npm run dist
```

### 새 버전 배포

`package.json` 의 `version` 을 올리고 같은 번호로 태그를 올리면, GitHub Actions가 dmg를 빌드해서 Releases에 올립니다.

```bash
git tag v1.0.1 && git push origin v1.0.1
```
