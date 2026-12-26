import type ja from '../ja/uiPhoto';

export default {
  lead: 'ImageCropper는 이미지 위의 틀로 자를 영역을 정하는 컴포넌트. 90도씩의 회전과 좌우·상하 반전도 갖추고 있다. 색은 ImageAdjustPanel의 슬라이더와 ImageFilterPicker의 필터로 정하고, ImagePreview가 그 자리에서 보여 준다. LayerPanel은 레이어 목록, MaskPainter는 고칠 영역을 칠하는 브러시. 편집한 이미지는 renderImage로, 겹친 이미지는 flattenLayers로, 마스크는 renderMask로 내보낸다(Canvas 2D. 의존성은 추가하지 않았다).',
  cropper: {
    title: '자르기·회전·반전',
    intro:
      '`ImageCropper`는 틀을 잡아 움직이고, 모서리와 가장자리의 손잡이로 크기를 바꾼다. `aspect`를 넘기면 가로세로 비율을 고정한다. 값(`ImageCrop`)은 회전·반전한 뒤의 이미지에 대한 비율(0~1)이므로, 이미지의 픽셀 수나 화면에 표시된 크기와 무관하다.',
    exampleTitle: '비율을 골라 자르기',
    exampleDescription: '틀을 움직이고 “잘라서 내보내기”를 누르면 자른 이미지가 아래에 나타난다.',
  },
  avatar: {
    title: '둥근 틀',
    intro:
      '`shape="round"`는 틀을 정사각형으로 고정하고 둥글게 보여 준다(아바타용). 값은 사각형 그대로이므로, 둥글게 자르는 것은 보여 주는 쪽에서 한다. `rotate`·`flip`·`fields`를 `false`로 하면 해당 버튼이나 입력란을 표시하지 않는다.',
    exampleTitle: '프로필 이미지',
    exampleDescription: '반전 버튼과 숫자 입력란을 뺀 작은 구성.',
  },
  adjust: {
    title: '색 조정',
    intro:
      '`ImageAdjustPanel`은 밝기·대비·채도·색온도·색조·페이드·세피아의 슬라이더를 늘어놓는다. 값(`ImageAdjustments`)은 모두 0이 “바꾸지 않음”. `ImagePreview`의 `adjustments`에 넘기면 픽셀을 다시 만들지 않고 그 자리에서 보여 준다. `controls`로 표시할 슬라이더와 순서를 정한다.',
    exampleTitle: '슬라이더로 조정해서 내보내기',
    exampleDescription: '슬라이더를 움직이면 위의 이미지가 바로 바뀐다. “조정해서 내보내기”를 누르면 같은 조정을 적용한 이미지가 아래에 나타난다.',
  },
  filters: {
    title: '필터',
    intro:
      '`ImageFilterPicker`는 편집 중인 이미지를 작게 늘어놓고, 각각에 필터를 적용해 보여 준다. 필터(`ImageFilter`)는 조정의 묶음에 이름을 붙인 것. 내장된 7개(`IMAGE_FILTERS`)에 직접 만든 필터를 더할 수 있다.',
    exampleTitle: '필터 고르기',
    exampleDescription: '내장된 7개에 “해 질 녘”을 더했다.',
  },
  histogram: {
    title: '히스토그램',
    intro:
      '`ImageHistogram`은 밝기의 분포를 그린다. 가로는 어두움(왼쪽)~밝음(오른쪽), 세로는 그 밝기를 가진 픽셀의 수. 세는 것은 `readImageHistogram`이며, 편집을 적용한 뒤의 이미지로 센다.',
    exampleTitle: '분포를 보면서 조정하기',
    exampleDescription: '밝기를 올리면 봉우리가 오른쪽으로 치우치고, 대비를 올리면 봉우리가 좌우로 퍼진다.',
  },
  layers: {
    title: '레이어 목록',
    intro:
      '`LayerPanel`은 레이어를 선택하고, 표시를 전환하고, 잠그고, 순서를 바꾸고, 이름을 바꾸고, 불투명도를 바꾼다. 값(`ImageLayer`의 배열)은 사용하는 쪽이 가지며, 바꿀 때마다 바꾼 뒤의 배열을 `onLayersChange`로 받는다. 맨 앞이 가장 앞쪽 레이어. 추가·삭제·복제 버튼은 두지 않는다(목록 바깥에 둔다).',
    exampleTitle: '레이어 겹치기',
    exampleDescription: '순서·표시·불투명도를 바꾸면 위의 이미지(flattenLayers로 겹친 것)가 바뀐다. “배경”은 잠가 두었으므로 이름과 불투명도를 바꿀 수 없다.',
  },
  mask: {
    title: '마스크 브러시',
    intro:
      '`MaskPainter`는 이미지 위를 브러시로 문질러 영역을 칠한다. 생성 AI의 다시 그리기(인페인팅)에서 고칠 곳을 정하는 데 쓴다. 값(`MaskStroke`의 배열)은 이미지에 대한 비율로 가지는 선이므로, 이미지의 픽셀 수나 화면에 표시된 크기와 무관하다.',
    exampleTitle: '다시 그릴 영역 칠하기',
    exampleDescription: '이미지 위를 문질러 칠한다. “마스크 내보내기”를 누르면 칠한 곳이 흰색, 나머지가 검은색인 이미지가 아래에 나타난다.',
  },
  render: {
    title: '내보내기',
    body: [
      '`renderImage(source, options)`는 자르기·회전·반전·색 조정·필터를 픽셀에 적용해 `Blob`을 돌려준다. `source`에는 URL·`File`(`Blob`)·`img`·`canvas`·`ImageBitmap`을 넘길 수 있다.',
      '`type`과 `quality`로 형식을, `maxSize`로 긴 변의 상한을 정한다. JPEG는 투명도를 가질 수 없으므로 바탕을 흰색으로 채운다(`background`로 바꿀 수 있다).',
      '색 조정과 필터는 화면(`ImagePreview`·`ImageCropper`)과 내보내기에서 같은 식을 쓴다. 보이는 것이 그대로 내보내진다.',
      '다른 출처의 이미지는 CORS로 읽을 수 있는 것만 내보낼 수 있다. `ImageCropper`·`ImagePreview`에 같은 이미지를 보여 줄 때는 `crossOrigin`을 넘긴다.',
      '서버에서 편집한다면 `cropPixels(crop, 너비, 높이)`로 픽셀 범위(회전·반전한 뒤의 이미지의 왼쪽 위 기준)를, `imageColorMatrix(adjustments, filter)`로 색 행렬(3행 × 4열. 색은 0~1)을 얻어 보낸다.',
      '`flattenLayers(layers, options)`는 보이는 레이어를 뒤쪽부터 차례로, 각각의 불투명도로 겹쳐 한 장의 이미지로 만든다. 넘기는 것은 이미지(`source`)·`visible`·`opacity`를 가진 배열이며, 맨 앞이 가장 앞쪽 레이어. 크기는 기본적으로 가장 뒤쪽 레이어의 이미지에 맞추고, 어느 레이어든 그 전체 면에 늘여서 그린다.',
      '`renderMask(strokes, { width, height })`는 마스크를 이미지로 만든다. 기본은 칠한 곳이 흰색, 나머지가 검은색. `invert`로 흰색과 검은색을 맞바꾼다. `alpha`를 넘기면 검은색 대신 투명으로 한다(투명도로 영역을 받는 API용. `invert`와 함께 쓰면 칠한 곳만 투명해진다). 크기는 원본 이미지의 픽셀 수에 맞춘다.',
    ],
  },
  keys: {
    title: '키 조작',
    intro: '틀과 손잡이는 모두 버튼. Tab으로 옮겨 가고, 화살표 키로 움직인다. 조정 슬라이더와 필터는 네이티브 range와 radio.',
    tableCaption: '사진 편집의 키 조작',
    head: { part: '대상', key: '키', action: '동작' },
    rows: [
      { part: '틀', key: '화살표', action: '틀을 이미지의 1%씩 움직인다' },
      { part: '모서리와 가장자리의 손잡이', key: '화살표', action: '그 모서리·가장자리를 이미지의 1%씩 움직인다' },
      { part: '틀과 손잡이', key: 'Shift + 화살표', action: '10%씩 움직인다' },
      { part: '숫자 입력란', key: '↑ / ↓', action: '1픽셀씩 바꾼다' },
      { part: '조정 슬라이더', key: '화살표', action: '1씩 바꾼다' },
      { part: '조정 슬라이더', key: 'Home / End', action: '끝 값으로 한다' },
      { part: '필터', key: '화살표', action: '옆 필터로 옮겨 가서 선택한다' },
      { part: '레이어의 손잡이', key: 'Alt + ↑ / ↓', action: '레이어를 한 칸 앞쪽·한 칸 뒤쪽으로 움직인다' },
      { part: '레이어의 손잡이', key: 'Enter / Space', action: '순서 바꾸기 메뉴를 연다' },
      { part: '레이어 이름', key: 'Enter / Esc', action: '편집을 시작한다·저장한다 / 그만둔다' },
      { part: '마스크를 칠하는 면', key: '화살표', action: '브러시를 이미지의 1%씩 움직인다(Shift로 5%)' },
      { part: '마스크를 칠하는 면', key: 'Space / Enter', action: '칠하기를 시작한다·끝낸다' },
      { part: '마스크를 칠하는 면', key: 'Esc', action: '칠하던 선을 그만둔다' },
      { part: '마스크 도구', key: '← / →', action: '옆 버튼으로 옮겨 간다' },
    ],
  },
  behavior: {
    title: '설계 방침',
    body: [
      '틀과 손잡이는 잡아서 끌 수 있다. 끌지 않고 조작하는 수단으로 위치와 크기의 숫자 입력란을 둔다(WCAG 2.5.7). 입력란을 없앤다면(`fields={false}`) 대체 수단을 마련한다.',
      '틀 바깥은 어둡게 해서, 자른 뒤에 남는 부분을 보여 준다. 끄는 동안과 포커스가 있는 동안에는 삼등분 선을 표시한다.',
      '손잡이의 누를 수 있는 영역은 48px이며, 중심을 모서리와 가장자리 위에 둔다. 표시는 틀 안쪽에 그리므로, 이미지의 끝에서도 포커스 링이 잘리지 않는다.',
      '`aspect`를 넘기고 있는 동안에는 손잡이가 모서리의 4개뿐이다. 비율을 바꾸면 그 비율로 이미지에 들어가는 가장 큰 틀을 가운데에 둔다.',
      '회전하면 틀도 함께 돌아, 같은 곳을 그대로 자르게 한다. 비율을 고정한 동안에는 회전한 뒤의 방향에서 비율에 맞는 가장 큰 틀로 고친다(정사각형은 그대로).',
      '반전은 보이는 방향을 기준으로 좌우·상하를 뒤집는다.',
      '키나 버튼으로 바꾼 뒤에는 영역의 위치와 크기(픽셀)를 읽어 준다.',
      '값이 비율이나 이미지의 범위에 맞지 않을 때(처음 값, `aspect`를 바꿨을 때)는 맞는 값으로 고쳐 `onValueChange`로 알린다.',
      '이미지를 불러오기 전까지는 틀도 숫자 입력란도 표시하지 않는다(픽셀 수를 모르면 비율을 계산할 수 없다).',
      '색 조정은 모두 픽셀 하나하나의 일차식(색 행렬)으로 나타낼 수 있는 것만으로 한정했다. 화면에서는 SVG 필터로, 내보내기에서는 픽셀 계산으로 같은 행렬을 적용한다.',
      '적용하는 순서는 필터 → 조정. 조정 안에서는 세피아 → 채도 → 색온도와 색조 → 대비 → 밝기 → 페이드.',
      '양 끝(±100)에서도 이미지가 남는 강도로 해 두었다(밝기와 대비는 0.5~1.5배).',
      '0을 중심으로 한 슬라이더는 0에서 값까지를 칠한다(`Modal.Slider`의 `origin`).',
      '선택한 필터는 색 외에 표시와 이름의 굵기로도 나타낸다.',
      '히스토그램은 이미지로 읽히게 하고, 어두운 영역·중간 영역·밝은 영역의 비율을 설명으로 덧붙인다. 새까맣게·새하얗게 뭉개진 픽셀의 봉우리(양 끝)는 세로 눈금에 넣지 않는다.',
      '`ImageCropper`에도 `adjustments`와 `filter`를 넘길 수 있다(조정한 색 그대로 자를 영역을 정할 수 있다).',
      '레이어의 순서 바꾸기는 잡아서 끄는 것 외에 메뉴와 Alt + 화살표로도 할 수 있다(`SortableList`를 그대로 쓰고 있다).',
      '레이어의 표시와 잠금은 누를 때마다 전환되는 버튼(`aria-pressed`). 상태는 표시의 모양(눈과 사선이 그어진 눈, 잠긴 자물쇠와 열린 자물쇠)으로도 나타낸다.',
      '잠금으로 막는 것은 이름과 불투명도뿐. 표시와 순서는 바꿀 수 있다. 이미지 자체를 지키는 것은 사용하는 쪽의 몫(`locked`를 보고 편집을 막는다).',
      '불투명도 슬라이더는 하나이며, 선택한 레이어에 적용된다. 선택하지 않았거나 잠근 동안에는 움직일 수 없다.',
      '마스크를 칠하는 면은 하나의 버튼. 끌지 않고 칠하는 수단으로, 화살표 키로 브러시를 움직이고 Space / Enter로 칠하기를 시작한다·끝낸다(WCAG 2.5.7).',
      '브러시의 굵기는 이미지의 너비에 대한 비율로 가진다. 화면에서 본 굵기와 내보낸 굵기가 같은 비율이 된다.',
      '실행 취소·다시 실행은 선 하나 단위(브러시도, 지우개도). “모두 지우기”도 실행 취소할 수 있다.',
      '지우개는 선을 지우는 것이 아니라 “지우는 선”을 더한다. 순서대로 다시 그리므로, 지운 위에 다시 칠할 수 있다.',
      '마스크의 색은 테마의 강조색을 반투명으로 겹친다. 브러시의 둥근 표시는 흰 선을 어두운 선 사이에 끼워, 어떤 이미지 위에서도 보이게 했다.',
    ],
  },
  codeCaption: '사용법',
  code: `import {
  ImageAdjustPanel,
  ImageCropper,
  ImageFilterPicker,
  renderImage,
  type ImageAdjustments,
  type ImageCrop,
  type ImageFilter,
} from '@genelab/gassan';

const [crop, setCrop] = useState<ImageCrop>();
const [adjustments, setAdjustments] = useState<ImageAdjustments>();
const [filter, setFilter] = useState<ImageFilter>();

<ImageCropper
  label="프로필 이미지 자르기"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
  adjustments={adjustments}
  filter={filter}
/>
<ImageFilterPicker label="필터" src={url} onValueChange={(_id, next) => setFilter(next)} />
<ImageAdjustPanel label="색 조정" onValueChange={setAdjustments} />

// 편집한 이미지를 JPEG로 내보낸다(긴 변은 512픽셀까지)
const blob = await renderImage(file, { crop, adjustments, filter, type: 'image/jpeg', quality: 0.9, maxSize: 512 });

// 레이어: 값은 사용하는 쪽이 가진다. 겹친 이미지는 flattenLayers로 내보낸다
<LayerPanel label="레이어" layers={layers} onLayersChange={setLayers} />
const flat = await flattenLayers(layers);

// 마스크: 칠한 선을 원본 이미지와 같은 크기의 흑백 이미지로 만든다
<MaskPainter label="다시 그릴 영역" src={url} alt="" value={strokes} onValueChange={setStrokes} />
const mask = await renderMask(strokes, { width: 1024, height: 1024 });`,
  a11yCaption: '사진 편집 컴포넌트의 명세',
} satisfies typeof ja;
