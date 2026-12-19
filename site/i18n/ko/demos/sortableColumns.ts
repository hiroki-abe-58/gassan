import type ja from '../../ja/demos/sortableColumns';

export default {
  label: '표의 열 순서',
  columns: ['이름', '상태', '담당자', '기한', '금액'],
  order: '현재 순서: {0}',
  comments: {
    scroll: '가로 목록은 줄바꿈하지 않는다. 다 들어가지 않을 때는 ScrollArea로 스크롤한다',
  },
} satisfies typeof ja;
