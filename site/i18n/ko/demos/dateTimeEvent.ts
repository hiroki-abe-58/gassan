import type ja from '../../ja/demos/dateTimeEvent';

export default {
  start: '시작',
  end: '종료',
  endHelp: '시작 이전은 선택할 수 없습니다. 날짜를 선택하면 시작과 같은 시간이 들어갑니다.',
  comments: {
    value: "값은 'YYYY-MM-DDTHH:mm'(시간대는 갖지 않는다). 날짜와 시간이 모두 갖춰졌을 때 넘긴다",
    min: 'min / max는 날짜와 시간으로 넘긴다. 범위 끝의 날짜를 고른 동안에만 시간도 좁힌다',
  },
} satisfies typeof ja;
