import type ja from '../../ja/demos/generationQueueBasic';

export default {
  add: '생성 3개 요청',
  names: ['전체 모양', '해마 계곡', '코끼리 계곡'],
  details: ['4장', '2장', '1장'],
  busy: '요청이 몰리고 있습니다. 잠시 후 다시 시도해 주세요.',
  comments: {
    progress: '생성은 사용하는 쪽이 한다. 진행률(0~1)과 상태를 items로 넘긴다',
    cancel: '대기 중·생성 중인 행의 “생성 취소”',
    retry: '실패한 행의 “다시 생성”',
  },
} satisfies typeof ja;
