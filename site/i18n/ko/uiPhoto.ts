import type ja from '../ja/uiPhoto';

export default {
  lead: 'ImageCropper는 이미지 위의 틀로 자를 영역을 정하는 컴포넌트. 90도씩의 회전과 좌우·상하 반전도 갖추고 있다. 자른 이미지는 renderImage로 내보낸다(Canvas 2D. 의존성은 추가하지 않았다). 서버에서 자른다면 cropPixels로 픽셀 범위를 얻는다.',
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
  render: {
    title: '내보내기',
    body: [
      '`renderImage(source, options)`는 자르기·회전·반전을 픽셀에 적용해 `Blob`을 돌려준다. `source`에는 URL·`File`(`Blob`)·`img`·`canvas`·`ImageBitmap`을 넘길 수 있다.',
      '`type`과 `quality`로 형식을, `maxSize`로 긴 변의 상한을 정한다. JPEG는 투명도를 가질 수 없으므로 바탕을 흰색으로 채운다(`background`로 바꿀 수 있다).',
      '다른 출처의 이미지는 CORS로 읽을 수 있는 것만 내보낼 수 있다. `ImageCropper`에 같은 이미지를 보여 줄 때는 `crossOrigin`을 넘긴다.',
      '서버에서 자른다면 `cropPixels(crop, 너비, 높이)`로 픽셀 범위(회전·반전한 뒤의 이미지의 왼쪽 위 기준)를 얻어, 회전·반전과 함께 보낸다.',
    ],
  },
  keys: {
    title: '키 조작',
    intro: '틀과 손잡이는 모두 버튼. Tab으로 옮겨 가고, 화살표 키로 움직인다.',
    tableCaption: '자르기의 키 조작',
    head: { part: '대상', key: '키', action: '동작' },
    rows: [
      { part: '틀', key: '화살표', action: '틀을 이미지의 1%씩 움직인다' },
      { part: '모서리와 가장자리의 손잡이', key: '화살표', action: '그 모서리·가장자리를 이미지의 1%씩 움직인다' },
      { part: '틀과 손잡이', key: 'Shift + 화살표', action: '10%씩 움직인다' },
      { part: '숫자 입력란', key: '↑ / ↓', action: '1픽셀씩 바꾼다' },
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
    ],
  },
  codeCaption: '사용법',
  code: `import { ImageCropper, renderImage, type ImageCrop } from '@genelab/gassan';

const [crop, setCrop] = useState<ImageCrop>();

<ImageCropper
  label="프로필 이미지 자르기"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
/>

// 자른 이미지를 JPEG로 내보낸다(긴 변은 512픽셀까지)
const blob = await renderImage(file, { crop, type: 'image/jpeg', quality: 0.9, maxSize: 512 });`,
  a11yCaption: '사진 편집 컴포넌트의 명세',
} satisfies typeof ja;
