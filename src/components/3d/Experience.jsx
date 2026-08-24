import { Suspense, useEffect } from 'react'
import { Physics } from '@react-three/rapier'
import { Environment } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import Lights from './Lights'
import WorldMap from './Map'
import Player from './Player'
import InteractableObject from './InteractableObject'
import EventSystem from './EventSystem'
import HiddenHints from './HiddenHints'
import MinigameStations from './MinigameStations'
import CoinTrail from './CoinTrail'
import PerfProbe from './PerfProbe'
import GuideBeacon from './GuideBeacon'
import AiCollabSign from './AiCollabSign'
import WeatherEffects from './WeatherEffects'
import FrogPond from './FrogPond'
import { useGameStore } from '../../store/store'
import WorldManager from '../../managers/WorldManager'
import WeatherManager from '../../managers/WeatherManager'
import TimeManager from '../../managers/TimeManager'
import QuestManager from '../../managers/QuestManager'
import { audioManager } from '../../systems/audio/audioManager'
import { ASSETS } from '../../config/assets'
import { COLLECTIBLES } from '../../data/collectibles'
import { roadFacingHeading } from '../../utils/pathSampler'
import { installQaHooks } from '../../systems/qaHooks'
import './ExternalModel'

installQaHooks()

function WorldReadySignal() {
  const setWorldReady = useGameStore((s) => s.setWorldReady)

  useEffect(() => {
    useGameStore.setState({ loadProgress: 0.35 })
    const mid = window.setTimeout(() => useGameStore.setState({ loadProgress: 0.7 }), 800)
    const ready = window.setTimeout(() => {
      useGameStore.setState({ loadProgress: 1 })
      setWorldReady(true)
    }, 1600)
    return () => {
      window.clearTimeout(mid)
      window.clearTimeout(ready)
    }
  }, [setWorldReady])

  return null
}

function SystemsTicker() {
  useFrame((_, delta) => {
    TimeManager.getInstance().tick(delta)
  })
  return null
}

function BgmSync() {
  const isStarted = useGameStore((s) => s.isStarted)
  const weather = useGameStore((s) => s.weather)
  const showEnding = useGameStore((s) => s.showEnding)

  useEffect(() => {
    audioManager.syncBgm({ isStarted, weather, showEnding })
  }, [isStarted, weather, showEnding])

  return null
}

function WeatherFog() {
  const weather = useGameStore((s) => s.weather)
  const fog =
    weather === 'rain'
      ? { color: '#6a7f90', near: 25, far: 90 }
      : weather === 'cloudy'
        ? { color: '#8aa4b5', near: 40, far: 130 }
        : { color: '#4fa3e0', near: 55, far: 160 }
  return (
    <>
      <color attach="background" args={[fog.color]} />
      <fog attach="fog" args={[fog.color, fog.near, fog.far]} />
    </>
  )
}

function World() {
  const landmarks = WorldManager.getInstance().landmarks
  const path = WorldManager.getInstance().path
  const collectibleIds = new Set(COLLECTIBLES.map((c) => c.id))

  return (
    <Physics gravity={[0, 0, 0]}>
      <SystemsTicker />
      <WorldMap />
      <Player />
      <EventSystem />
      <HiddenHints />
      <MinigameStations />
      <CoinTrail />
      <GuideBeacon />
      <AiCollabSign />
      <FrogPond />

      {landmarks.map((item) => (
        <InteractableObject
          key={`interact-${item.id}`}
          lat={item.lat}
          lon={item.lon}
          altitude={0.15}
          heading={
            collectibleIds.has(item.id)
              ? roadFacingHeading(item.lat, item.lon, path)
              : null
          }
          color={item.labelColor}
          collectibleId={collectibleIds.has(item.id) ? item.id : null}
          title={item.title}
          text={item.text}
        />
      ))}
    </Physics>
  )
}

export default function Experience() {
  const setWeather = useGameStore((s) => s.setWeather)

  useEffect(() => {
    return WeatherManager.getInstance().subscribe((w) => setWeather(w))
  }, [setWeather])

  useEffect(() => {
    const quests = QuestManager.getInstance()
    return useGameStore.subscribe((state, prev) => {
      if (!prev) return
      if (state.triggeredEventIds.includes('evt_life_prompt')) quests.complete('q_life_event')
      if (state.triggeredEventIds.includes('evt_welcome')) quests.complete('q_follow_path')
      if (state.foundHintIds.length !== prev.foundHintIds.length) {
        quests.setProgress('q_find_hints', state.foundHintIds.length)
      }
      if (state.collectedIds.length !== prev.collectedIds.length) {
        quests.setProgress('q_enter_building', state.collectedIds.length)
      }
      if (state.collectedCoinIds.length !== prev.collectedCoinIds.length) {
        quests.setProgress('q_collect_gold', state.collectedCoinIds.length)
      }
      if (state.activeMinigame === null && prev.activeMinigame) {
        quests.complete('q_minigame')
      }
      useGameStore.getState().checkEnding()
    })
  }, [])

  return (
    <>
      <WorldReadySignal />
      <BgmSync />
      <PerfProbe />
      <WeatherFog />
      <WeatherEffects />
      <Lights />
      <Suspense fallback={null}>
        <Environment files={ASSETS.hdr} background={false} />
      </Suspense>
      <Suspense fallback={null}>
        <World />
      </Suspense>
    </>
  )
}
