import type ja from '../ja/uiGeneration';

export default {
  lead: '생성 AI 제작 화면을 위한 컴포넌트. 요청한 생성의 대기열과, 완성된 이미지를 늘어놓는 썸네일 목록. 둘 다 내용은 사용하는 쪽이 관리한다. 컴포넌트는 생성하지 않으며, 그리는 일과 눌렀을 때·사라졌을 때의 뒤처리만 한다.',
  queue: {
    title: '생성 대기열',
    intro: '`GenerationQueue`는 요청한 생성을 한 행씩 늘어놓고, 남은 개수와 실패한 개수를 라이브 리전에 쓴다. 행의 구성은 `UploadList`와 같으며, 상태(`status`)와 진행률(`progress`. 0~1)을 넘긴다.',
    exampleTitle: '3개 요청하기',
    exampleDescription: '하나씩 차례로 진행되고, 두 번째는 도중에 실패한다. 실패한 행은 “다시 생성”으로 다시 시도한다. “×”는 대기 중인 행과 생성 중인 행에서는 생성을 취소하고, 끝난 행에서는 행을 제거한다.',
    notes: [
      '행의 이름(`name`)은 버튼의 이름에도 들어간다(“밤의 항구 생성 취소”). 프롬프트를 그대로 넣지 말고, 첫머리나 제목처럼 짧게 한다.',
      '진행률을 알 수 없는 동안에는 `progress`를 넘기지 않는다. 선은 “얼마나 진행됐는지 알 수 없다”는 움직임이 되고, 상태를 글로 쓴다.',
      '요약은 “2개 남음, 1개 실패”처럼 아직 끝나지 않은 개수를 말한다. 끝난 행을 남길지, 결과 목록으로 옮기고 행을 지울지는 사용하는 쪽이 정한다.',
      '빈 목록이어도 라이브 리전은 그대로 둔다. 대기열이 나타났다 사라졌다 하는 화면에서는 컴포넌트를 빼지 말고 빈 `items`를 넘긴다(나중에 추가한 리전은 읽히지 않을 수 있다).',
    ],
  },
  thumbnails: {
    title: '썸네일 목록',
    intro: '`ThumbnailGrid`는 이미지를 컨테이너의 너비에 맞춘 격자로 늘어놓는다. 생성한 이미지 외에 사진 보관함이나 소재 목록에도 쓸 수 있다. `onOpen`을 넘기면 이미지가 버튼이 되고, 누른 이미지의 번호가 전달된다.',
    exampleTitle: '이미지 열기·삭제하기',
    exampleDescription: '이미지를 누르면 뷰어가 그 이미지부터 열린다. “삭제”를 누르면 칸이 사라지고, 포커스는 같은 위치에 온 이미지로 옮겨 간다.',
    notes: [
      '이미지 버튼의 이름은 `alt`. 무슨 이미지인지 알 수 있는 글로 쓴다(“이미지 1”로 하지 않는다).',
      '설명(`caption`)과 작업(`actions`)은 이미지 아래에 둔다. 이미지 위에 겹쳐 놓고 포인터를 올렸을 때에만 보여 주는 구조로는 하지 않았다(손가락이나 키보드로는 찾기 어렵다).',
      '작업 버튼은 이름에 어느 이미지에 대한 것인지를 넣는다. 보이는 글자가 똑같이 “삭제”여도, `aria-label`로 “‘집합 전체’ 삭제”처럼 구분한다.',
      '작업을 누른 이미지가 목록에서 사라지면, 포커스를 같은 위치에 온 이미지로 옮긴다(칸이 없어지면 목록 자체로). 확인 다이얼로그를 사이에 둘 때는, 닫은 뒤에 어디로 갈지를 다이얼로그 쪽에서 정한다.',
      '칸의 비율은 `ratio`(기본값은 정사각형). 비율이 다른 이미지는 기본적으로 칸을 채우고 가장자리를 자른다(`fit="cover"`). 전체를 보여 주고 싶을 때(생성한 이미지를 비교할 때)는 `fit="contain"`.',
      '화면 밖의 이미지는 가까워질 때까지 불러오지 않는다(`loading="lazy"`).',
    ],
  },
  choose: {
    title: '어느 것을 쓸까',
    tableCaption: '진행 상황을 보여 주는 컴포넌트와 이미지를 늘어놓는 컴포넌트의 구분',
    head: { part: '컴포넌트', when: '쓰는 상황' },
    rows: [
      { part: 'GenerationQueue', when: '요청한 생성(시간이 걸리는 처리)의 진행 상황을 하나하나 보여 주는 곳' },
      { part: 'UploadList', when: '고른 파일을 업로드하는 동안의 진행 상황을 보여 주는 곳' },
      { part: 'ThumbnailGrid', when: '이미지를 격자로 늘어놓고, 열거나 이미지별로 작업하는 곳(생성 결과·사진 보관함)' },
      { part: 'ImageViewer', when: '한 장을 크게 보고, 확대하고, 앞뒤로 넘기는 곳(썸네일을 누른 다음)' },
      { part: 'ProductGrid', when: '상품처럼 이미지에 이름·가격·링크가 붙는 곳' },
    ],
  },
  codeCaption: '사용법',
  code: `import { Button, GenerationQueue, ImageViewer, ThumbnailGrid } from '@genelab/gassan';

<GenerationQueue
  items={jobs} // [{ id, name: '밤의 항구', detail: '4장', status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>

<ThumbnailGrid
  label="생성한 이미지"
  items={images} // [{ id, src, alt, caption: '시드 1201' }, ...]
  fit="contain"
  onOpen={setViewing} // 누른 이미지의 번호
  actions={(image) => (
    <Button size="sm" aria-label={\`“\${image.alt}” 삭제\`} onClick={() => remove(image.id)}>
      삭제
    </Button>
  )}
/>
<ImageViewer open={viewing !== null} onOpenChange={() => setViewing(null)} label="생성한 이미지" images={images} index={viewing ?? 0} onIndexChange={setViewing} />`,
  a11yCaption: '생성 대기열과 썸네일 목록의 동작',
} satisfies typeof ja;
