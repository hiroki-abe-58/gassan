import type ja from '../ja/uiSortable';

export default {
  lead: '순서를 사용자가 정하는 화면을 위한 컴포넌트. 절차나 설정의 순서를 바꾸는 목록과, 업무를 열 사이에서 옮기는 칸반. 둘 다 잡고 끄는 것뿐 아니라 메뉴와 키보드로도 똑같이 옮길 수 있다.',
  sortable: {
    title: '순서를 바꿀 수 있는 목록',
    intro: 'SortableList는 항목 앞에 “손잡이”를 둔다. 손잡이를 잡고 끌면 항목의 복사본이 포인터를 따라오고, 원래 항목은 놓일 자리로 먼저 움직인다. 놓으면 onReorder가 옮긴 뒤의 순서를 넘긴다. 순서는 사용하는 쪽이 관리한다.',
    exampleTitle: '게시까지의 절차',
    exampleDescription: '손잡이를 잡고 위아래로 끈다. 손잡이를 누르면 “한 칸 앞으로 이동·한 칸 뒤로 이동·맨 앞으로 이동·맨 뒤로 이동” 메뉴가 열린다.',
    horizontalTitle: '가로로 늘어놓기',
    horizontalDescription: 'orientation="horizontal"로 한 줄에 늘어놓는다. 표의 열 순서나 탭 순서를 정하는 곳에 쓴다.',
    keysCaption: '손잡이 조작',
    head: { key: '조작', action: '동작' },
    rows: [
      { key: '잡고 끌기', action: '놓일 자리로 항목이 움직인다. 놓으면 확정되고, Esc로 취소한다' },
      { key: 'Enter / Space·누르기', action: '옮길 곳을 고르는 메뉴를 연다' },
      { key: 'Alt + ↑ ↓(가로 목록에서는 ← →)', action: '한 칸씩 옮긴다' },
    ],
    notes: [
      '끄는 동작을 할 수 없는 사람도 순서를 바꿀 수 있도록 메뉴와 키 조작을 항상 마련해 둔다(WCAG 2.5.7). 손잡이를 숨겨 “끌기 전용”으로 만들지 않는다.',
      '옮길 때마다 “"게시하기"을(를) 5개 중 2번째로 옮겼습니다”처럼 이름과 새 위치를 읽어 준다. itemLabel에는 항목을 구분할 수 있는 이름을 넘긴다.',
      '끄는 동안 컨테이너의 가장자리에 다가가면 컨테이너를 스크롤한다. 긴 목록에서도 스크롤하면서 놓을 자리를 정할 수 있다.',
      '가로 목록은 줄바꿈하지 않는다. 여러 줄로 넘어가는 격자의 순서 바꾸기에는 쓸 수 없다.',
    ],
  },
  kanban: {
    title: '칸반',
    intro: 'KanbanBoard는 열을 가로로 늘어놓고, 카드를 열 안과 열 사이에서 옮긴다. 옮기는 방법은 순서를 바꿀 수 있는 목록과 같고, 손잡이의 메뉴에 “다른 열로 이동”이 더해진다. 옮기면 onMove가 옮긴 뒤의 열을 넘긴다.',
    exampleTitle: '개발 보드',
    exampleDescription: '카드의 손잡이를 잡고 다른 열로 끈다. 빈 열에도 놓을 수 있다. 열이 다 들어가지 않을 때는 보드를 가로로 스크롤한다.',
    keysCaption: '카드 손잡이 조작',
    head: { key: '조작', action: '동작' },
    rows: [
      { key: '잡고 끌기', action: '열 안·다른 열로 옮긴다. 카드가 위에 올라와 있는 열은 테두리 색이 바뀐다' },
      { key: 'Enter / Space·누르기', action: '열 안에서의 이동과 “"열 이름"(으)로 이동”(다른 열의 맨 앞으로) 메뉴를 연다' },
      { key: 'Alt + ↑ ↓', action: '열 안에서 한 칸씩 옮긴다' },
      { key: 'Alt + ← →', action: '옆 열의 같은 위치로 옮긴다(없으면 맨 뒤)' },
    ],
    notes: [
      '카드의 내용은 renderItem으로 자유롭게 그릴 수 있다. 카드를 여는 조작은 내용 안에 링크나 버튼으로 둔다(카드 전체를 누를 수 있게 하지 않는다. 손잡이와 헷갈린다).',
      '열 아래에 “카드 추가” 같은 조작을 두려면 columnFooter를 넘긴다.',
      '열에 담긴 카드를 세는 방식이나 상한 규칙은 컴포넌트가 갖지 않는다. onMove로 받은 결과를 보고, 받아들일지는 사용하는 쪽이 정한다(columns를 바꾸지 않으면 카드는 원래 자리로 돌아간다).',
    ],
  },
  choose: {
    title: '어느 것을 쓸까',
    tableCaption: '순서 바꾸기 컴포넌트의 구분',
    head: { part: '컴포넌트', when: '쓰는 상황' },
    rows: [
      { part: 'SortableList', when: '한 줄로 늘어선 것의 순서를 정하는 곳(절차·우선순위·표의 열·홈에 표시할 항목)' },
      { part: 'KanbanBoard', when: '상태별 열 사이에서 업무나 안건을 옮기는 곳(작업·채용 전형·상담 단계)' },
      { part: 'DataTable의 정렬', when: '값의 크기에 따라 다시 늘어놓기만 하는 곳(사용자가 순서를 정하는 것이 아니다)' },
    ],
  },
  codeCaption: '사용법',
  code: "import { KanbanBoard, SortableList } from '@genelab/gassan';\n\n// 순서를 바꿀 수 있는 목록(순서는 사용하는 쪽이 관리한다)\n<SortableList\n  label=\"게시까지의 절차\"\n  items={steps}\n  itemKey={(step) => step.id}\n  itemLabel={(step) => step.title}\n  renderItem={(step) => <StepRow step={step} />}\n  onReorder={(next) => setSteps(next)}\n/>\n\n// 칸반\n<KanbanBoard\n  label=\"개발 보드\"\n  columns={columns} // [{ id: 'todo', label: '할 일', items: [...] }, ...]\n  itemKey={(task) => task.id}\n  itemLabel={(task) => task.title}\n  renderItem={(task) => <TaskCard task={task} />}\n  onMove={(next, move) => {\n    setColumns(next);\n    save(move); // { id, from: { column, index }, to: { column, index } }\n  }}\n/>",
  a11yCaption: '순서 바꾸기의 동작',
} satisfies typeof ja;
