import type ja from '../../ja/demos/pollBasic';

export default {
  title: '커뮤니티 설문',
  question: '다음 스터디에서 다뤘으면 하는 주제는?',
  options: ['접근성', '성능 측정', '테스트 작성법'],
  remaining: '2일 남음',
  closedTitle: '마감된 투표',
  closedQuestion: '일이 잘되는 시간대는? (몇 개든 선택 가능)',
  closedOptions: ['아침', '낮', '저녁', '밤'],
  comments: {
    options: '표 수는 사용하는 쪽이 관리한다. 결과는 넘긴 순서 그대로 늘어선다',
    vote: '보내지면 결과로 바뀐다. 표 수를 더하는 것은 사용하는 쪽(여기서는 그 자리에서 1표를 더한다)',
    closed: '몇 개든 고를 수 있는 투표는 비율의 분모로 투표한 사람 수(voters)를 넘긴다',
  },
} satisfies typeof ja;
