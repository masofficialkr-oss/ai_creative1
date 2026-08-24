import { useEffect } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { Canvas } from '@react-three/fiber'
import Experience from './components/3d/Experience'
import Crosshair from './components/ui/Crosshair'
import BootOverlay from './components/ui/BootOverlay'
import UIOverlay from './components/ui/UIOverlay'
import EventBanner from './components/ui/EventBanner'
import MinigameModal from './components/ui/MinigameModal'
import PerfOverlay from './components/ui/PerfOverlay'
import LetterMail from './components/ui/LetterMail'
import CollectionTray from './components/ui/CollectionTray'
import GuideHud from './components/ui/GuideHud'
import PointerResume from './components/ui/PointerResume'
import OverlayPointerSync from './components/ui/OverlayPointerSync'
import EndingOverlay from './components/ui/EndingOverlay'
import MissionBrief from './components/ui/MissionBrief'
import ErrorBoundary from './components/ui/ErrorBoundary'
import { useGameStore } from './store/store'
import { isGameplayBlocked } from './systems/pointerSession'
import { detectQualityTier, getPreset } from './config/quality'
import './App.css'

export default function App() {
  const qualityTier = useGameStore((s) => s.qualityTier)
  const applyQuality = useGameStore((s) => s.applyQuality)
  const uiBlocked = useGameStore((s) => s.isStarted && isGameplayBlocked(s))
  const preset = getPreset(qualityTier)

  useEffect(() => {
    let cancelled = false
    detectQualityTier().then((result) => {
      if (cancelled) return
      applyQuality(result)
      if (import.meta.env.DEV) {
        console.info(
          '[quality] tier=%s gpu=%s reason=%s',
          result.tier,
          result.gpu,
          result.reason,
        )
      }
    })
    return () => {
      cancelled = true
    }
  }, [applyQuality])

  useEffect(() => {
    const bump = () => window.dispatchEvent(new Event('resize'))
    document.addEventListener('fullscreenchange', bump)
    window.visualViewport?.addEventListener('resize', bump)
    return () => {
      document.removeEventListener('fullscreenchange', bump)
      window.visualViewport?.removeEventListener('resize', bump)
    }
  }, [])

  return (
    <div className={`app${uiBlocked ? ' ui-blocked' : ''}`}>
      <ErrorBoundary>
        <Canvas
          shadows={preset.shadows}
          dpr={preset.dpr}
          camera={{ fov: 58, position: [0, 125, 8], near: 0.1, far: 420 }}
          gl={{ antialias: true, powerPreference: 'high-performance', toneMappingExposure: 1.05 }}
          onCreated={({ gl }) => {
            gl.setClearColor('#4fa3e0', 1)
          }}
        >
          <Experience />
        </Canvas>
      </ErrorBoundary>

      <Crosshair />
      <UIOverlay />
      <CollectionTray />
      <GuideHud />
      <LetterMail />
      <EventBanner />
      <MinigameModal />
      <EndingOverlay />
      <MissionBrief />
      <OverlayPointerSync />
      <PointerResume />
      <PerfOverlay />
      <BootOverlay />
      <Analytics />
    </div>
  )
}
