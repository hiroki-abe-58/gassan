import type ja from '../../ja/demos/thumbnailGridBasic';

export default {
  label: '망델브로 집합 그림',
  alts: ['집합 전체', '해마 계곡', '갈라진 가지의 끝', '코끼리 계곡'],
  captions: ['배율 1', '배율 120', '배율 2,400', '배율 60'],
  remove: '삭제',
  removeNames: ['“집합 전체” 삭제', '“해마 계곡” 삭제', '“갈라진 가지의 끝” 삭제', '“코끼리 계곡” 삭제'],
  restore: '삭제한 이미지 되돌리기',
  comments: {
    open: '누른 이미지의 번호가 전달된다. 뷰어를 그 이미지부터 연다',
    actions: '이미지별 작업. 보이는 글자는 같아도, 이름에는 어느 이미지에 대한 것인지를 넣는다',
  },
} satisfies typeof ja;
