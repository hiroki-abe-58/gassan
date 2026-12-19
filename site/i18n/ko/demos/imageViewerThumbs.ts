import type ja from '../../ja/demos/imageViewerThumbs';

export default {
  label: '망델브로 집합 그림',
  alts: ['집합 전체', '해마 계곡', '갈라진 가지의 끝(세로로 긴 그림)', '코끼리 계곡'],
  captions: ['전체 모양. 왼쪽으로 가는 바늘이 뻗어 있다', '해마 계곡. 소용돌이가 늘어서 있다', '갈라진 가지의 끝. 세로로 긴 그림은 높이에 맞춰 들어간다', '코끼리 계곡. 코처럼 생긴 모양이 늘어서 있다'],
  open: ['“집합 전체” 크게 보기', '“해마 계곡” 크게 보기', '“갈라진 가지의 끝” 크게 보기', '“코끼리 계곡” 크게 보기'],
  comments: {
    start: '누른 썸네일의 위치를 기억한 뒤에 연다',
    index: 'index는 보여 줄 이미지. 보는 사람이 넘기면 onIndexChange로 전달된다',
  },
} satisfies typeof ja;
