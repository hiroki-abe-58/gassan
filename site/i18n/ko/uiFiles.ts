import type ja from '../ja/uiFiles';

export default {
  lead: '파일과 폴더를 늘어놓는 목록과, 업로드 중인 파일의 목록. 파일 관리·첨부·소재 보관함에 쓴다. 항목도 진행 상황도 사용하는 쪽이 관리하고, 컴포넌트는 그리는 일과 무엇을 눌렀는지·선택했는지·놓았는지 알리는 일만 한다.',
  browser: {
    title: '파일 목록',
    intro: 'FileBrowser는 넘겨받은 항목(items)을 표(view="list")나 격자(view="grid")로 늘어놓는다. 폴더는 언제나 먼저 놓이고, 그 안에서는 이름순이다. 표에서는 열 제목을 눌러 정렬한다.',
    exampleTitle: '자료 파일',
    exampleDescription: '보기를 전환해도 선택한 항목과 정렬은 그대로다. 이름을 누르면 열리고, “…”에서 항목별 작업을 고른다. 컴퓨터의 파일을 목록 위로 끌어오면 드롭 영역이 겹쳐 나타난다.',
    notes: [
      '이름은 onOpen을 호출하는 버튼이 된다. 폴더만 열 수 있게 하려면 canOpen으로 파일을 제외한다(눌러도 아무 일도 일어나지 않는 버튼은 만들지 않는다).',
      '항목별 작업은 itemActions로 돌려준다. “…” 메뉴에 놓이므로, 오른쪽 클릭으로만 닿을 수 있는 작업이 되지 않는다. 선택한 항목에 한꺼번에 적용하는 작업은 bulkActions에 넘긴다.',
      'onDropFiles를 넘기면 파일을 끄는 동안에만 드롭 영역이 겹쳐 나타난다. 놓는 동작은 키보드로는 할 수 없으므로, 같은 일을 하는 버튼(“업로드”)을 반드시 따로 둔다.',
      '긴 이름은 한 줄로 두고 “…”로 줄인다. 크기는 언어에 맞는 단위로, 날짜와 시간은 SiteProvider의 시간대로 쓴다.',
      '썸네일(thumbnail)은 격자 보기에서만 나타난다. 장식으로 다루고, 항목의 이름은 파일 이름 그대로 둔다.',
    ],
  },
  uploads: {
    title: '업로드 목록',
    intro: 'UploadList는 업로드 중인 파일을 한 행씩 늘어놓고, 전체 진행 상황을 라이브 리전에 쓴다. 업로드는 사용하는 쪽이 하고, 컴포넌트에는 상태(status)와 진행률(progress. 0~1)을 넘긴다.',
    exampleTitle: '업로드하는 중',
    exampleDescription: '세 개 중 하나는 도중에 실패한다. 실패한 행은 “다시 업로드”로 다시 시도한다. “×”는 대기 중인 파일과 업로드 중인 파일에서는 업로드를 취소하고, 끝난 행에서는 행을 제거한다.',
    notes: [
      '진행률을 알 수 없는 동안에는 progress를 넘기지 않는다. 선은 “얼마나 진행됐는지 알 수 없다”는 움직임이 되고, 상태를 글로 쓴다.',
      '“업로드 취소”나 “제거”를 누르면 그 행이나 버튼이 사라진다. 포커스는 같은 위치의 행으로 옮겨 가고, 행이 없어지면 목록 자체로 옮겨 간다.',
      '파일을 고르는 곳은, 폼의 입력란이라면 FileDrop, 목록이라면 FileBrowser의 드롭 영역과 버튼이다. UploadList는 고른 뒤의 진행 상황만 맡는다.',
    ],
  },
  choose: {
    title: '어느 것을 쓸까',
    tableCaption: '파일을 다루는 컴포넌트의 구분',
    head: { part: '컴포넌트', when: '쓰는 상황' },
    rows: [
      { part: 'FileBrowser', when: '파일과 폴더를 늘어놓고 열거나 선택하거나 작업하는 곳(파일 관리·소재 보관함)' },
      { part: 'UploadList', when: '고른 파일을 업로드하는 동안, 파일 하나하나의 진행 상황을 보여 주는 곳' },
      { part: 'FileDrop', when: '폼의 입력란으로서 파일을 고르게 하는 곳(첨부·이미지 등록)' },
      { part: 'TreeView', when: '중첩된 폴더를 펼치고 접으면서 따라가는 곳(사이드바의 내비게이션)' },
      { part: 'DataTable', when: '파일이 아닌 레코드의 표(고객·주문)' },
    ],
  },
  codeCaption: '사용법',
  code: `import { Button, FileBrowser, UploadList } from '@genelab/gassan';

<FileBrowser
  label="자료 파일"
  items={items} // [{ id, name, kind: 'folder' }, { id, name, size, modified, type }, ...]
  view={view} // 'list' 또는 'grid'
  onOpen={(item) => (item.kind === 'folder' ? openFolder(item.id) : openFile(item))}
  selectable
  selected={selected}
  onSelectedChange={setSelected}
  bulkActions={(ids) => <Button size="sm" onClick={() => move(ids)}>이동</Button>}
  itemActions={(item) => [
    { value: 'rename', label: '이름 바꾸기', onSelect: () => rename(item) },
    { value: 'delete', label: '삭제', tone: 'danger', onSelect: () => remove(item) },
  ]}
  onDropFiles={upload}
/>

<UploadList
  items={uploads} // [{ id, name, size, status: 'uploading', progress: 0.45 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>`,
  a11yCaption: '파일 목록과 업로드 목록의 동작',
} satisfies typeof ja;
