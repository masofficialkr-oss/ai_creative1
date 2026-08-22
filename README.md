# 갈림길 탐험 — Interactive Portfolio

실패/성공 경험담을 1인칭으로 해금하는 로우폴리 3D 웹 포트폴리오 (Vite + R3F).

## 실행 방법 (중요)

이 프로젝트는 **Vite 앱**입니다. `index.html`을 더블클릭(`file://`)하면 모듈/WASM이 로드되지 않아 **빈 화면**이 됩니다.

```bash
npm install
npm run dev
```

브라우저에서 터미널에 표시된 주소(예: `http://localhost:5173`)로 접속하세요.

프로덕션 미리보기:

```bash
npm run build
npm run preview
```

## 조작

- 화면의 **탐험 시작** 클릭 → 포인터 락
- **WASD** 이동 / **마우스** 시점 / **Esc** 락 해제

## 에셋 추가 위치

| 종류 | 경로 | 등록 |
|------|------|------|
| 배경 GLB | `public/models/environments/` | `src/config/assets.js` → `models.environment` |
| 캐릭터 GLB | `public/models/characters/` | `models.player` |
| 소품 GLB | `public/models/props/` | `models.props.*` |
| BGM/SFX/Voice | `public/audio/...` | `audio.bgm` / `sfx` / `voice` |

오디오는 `src/systems/audio/audioManager.js` (Howler)로 재생합니다.
