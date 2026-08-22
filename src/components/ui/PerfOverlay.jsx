import { useEffect, useState } from 'react'
import { useGameStore } from '../../store/store'
import { budgetLevel, perfStats } from '../../systems/perfStats'
import { getPreset } from '../../config/quality'
import styles from './PerfOverlay.module.css'

const POLL_MS = 250

function Metric({ label, value, level, suffix = '' }) {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{label}</span>
      <span className={level ? styles[level] : styles.value}>
        {value.toLocaleString()}
        {suffix}
      </span>
    </div>
  )
}

export default function PerfOverlay() {
  const showPerf = useGameStore((s) => s.showPerf)
  const qualityTier = useGameStore((s) => s.qualityTier)
  const qualityReason = useGameStore((s) => s.qualityReason)
  const [snap, setSnap] = useState(() => ({ ...perfStats }))

  useEffect(() => {
    if (!showPerf) return undefined
    const id = window.setInterval(() => setSnap({ ...perfStats }), POLL_MS)
    return () => window.clearInterval(id)
  }, [showPerf])

  if (!showPerf) return null

  const preset = getPreset(qualityTier)

  return (
    <div className={styles.root}>
      <p className={styles.title}>PERF — P키로 토글</p>
      <Metric label="FPS" value={snap.fps} />
      <Metric
        label="프레임"
        value={snap.frameMs}
        level={budgetLevel('frameMs', snap.frameMs)}
        suffix="ms"
      />
      <div className={styles.divider} />
      <Metric
        label="드로우콜"
        value={snap.calls}
        level={budgetLevel('calls', snap.calls)}
      />
      <Metric
        label="삼각형"
        value={snap.triangles}
        level={budgetLevel('triangles', snap.triangles)}
      />
      <div className={styles.divider} />
      <Metric label="지오메트리" value={snap.geometries} />
      <Metric label="텍스처" value={snap.textures} />
      <Metric label="셰이더" value={snap.programs} />
      <div className={styles.divider} />
      <div className={styles.row}>
        <span className={styles.label}>품질</span>
        <span className={styles.value}>{preset.label}</span>
      </div>
      <p className={styles.note}>
        예산: 드로우콜 100 이하 / 프레임 16.6ms 이하
        <br />
        판정: {qualityReason}
      </p>
    </div>
  )
}
