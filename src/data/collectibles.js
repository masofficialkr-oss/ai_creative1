/**
 * 수집 가능한 실적 우편 9통.
 *
 * 랜드마크와 1:1로 대응하되, 메인 비트 상한(페이싱)에 맞춰 9개로 고정한다.
 * UI는 숫자만 표시한다: found / COLLECTIBLE_TOTAL
 */
export const COLLECTIBLE_TOTAL = 9

export const COLLECTIBLES = [
  {
    id: 'gallery_ai',
    stamp: 'AI',
    stampColor: '#fd79a8',
    title: 'AI 크리에이티브',
    date: '2026',
    text: '청강 AI 크리에이티브 부스트 공모전 본선.\n이 세계 자체가 그 작품입니다.',
  },
  {
    id: 'contest_plaza',
    stamp: '본선',
    stampColor: '#e17055',
    title: '공모전·경진대회',
    date: '2025–2026',
    text: '청강 AI 본선, 융복합 본선, RISE 동상, ESG 혁신상, 교내 최우수상.',
  },
  {
    id: 'solo_arcade',
    stamp: '1인',
    stampColor: '#ff7675',
    title: '1인 개발 아케이드',
    date: '2026.03–05',
    text: 'BoomSweeper · Fake-out!\n분홍 스테이션에서 실제로 플레이하세요.',
  },
  {
    id: 'uiseong_canal',
    stamp: 'B2G',
    stampColor: '#55efc4',
    title: '의성 농업유산 수로',
    date: '2026.07',
    text: '의성군 금성면 농업유산 실감형 수로 게임 B2G.\n농림축산식품부·의성군청 대상 시연.',
  },
  {
    id: 'nec_election',
    stamp: '공공',
    stampColor: '#74b9ff',
    title: '선관위 선거 게임',
    date: '2026.04',
    text: '중앙선거관리위원회 선거 게임 총괄 기획 및 라이브 서비스.',
  },
  {
    id: 'molit_award',
    stamp: '수상',
    stampColor: '#fdcb6e',
    title: '국토교통부 장관상',
    date: '2026.07',
    text: '국토교통부 국민제안 아이디어 공모전 장관상 수상.',
  },
  {
    id: 'support_office',
    stamp: '지원',
    stampColor: '#81ecec',
    title: '창업지원·장학',
    date: '2026.04–05',
    text: '교내 창업지원사업 선정 및 자금 유치 / 전문기술인재장학.',
  },
  {
    id: 'asset_studio',
    stamp: '수익',
    stampColor: '#a29bfe',
    title: '3D 에셋 스튜디오',
    date: '2026.02',
    text: '글로벌 3D 에셋 스토어 입점 및 수익 창출.',
  },
  {
    id: 'tech_lab',
    stamp: '융합',
    stampColor: '#55efc4',
    title: '융복합 테크 랩',
    date: '2026',
    text: '전공 간 융복합 콘텐츠 제작 프로젝트 본선 연구실.',
  },
]

export function getCollectible(id) {
  return COLLECTIBLES.find((c) => c.id === id) ?? null
}
