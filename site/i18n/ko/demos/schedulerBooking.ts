import type ja from '../../ja/demos/schedulerBooking';

export default {
  label: '예약 시간대',
  taken: '예약됨',
  closed: '정기 휴무일',
  yours: '내 예약',
  hint: '비어 있는 시간대를 눌러서 고른다.',
  picked: '{0}부터 1시간을 골랐다.',
  full: '그 시간대는 이미 찼다.',
  comments: {
    hours: '영업시간만 보여 주고, 한 칸을 1시간으로 한다',
    slot: '누른 시간대(한 칸 분량의 start와 end). 받아들일지는 사용하는 쪽이 정한다',
  },
} satisfies typeof ja;
