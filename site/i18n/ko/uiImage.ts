import type ja from '../ja/uiImage';

export default {
  lead: 'ImageZoom, ImageViewer, ImageCompare는 이미지를 크게 보고, 여러 장을 넘겨 보고, 두 장을 비교하기 위한 컴포넌트. 상품 사진, 도면, 검사 이미지, 가공 전후처럼 이미지의 세세한 부분을 보여 주고 싶은 화면에서 쓴다.',
  zoom: {
    title: '확대할 수 있는 이미지',
    intro: '`ImageZoom`은 이미지를 스크롤할 수 있는 표시 영역 안에 둔다. 확대는 버튼, 키, 두 번 누르기, Ctrl과 휠, 두 손가락으로 할 수 있다. 확대한 이미지는 스크롤로 움직인다(손가락, 휠, 키, 스크롤바가 그대로 동작한다).',
    exampleTitle: '세세한 부분까지 보기',
    exampleDescription: '이미지를 두 번 누르면 누른 곳을 중심으로 2배가 된다. 다시 두 번 누르면 전체 보기로 돌아간다.',
  },
  viewer: {
    title: '이미지 뷰어',
    intro: '`ImageViewer`는 화면을 가득 채우는 모달에 이미지를 한 장씩 보여 준다. `index`로 보여 줄 이미지를 정한다. 여러 장이 있으면 “이전·다음”, 화살표 키, 손가락으로 넘길 수 있다. 각 이미지는 `ImageZoom`과 마찬가지로 확대할 수 있다.',
    exampleTitle: '썸네일에서 열기',
    exampleDescription: '누른 썸네일의 이미지부터 시작한다. 닫으면 포커스는 누른 썸네일로 돌아간다.',
  },
  compare: {
    title: '전후 비교',
    intro: '`ImageCompare`는 두 장의 이미지를 겹쳐 놓고, 구분선의 양쪽에 나누어 보여 준다. 사진 보정, 복원, 디자인 변경처럼 전과 후를 비교해 보는 화면에 알맞다.',
    exampleTitle: '색 보정 전과 후',
    exampleDescription: '이미지의 어디를 눌러도 구분선이 그곳으로 움직인다. 이름표의 문구는 이미지마다 바꿀 수 있다.',
  },
  keys: {
    title: '키 조작',
    intro: '키는 포커스가 컴포넌트 안에 있는 동안에만 동작한다. 페이지의 다른 곳에서 눌러도 이미지는 움직이지 않는다.',
    tableCaption: '이미지 컴포넌트의 키 조작',
    head: { part: '컴포넌트', key: '키', action: '동작' },
    rows: [
      { part: 'ImageZoom', key: '+ / -', action: '확대·축소(1.5배씩)' },
      { part: 'ImageZoom', key: '0', action: '전체 보기' },
      { part: 'ImageZoom', key: '화살표 / Space', action: '확대한 이미지의 표시 영역을 스크롤한다' },
      { part: 'ImageViewer', key: '← / →', action: '이전 이미지·다음 이미지' },
      { part: 'ImageViewer', key: 'Home / End', action: '첫 이미지·마지막 이미지' },
      { part: 'ImageViewer', key: 'Esc', action: '닫기' },
      { part: 'ImageCompare', key: '← / →', action: '구분선을 1%씩 움직인다' },
      { part: 'ImageCompare', key: 'Home / End', action: '구분선을 끝으로 움직인다' },
    ],
  },
  behavior: {
    title: '설계 방침',
    body: [
      '확대는 이미지의 크기만 바꾼다. 움직이는 것은 브라우저의 스크롤이므로 손가락, 휠, 트랙패드, 키, 스크롤바, 관성이 모두 그대로 동작한다.',
      '어떤 조작으로 확대해도 포인터 아래의 이미지는 움직이지 않는다. 두 손가락이라면 두 손가락의 한가운데가, 버튼과 키라면 표시 영역의 가운데가 제자리에 남는다.',
      '보통의 휠은 확대에 쓰지 않는다. 이미지 위에서 페이지를 스크롤하려던 사람을 확대로 멈춰 세우지 않기 위해서다. 휠로 확대할 때는 Ctrl을 함께 누른다(Mac에서는 ⌘). 트랙패드의 핀치 동작으로도 확대할 수 있다.',
      '핀치와 드래그 동작에는 버튼과 스크롤이라는 대체 수단이 있다. 손가락 두 개를 쓸 수 없는 사람도 같은 일을 할 수 있다.',
      '뷰어가 불러오는 것은 지금 보는 한 장과 그 양옆뿐. 열기 전에는 어떤 이미지도 불러오지 않는다. 보이지 않는 이미지에는 Tab으로도 스크린 리더로도 들어갈 수 없다.',
      '뷰어를 열면 포커스는 이미지가 늘어선 줄에 들어간다. 열자마자 화살표 키로 넘길 수 있다. 이미지를 확대한 동안에는 그 표시 영역 위에서의 화살표 키를 영역을 스크롤하는 데 쓰고, 이미지는 넘기지 않는다.',
      '전후 비교의 구분선은 이미지 전체에 겹쳐 놓은 슬라이더. 스크린 리더에는 “전 40%, 후 60%”처럼 어느 쪽이 얼마나 보이는지를 말로 전한다.',
      '오른쪽에서 왼쪽으로 쓰는 언어에서는 전후 비교의 “전” 이미지가 오른쪽에 온다.',
      '이미지에는 대체 텍스트(alt)를 반드시 넘긴다. 폭과 높이(width·height)도 넘기면 불러오기 전부터 자리가 확보되어, 불러올 때 화면이 움직이지 않는다.',
    ],
  },
  codeCaption: '사용법',
  code: "import { ImageCompare, ImageViewer, ImageZoom } from '@genelab/gassan';\n\n<ImageZoom src=\"/media/floor-plan.png\" alt=\"1층 평면도\" width={1600} height={1200} />\n\nconst [open, setOpen] = useState(false);\nconst [index, setIndex] = useState(0);\n\n<ImageViewer\n  open={open}\n  onOpenChange={setOpen}\n  label=\"상품 사진\"\n  images={[\n    { src: '/media/front.jpg', alt: '정면', caption: '정면에서 본 모습', width: 1600, height: 1200 },\n    { src: '/media/side.jpg', alt: '측면', width: 1600, height: 1200 },\n  ]}\n  index={index}\n  onIndexChange={setIndex}\n/>\n\n<ImageCompare\n  label=\"색 보정\"\n  before={{ src: '/media/raw.jpg', alt: '보정 전 사진' }}\n  after={{ src: '/media/graded.jpg', alt: '보정 후 사진' }}\n/>",
  a11yCaption: '이미지 컴포넌트의 동작',
} satisfies typeof ja;
