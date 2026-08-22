/**
 * 스폰 근처 AI 공동창작 안내판 — 배점 “결과물에 드러남”.
 */
import InteractableObject from './InteractableObject'

export default function AiCollabSign() {
  return (
    <InteractableObject
      lat={10.4}
      lon={4}
      altitude={0.2}
      size={[0.55, 1.1, 0.55]}
      color="#ffeaa7"
      title="제작 노트: 사람과 AI"
      text={
        '이 갈림길 세계는 Cursor·Three.js 웹 네이티브로 사람이 구조를 잡고,\n' +
        'AI가 배치·문구·반복 구현을 도운 공동 창작물입니다.\n' +
        '실적 우편은 실제 포트폴리오를, 길의 곡선은 실패 후 다시 이어진 경로를 뜻합니다.'
      }
    />
  )
}
