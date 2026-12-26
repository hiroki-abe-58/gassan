import type ja from '../../ja/demos/fileBrowserBasic';

export default {
  label: '자료 파일',
  view: '보기',
  list: '목록',
  grid: '격자',
  names: ['계약서', '사진', '견적서_2026년도.pdf', '회의록.docx', '매장 외관.jpg', '메모.txt'],
  types: ['폴더', '폴더', 'PDF', '문서', '이미지', '텍스트'],
  move: '이동',
  rename: '이름 바꾸기',
  delete: '삭제',
  hint: '이름을 누르면 열린다. 행의 “…”에서 항목별 작업을 고른다.',
  opened: '“{0}”을(를) 열었다.',
  moved: '{0}건을 받았다.',
  renamed: '“{0}”의 이름을 바꾼다.',
  deleted: '“{0}”을(를) 삭제한다.',
  comments: {
    items: '항목은 사용하는 쪽이 관리한다. 폴더는 kind를 folder로 한다(언제나 먼저 놓인다)',
    open: '이름을 눌렀을 때. 폴더라면 안으로 들어가고, 파일이라면 연다',
    actions: '항목별 작업. “…” 메뉴에 놓인다',
    drop: '넘기면 파일을 끄는 동안에만 드롭 영역이 겹쳐 나타난다',
  },
} satisfies typeof ja;
