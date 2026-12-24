import type ja from '../ja/uiPhoto';

export default {
  lead: 'ImageCropper는 이미지 위의 틀로 자를 영역을 정하는 컴포넌트. 90도씩의 회전과 좌우·상하 반전도 갖추고 있다. 색은 ImageAdjustPanel의 슬라이더와 ImageFilterPicker의 필터로 정하고, ImagePreview가 그 자리에서 보여 준다. 편집한 이미지는 renderImage로 내보낸다(Canvas 2D. 의존성은 추가하지 않았다).',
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
  render: {
    title: '내보내기',
    body: [
      '`renderImage(source, options)`는 자르기·회전·반전·색 조정·필터를 픽셀에 적용해 `Blob`을 돌려준다. `source`에는 URL·`File`(`Blob`)·`img`·`canvas`·`ImageBitmap`을 넘길 수 있다.',
      '`type`과 `quality`로 형식을, `maxSize`로 긴 변의 상한을 정한다. JPEG는 투명도를 가질 수 없으므로 바탕을 흰색으로 채운다(`background`로 바꿀 수 있다).',
      '색 조정과 필터는 화면(`ImagePreview`·`ImageCropper`)과 내보내기에서 같은 식을 쓴다. 보이는 것이 그대로 내보내진다.',
      '다른 출처의 이미지는 CORS로 읽을 수 있는 것만 내보낼 수 있다. `ImageCropper`·`ImagePreview`에 같은 이미지를 보여 줄 때는 `crossOrigin`을 넘긴다.',
      '서버에서 편집한다면 `cropPixels(crop, 너비, 높이)`로 픽셀 범위(회전·반전한 뒤의 이미지의 왼쪽 위 기준)를, `imageColorMatrix(adjustments, filter)`로 색 행렬(3행 × 4열. 색은 0~1)을 얻어 보낸다.',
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
const blob = await renderImage(file, { crop, adjustments, filter, type: 'image/jpeg', quality: 0.9, maxSize: 512 });`,
  a11yCaption: '사진 편집 컴포넌트의 명세',
} satisfies typeof ja;
