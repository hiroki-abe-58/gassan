import type ja from '../../ja/demos/countdownBasic';

export default {
  sale: '세일 종료까지',
  hold: '이 시간대를 확보해 두는 남은 시간',
  holdDone: '시간 만료',
  confirm: '예약 확정',
  shorten: '남은 시간을 10초로 바꾸기',
  again: '다시 확보하기',
  comments: {
    to: '끝나는 시각을 넘긴다(남은 길이가 아니다). 다시 렌더링해도 다시 세지 않는다',
    complete: '0이 되면 onComplete가 한 번 호출된다',
    clock: '문장 안에는 시계 모양. largest로 가장 큰 단위를 정한다',
  },
} satisfies typeof ja;
