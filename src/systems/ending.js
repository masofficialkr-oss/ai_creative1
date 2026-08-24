/**
 * 클리어/엔딩 판정.
 * 필수: 퀘스트 5종 완료. 힌트 전부·만점은 선택(엔딩 문구만 분기).
 */
import QuestManager from '../managers/QuestManager'
import MinigameManager from '../managers/MinigameManager'
import { COLLECTIBLE_TOTAL } from '../data/collectibles'
import { HINT_DEFS } from '../data/worldLayout'

/** 퀘스트 목표 힌트 수 (전부 찾을 필요 없음) */
export const HINT_QUEST_TARGET = 2

export function buildEndingSummary(state) {
  const hints = state.foundHintIds?.length ?? 0
  const mails = state.collectedIds?.length ?? 0
  const scores = MinigameManager.getInstance().scores
  const scoreSum = Object.values(scores).reduce((a, b) => a + (Number(b) || 0), 0)
  const hintTotal = HINT_DEFS.length

  let branch = 'path'
  let title = '갈림길을 한 바퀴 돌았습니다'
  let body =
    '필수 여정을 마쳤습니다. 실패와 성공의 기록은 우편으로 남았고, 미니게임으로 손도 풀어 보았습니다.'

  if (hints >= hintTotal) {
    branch = 'deep'
    title = '숨은 메모까지 모두 펼쳤습니다'
    body =
      '길 위의 실적뿐 아니라 구석의 실패 메모까지 모았습니다. AI와 사람이 고친 흔적이 한 포트폴리오로 이어집니다.'
  } else if (hints > HINT_QUEST_TARGET) {
    branch = 'curious'
    title = '조금 더 들여다본 갈림길'
    body =
      '필요한 힌트보다 더 찾았습니다. 완성도는 점수만이 아니라, 얼마나 파고들었는지에도 있습니다.'
  } else {
    branch = 'path'
    title = '충분한 기록으로 마침표를 찍었습니다'
    body =
      '힌트는 2개면 퀘스트 완료입니다. 나머지는 선택 탐험입니다. 전부 모을 필요는 없습니다.'
  }

  if (scoreSum >= 50) {
    body += '\n\n미니게임에서 꽤 높은 점수도 기록했습니다.'
  }

  return {
    branch,
    title,
    body,
    stats: {
      mails,
      mailTotal: COLLECTIBLE_TOTAL,
      hints,
      hintTotal,
      hintQuestTarget: HINT_QUEST_TARGET,
      minigameScore: scoreSum,
    },
  }
}

export function areAllQuestsDone() {
  return QuestManager.getInstance().quests.every((q) => q.optional || q.done)
}
