import type ja from '../../ja/demos/seatMapBasic';

export default {
  label: '좌석',
  front: '스크린',
  standard: '일반석 14,000원',
  premium: '프리미엄석 19,000원',
  picked: '선택한 좌석:',
  none: '좌석을 선택해 주세요(최대 4석)',
  comments: {
    rows: '행마다 좌석을 앞에서부터 차례로 늘어놓는다. null은 통로',
    zones: '구분(요금 등)은 좌석의 색·범례·읽어 주는 내용에 나온다. max는 선택할 수 있는 수의 상한',
    summary: '선택한 좌석(id의 배열)으로 합계 금액이나 다음 화면을 만든다',
  },
} satisfies typeof ja;
