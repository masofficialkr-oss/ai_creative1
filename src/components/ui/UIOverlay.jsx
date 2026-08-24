import { useEffect, useState } from 'react'
import { useGameStore } from '../../store/store'
import TimeManager from '../../managers/TimeManager'
import QuestManager from '../../managers/QuestManager'
import { COLLECTIBLE_TOTAL } from '../../data/collectibles'
import { requestCanvasPointerLock } from '../../systems/pointerSession'
import styles from './UIOverlay.module.css'

function relockPointer() {
  requestCanvasPointerLock(document.querySelector('canvas'))
}

export default function UIOverlay() {
  const isInteractable = useGameStore((s) => s.isInteractable)
  const interactHint = useGameStore((s) => s.interactHint)
  const showMinigameTipBanner = useGameStore((s) => s.showMinigameTipBanner)
  const dismissMinigameTip = useGameStore((s) => s.dismissMinigameTip)
  const modalContent = useGameStore((s) => s.modalContent)
  const closeModal = useGameStore((s) => s.closeModal)
  const isStarted = useGameStore((s) => s.isStarted)
  const activeEvent = useGameStore((s) => s.activeEvent)
  const activeLetter = useGameStore((s) => s.activeLetter)
  const activeMinigame = useGameStore((s) => s.activeMinigame)
  const collectedIds = useGameStore((s) => s.collectedIds)
  const pathPhase = useGameStore((s) => s.pathPhase)
  const showKeyHelp = useGameStore((s) => s.showKeyHelp)
  const toggleKeyHelp = useGameStore((s) => s.toggleKeyHelp)
  const showGuide = useGameStore((s) => s.showGuide)
  const toggleGuide = useGameStore((s) => s.toggleGuide)
  const cycleWeather = useGameStore((s) => s.cycleWeather)
  const togglePerf = useGameStore((s) => s.togglePerf)
  const weather = useGameStore((s) => s.weather)
  const showEnding = useGameStore((s) => s.showEnding)
  const showMissionBrief = useGameStore((s) => s.showMissionBrief)

  const [clock, setClock] = useState(() => ({
    date: TimeManager.getInstance().formatDate(),
    time: TimeManager.getInstance().formatTime(),
  }))
  const [quests, setQuests] = useState(() => QuestManager.getInstance().quests)

  useEffect(() => {
    const unsubTime = TimeManager.getInstance().subscribe(() => {
      setClock({
        date: TimeManager.getInstance().formatDate(),
        time: TimeManager.getInstance().formatTime(),
      })
    })
    const unsubQuest = QuestManager.getInstance().subscribe((list) => setQuests([...list]))
    return () => {
      unsubTime()
      unsubQuest()
    }
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'KeyH') toggleKeyHelp()
      if (e.code === 'KeyG') toggleGuide()
      if (e.code === 'KeyT') cycleWeather()
      if (e.code === 'KeyP') togglePerf()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleKeyHelp, toggleGuide, cycleWeather, togglePerf])

  const weatherLabel =
    weather === 'rain' ? '비' : weather === 'cloudy' ? '흐림' : '맑음'
  const stampsDone = collectedIds.length >= COLLECTIBLE_TOTAL
  const guideKeyLabel = stampsDone
    ? `G — 힌트/게임기 안내 ${showGuide ? '(ON)' : '(OFF)'}`
    : `G — 최근접 우표 안내 ${showGuide ? '(ON)' : '(OFF)'}`
  const hudHidden =
    !isStarted ||
    modalContent ||
    activeEvent ||
    activeLetter ||
    activeMinigame ||
    showEnding ||
    showMissionBrief

  const promptLabel =
    interactHint === 'minigame'
      ? '[E] 게임해보기'
      : interactHint === 'hint'
        ? '[E] 힌트 확인'
        : '[E] 우편 열기'

  return (
    <div className={styles.root}>
      {!hudHidden && (
        <>
          <div className={styles.topBar}>
            <div className={styles.dateCard} data-testid="hud-clock">
              <strong data-testid="hud-date">{clock.date}</strong>
              <span data-testid="hud-time">{clock.time}</span>
              <span className={styles.weather}>날씨: {weatherLabel}</span>
            </div>
            <div className={styles.hud}>
              <span>
                {collectedIds.length}/{COLLECTIBLE_TOTAL}
              </span>
              <span>경로: {pathPhase === 'curved' ? '곡선' : '직선'}</span>
            </div>
          </div>

          <div className={styles.questPanel}>
            <p className={styles.questTitle}>QUEST</p>
            {quests.map((q) => (
              <div key={q.id} className={q.done ? styles.questDone : styles.questItem}>
                <span>{q.done ? '✓' : '•'}</span>
                <div>
                  <strong>{q.title}</strong>
                  <p>
                    {q.description}
                    {q.target ? ` (${q.progress ?? 0}/${q.target})` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {showKeyHelp && (
            <div className={styles.keysPanel}>
              <p className={styles.questTitle}>KEYS</p>
              <ul>
                <li>W/A/S/D — 이동</li>
                <li>Shift — 달리기</li>
                <li>마우스 — 시점</li>
                <li>E — 실적 우편 / 상호작용</li>
                <li>{guideKeyLabel}</li>
                <li>H — 키 안내 토글</li>
                <li>T — 날씨 변경</li>
                <li>P — 성능 계측 토글</li>
              </ul>
            </div>
          )}
        </>
      )}

      {isStarted &&
        showMinigameTipBanner &&
        !modalContent &&
        !activeEvent &&
        !activeLetter &&
        !activeMinigame && (
          <div className={styles.gameTip} role="dialog" aria-label="미니게임 안내">
            <p className={styles.gameTipEyebrow}>아케이드 스테이션</p>
            <strong>길가 게임기에서 미니게임을 플레이하세요</strong>
            <p>화면이 빛나는 캐비닛에 다가가 [E] 게임해보기</p>
            <button
              type="button"
              className={styles.gameTipBtn}
              onClick={() => {
                dismissMinigameTip()
                relockPointer()
              }}
            >
              확인
            </button>
          </div>
        )}

      {isStarted &&
        isInteractable &&
        !modalContent &&
        !activeEvent &&
        !activeLetter &&
        !activeMinigame && (
          <div
            className={interactHint === 'minigame' ? styles.promptGame : styles.prompt}
            role="status"
          >
            {promptLabel}
          </div>
        )}

      {modalContent && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="portfolio-modal-title"
        >
          <div className={styles.modalPanel}>
            <h2 id="portfolio-modal-title" className={styles.modalTitle}>
              {modalContent.title}
            </h2>
            <p className={styles.modalText}>{modalContent.text}</p>
            <button
              type="button"
              className={styles.closeButton}
              onClick={() => {
                closeModal()
                relockPointer()
              }}
            >
              닫기
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
