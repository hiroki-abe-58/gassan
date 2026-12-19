import type ja from '../../ja/demos/schedulerTeam';

export default {
  label: '팀 일정',
  titles: ['아침 회의', '설계 리뷰', '점심 모임', '오사카 출장', '릴리스', '회고', '채용 면접'],
  hint: '일정을 잡고 다른 날로 끌거나, 일정을 눌러 날짜와 시간을 바꾼다.',
  changed: '“{0}”의 날짜와 시간을 바꿨다.',
  locked: '“{0}”은(는) 옮길 수 없는 일정이다.',
  editTitle: '날짜와 시간 바꾸기',
  day: '날짜',
  lastDay: '끝나는 날',
  from: '시작',
  to: '종료',
  cancel: '취소',
  save: '저장',
  comments: {
    events: '일정은 사용하는 쪽이 관리한다. 날짜만 쓰면 종일, T와 시간을 붙이면 시간이 있는 일정',
    change: '끌기·Alt + 화살표로 옮긴 결과. 받아서 events를 갱신한다',
    select: '눌러서 여는 창에도 날짜와 시간 입력란을 둔다(끌지 않고 바꿀 수 있는 길)',
  },
} satisfies typeof ja;
