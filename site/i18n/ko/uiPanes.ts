import type ja from '../ja/uiPanes';

export default {
  lead: '화면을 짜는 토대가 되는 컴포넌트. 작업을 한 줄로 모으는 툴바, 끌어서 크기를 바꿀 수 있는 패널 분할, 좁은 화면의 아래쪽에 두는 내비게이션, 수천 건이라도 가볍게 스크롤되는 목록. 관리 화면뿐 아니라 파일 정리·에디터·스마트폰용 앱처럼 화면 전체를 쓰는 앱의 뼈대가 된다.',
  toolbar: {
    title: '툴바',
    intro: 'Toolbar는 안의 작업들을 묶어 Tab이 멈추는 곳을 하나로 만든다. 작업이 10개 있어도 Tab 한 번으로 지나가고, 안에서는 화살표 키로 옮긴다. 안에는 Button·IconButton·Menu·Select 등 무엇을 두어도 되고, 전용 컴포넌트로 감쌀 필요가 없다.',
    exampleTitle: '서식 툴바',
    exampleDescription: 'Tab으로 들어가 ←→로 옮긴다. Home / End로 양 끝으로 간다. 되돌릴 것이 없는 동안의 “실행 취소”처럼 쓸 수 없는 작업은 건너뛴다.',
    keysCaption: '툴바의 키 조작',
    head: { key: '키', action: '동작' },
    rows: [
      { key: 'Tab', action: '툴바에 들어가고 나온다(멈추는 곳은 앞서 포커스가 있던 작업 하나)' },
      { key: '← →', action: '이전·다음 작업으로. 끝에서는 반대쪽 끝으로 돌아간다(세로 툴바에서는 ↑ ↓)' },
      { key: 'Home / End', action: '처음·마지막 작업으로' },
    ],
    notes: [
      '텍스트 입력란·라디오·슬라이더처럼 화살표 키를 스스로 쓰는 컨트롤 위에서는 툴바가 화살표를 가로채지 않는다. 넣는다면 하나만 넣고, 마지막에 둔다.',
      '쓸 수 없는 이유를 알리고 싶은 작업은 disabled가 아니라 aria-disabled로 한다. 포커스가 멈추므로 이유를 읽을 수 있다.',
      '눌린 상태를 갖는 버튼에는 aria-pressed를 붙인다. 툴바 안에서는 바탕색과 글자색으로도 나타낸다.',
    ],
  },
  split: {
    title: '패널 분할',
    intro: 'SplitPane은 두 패널을 나란히 놓고, 사이의 분할선으로 한쪽의 크기를 바꾼다. 크기를 갖는 것은 한쪽(primary)뿐이고, 다른 쪽은 남은 공간을 채운다. collapsible을 붙이면 접을 수 있다.',
    exampleTitle: '폴더·본문·상세 정보',
    exampleDescription: '좌우를 나누는 분할선은 폴더의 너비를, 위아래를 나누는 분할선은 상세 정보의 높이를 바꾼다. 분할선에 포커스를 두고 화살표 키로도 움직일 수 있다.',
    keysCaption: '분할선의 키 조작',
    head: { key: '키', action: '동작' },
    rows: [
      { key: '← →(위아래로 쌓을 때는 ↑ ↓)', action: 'step(기본 16px)씩 움직인다' },
      { key: 'Home / End', action: '하한(min)·상한(max)으로' },
      { key: 'Enter', action: 'collapsible일 때, 접거나 원래 크기로 되돌린다' },
    ],
    notes: [
      '패널은 내용을 잘라 낼 뿐, 스크롤하지 않는다. 넘치는 내용은 패널 안에 ScrollArea를 두어 스크롤한다(패널 바로 아래에 두면 패널의 높이를 가득 채운다).',
      '크기를 기억해 두려면 onSizeChange로 받아 저장하고, 다음에 열 때 defaultSize로 넘긴다.',
      '잡을 수 있는 폭은 선의 양쪽 4px(손가락으로는 12px). 선은 1px 그대로이고, 잡을 수 있는 곳에 포인터가 오면 강조색이 된다.',
      '셋 이상으로 나눌 때는 패널 안에 SplitPane을 넣는다.',
    ],
  },
  bottomNav: {
    title: '하단 내비게이션',
    intro: 'BottomNav는 좁은 화면의 앱에서 주요 화면 사이를 오가는 내비게이션. 항목은 3~5개로 하고, 아이콘 아래에 이름을 항상 표시한다. 넓은 화면에서는 옆쪽 내비게이션(AppShell)에 맡기고, 좁은 화면에서만 표시하는 것이 좋다.',
    exampleTitle: '스마트폰용 앱',
    exampleDescription: '“알림”을 열면 개수 배지가 사라진다. 배지는 장식이고, 스크린 리더에서는 “알림 읽지 않음 3개”처럼 이름에 덧붙인다.',
    notes: [
      'href를 넘긴 항목은 링크, 넘기지 않은 항목은 버튼이 된다. 어느 쪽이든 누르면 onSelect가 호출된다.',
      'fixed를 붙이면 화면 아래쪽 끝에 고정하고, 기기 아래쪽의 여백을 비워 둔다. 본문 아래에는 내비게이션 높이만큼 여백을 둔다.',
      '항목이 6개 이상이면 개발 중에 경고한다(폭 320px 화면에서 이름이 들어가지 않아 잘못 누르게 된다).',
    ],
  },
  virtualList: {
    title: '긴 목록',
    intro: 'VirtualList는 스크롤 영역에 보이는 항목과 그 앞뒤만 DOM에 둔다. 1만 건이 있어도 그리는 것은 십여 건이고, 스크롤은 브라우저에 맡긴다(바는 ScrollArea와 같다). 항목의 높이는 미리 정해 둔다.',
    exampleTitle: '주문 1만 건',
    exampleDescription: '스크롤해도 DOM에 두는 것은 보이는 십여 행뿐. 위의 버튼은 scrollToIndex로 그 항목이 보이는 곳까지 스크롤한다.',
    notes: [
      '항목은 전체 개수와 위치(aria-setsize / aria-posinset)를 갖는다. 그리지 않은 항목이 있어도 “10000건 중 42번째”라고 읽을 수 있다.',
      '높이가 항목마다 다르면 itemSize에 함수를 넘긴다. columns를 2 이상으로 하면 격자가 된다(사진 목록 등).',
      'onRangeChange는 보이는 범위가 바뀔 때마다 호출된다. 마지막 항목이 가까워지면 다음 부분을 불러오는 식으로 쓸 수 있다.',
      '행과 열이 있는 표에는 쓰지 않는다. 행 선택이나 정렬이 필요한 목록에는 DataTable과 페이지 이동을 쓴다.',
    ],
  },
  choose: {
    title: '어느 것을 쓸까',
    tableCaption: '토대 컴포넌트의 구분',
    head: { part: '컴포넌트', when: '쓰는 상황' },
    rows: [
      { part: 'Toolbar', when: '같은 대상에 대한 작업이 3개 이상 늘어서는 곳(서식·표시 전환·선택한 행에 대한 작업)' },
      { part: 'SplitPane', when: '목록과 내용, 캔버스와 속성처럼 두 패널을 함께 보면서 비율을 사용자가 정하게 하고 싶은 곳' },
      { part: 'BottomNav', when: '좁은 화면에서 주요 화면이 3~5개 있는 곳' },
      { part: 'VirtualList', when: '수백 건이 넘는 목록을 페이지 이동 없이 이어서 보여 주고 싶은 곳(로그·기록·사진)' },
    ],
  },
  codeCaption: '사용법',
  code: "import { BottomNav, IconButton, ScrollArea, SplitPane, Toolbar, ToolbarGroup, VirtualList } from '@genelab/gassan';\n\n// 툴바(안의 작업은 무엇이든 된다)\n<Toolbar label=\"서식\">\n  <ToolbarGroup label=\"글자\">\n    <IconButton label=\"굵게\" aria-pressed={bold} onClick={toggleBold}>\n      <BoldIcon />\n    </IconButton>\n    <IconButton label=\"기울임꼴\" aria-pressed={italic} onClick={toggleItalic}>\n      <ItalicIcon />\n    </IconButton>\n  </ToolbarGroup>\n</Toolbar>\n\n// 패널 분할(높이는 컨테이너에 붙인다)\n<div style={{ blockSize: 480 }}>\n  <SplitPane\n    label=\"폴더\"\n    defaultSize={240}\n    collapsible\n    start={\n      <ScrollArea label=\"폴더\">\n        <FolderTree />\n      </ScrollArea>\n    }\n    end={<Messages />}\n  />\n</div>\n\n// 하단 내비게이션\n<BottomNav label=\"메인\" items={items} current={screen} onSelect={setScreen} fixed />\n\n// 긴 목록\n<VirtualList\n  label=\"주문 내역\"\n  count={orders.length}\n  itemSize={44}\n  height={400}\n  renderItem={(index) => <OrderRow order={orders[index]} />}\n/>",
  a11yCaption: '토대 컴포넌트의 동작',
} satisfies typeof ja;
