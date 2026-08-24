# FGT 구현 가이드라인 · 예상 버그 · QA

브랜치: `feature/fgt-guide-ux`  
서버(`ai_creative1`) 푸시는 **사용자 승인 후**만.  
복구: 태그 `backup/pre-fgt-upgrade`

---

## 범위 (이번 목표)

| 단계 | 내용 | 서버 전 |
| --- | --- | --- |
| A | G 안내 방향(상단 HUD + 발밑 바늘) 수정 + 좌표 통일 | 필수 |
| B | 달리기 소폭↑ + 목표 팝업(일러스트 2장) | 필수 |
| C | gate / qa / 가이드 수치 검증 | 필수 |
| — | 점프 | **이번 업로드 제외** (이후 별도) |

---

## A. 가이드 — 수정 원칙

1. **방향 소스 단일화**  
   플레이어→목표를 행성 법선에 투영한 **접선 벡터** 하나만 쓴다.  
   상단 HUD 각도와 발밑 바늘이 이 벡터를 공유한다.
2. **HUD는 NDC atan2 금지**  
   `atan2(screenX, clamp(screenY))`는 구면에서 뒤/아래 목표가 깨진다.  
   카메라 forward/right를 접선 평면에 투영한 뒤 `atan2(localX, localFwd)` 사용.
3. **우표 좌표 = 상호작용 좌표**  
   `InteractableObject`는 `altitude: 0.15`.  
   가이드 mail 고도도 **0.15**로 맞춘다 (기존 2.2는 공중을 가리키는 인상).
4. **제목 표시**  
   HUD에 최근접 우표/힌트 제목을 넣어 「엉뚱한 곳」오해를 줄인다.

### 예상 버그 (사전 방지)

| 버그 | 방지 |
| --- | --- |
| CSS `rotate` 부호 반대 | QA에서 forward/right fixture로 부호 고정 |
| 카메라가 천정/지면을 볼 때 forward 접선 길이 0 | fallback → playerPose.forward |
| 목표=플레이어 동일 접선 | 바늘은 forward 유지, HUD angle 0 |
| useFrame 안 setState | guideTarget 순수 객체만 갱신 (기존 유지) |
| 가이드 ON이 엔딩/모달과 충돌 | 기존처럼 letter/event 중 GuideHud 숨김 |

---

## B. 목표 팝업 · 달리기

1. **시작 직후** `showMissionBrief` 모달 (포인터 락 전/해제).  
   닫은 뒤에만 캔버스 락.
2. **일러스트 2장** (`public/guide/`)  
   - `stamp-spot.svg` — 벽 근처 우표 모양/위치 예시  
   - `stamp-letter.svg` — 획득 시 우편 팝업 예시  
3. **`isGameplayBlocked` / ending flush**에 brief 포함.
4. **RUN_SPEED만** 상향 (WALK_SPEED 변경 금지). 카메라 스프린트 라그는 유지.

### 예상 버그

| 버그 | 방지 |
| --- | --- |
| 시작 클릭 후 락+모달 동시 | Boot에서 락 제거, brief 닫을 때 락 |
| brief가 ending 차단 누락 | hasBlockingOverlay + isGameplayBlocked |
| 재시작 시 brief 안 뜸 | setStarted(true) 시 showMissionBrief: true |
| 이미지 404 | public 경로 `/guide/...`, 빌드에 포함 확인 |

---

## C. QA 가이드라인

### 자동

```
npm run gate          # lint + verify + pointer/ending + build
npm run verify:guide  # 접선 방향·HUD 각도 fixture
npm run qa            # 헤드리스 캡처 (dev 서버 필요)
```

`verify:guide` 실패 조건 예:
- 목표가 카메라 정면 접선 → |hudAngle| > 0.15 rad
- 목표가 오른쪽 → hudAngle 부호/크기 기대 밖
- mail 고도 ≠ interactable 고도 상수

### 수동 (사용자 판단 지점)

1. 시작 → 목표 팝업 2장 보임 → 닫기 → 마우스 락
2. G ON, 최근접 우표 쪽으로 발밑 바늘·상단 ▲ 일치
3. 몸만 돌리거나 시점만 돌려도 「걸어갈 방향」과 HUD 일치
4. Shift 달리기가 이전보다 확실히 빠름 (걷기는 비슷)
5. 우표 E → 우편 UI가 팝업 예시와 같은 계열인지

### 서버 업로드 전 체크리스트

- [ ] feature 브랜치 gate 통과
- [ ] qa 결함 0
- [ ] 사용자 수동 1~5 확인
- [ ] **승인 후** `ai_creative1` main 반영 (force/merge 정책은 그때 결정)

---

## 필수 보고 지점 (여기서 멈춤)

1. A+B 구현 + 자동 QA 결과  
2. 변경 파일 목록 · 수동 체크 요청  
3. **푸시/배포는 승인 대기**
