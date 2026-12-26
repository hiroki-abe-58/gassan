import type ja from '../../ja/demos/playerChapters';

export default {
  label: '챕터가 있는 샘플 동영상',
  chapters: '챕터',
  titles: ['시작하며(0:00)', '사용법(0:05)', '정리(0:10)'],
  comments: {
    starts: '챕터의 시작(초)',
    state: 'onTimeUpdate로 재생 위치를 받아 현재 챕터를 정한다',
    seek: 'video 요소를 직접 움직인다. 바의 손잡이와 시간은 요소의 이벤트를 받아 따라온다',
  },
} satisfies typeof ja;
