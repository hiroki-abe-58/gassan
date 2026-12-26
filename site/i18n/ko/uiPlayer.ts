import type ja from '../ja/uiPlayer';

export default {
  lead: 'VideoPlayer와 AudioPlayer는 동영상과 오디오를 재생하는 컴포넌트. 브라우저의 controls를 쓰지 않고, 재생·재생 위치·음량·속도·자막·전체 화면을 gassan의 버튼과 손잡이로 그린다. 모양·이름·키 조작이 어느 브라우저와 언어에서나 같아진다.',
  video: {
    title: '동영상',
    intro: '`src`에 형식이 다른 후보를 늘어놓고, `tracks`에 자막을 넘긴다. 컨트롤 바는 항상 영상 아래에 나와 있고, 영상과 겹치지 않는다.',
    exampleTitle: '자막이 있는 동영상',
    exampleDescription: '자막 버튼에서 “日本語”와 “English”를 고를 수 있다. 전체 화면으로 하면 컨트롤 바째로 전체 화면이 된다.',
  },
  audio: {
    title: '오디오',
    intro: '오디오는 한 줄짜리 바가 된다. 팟캐스트 에피소드나 녹음을 재생하는 데 알맞다. `playbackRates`로 고를 수 있는 속도를 정할 수 있다.',
    exampleTitle: '카드 안의 오디오',
    exampleDescription: '고를 수 있는 속도를 4개로 줄였다.',
  },
  chapters: {
    title: '바깥에서 조작하기',
    intro: '재생 상태는 컴포넌트가 갖지 않고, `video`·`audio` 요소에서 읽는다. 그래서 `mediaRef`로 요소를 직접 움직여도 바의 손잡이와 시간이 따라온다. 챕터 목록·이어서 재생·대본과의 연동은 `mediaRef`와 `onTimeUpdate`로 만들 수 있다.',
    exampleTitle: '챕터에서 고르기',
    exampleDescription: '챕터 버튼을 누르면 그 위치로 옮겨 간다. 재생이 진행되면 현재 챕터의 버튼이 바뀐다.',
  },
  keys: {
    title: '키 조작',
    intro: '키는 포커스가 플레이어 안에 있는 동안에만 동작한다. 페이지의 다른 곳에서 글자를 입력해도 재생은 움직이지 않는다.',
    tableCaption: '플레이어의 키 조작',
    head: { key: '키', action: '동작' },
    rows: [
      { key: 'k / Space', action: '재생과 일시정지. 버튼 위에서의 Space는 그 버튼을 누른다' },
      { key: '← / →', action: '5초 뒤로·앞으로' },
      { key: '↑ / ↓', action: '음량을 올린다·내린다. 재생 위치 손잡이 위에서는 위치를 움직인다' },
      { key: 'm', action: '음소거와 그 해제' },
      { key: 'f', action: '전체 화면과 그 해제(동영상만)' },
      { key: 'Home / End', action: '재생 위치 손잡이 위에서 처음·끝으로' },
      { key: 'Tab', action: '바의 조작 요소를 보이는 순서대로 따라간다' },
    ],
  },
  behavior: {
    title: '설계 방침',
    body: [
      '컨트롤 바는 항상 영상 아래에 둔다. 영상 위에 겹쳐 있다가 잠시 뒤 사라지는 바는 포인터를 올리지 않으면 찾을 수 없고, 자막을 가리며, 사라지기까지의 시간이 모자란 사람이 있다.',
      '자동 재생과 반복 재생은 갖지 않는다. 재생은 언제나 사용자의 조작으로 시작된다.',
      '재생 위치 손잡이는 위치와 길이를 말로 읽어 준다(“4분 56초 중 1분 23초”). 눈에 보이는 시간 표시는 읽어 주는 내용에서 숨겨 두었다.',
      '“소리가 나지 않음”은 하나의 상태로 보여 준다. 음소거일 때도 음량이 0일 때도 음소거 버튼이 눌린 상태가 되고, 음량 손잡이는 0을 가리킨다.',
      '자막은 표시할 하나만 불러온다. 하나뿐이면 켜고 끄는 버튼이 되고, 둘 이상이면 “끄기”와 각 언어 가운데서 고르는 메뉴가 된다.',
      '전체 화면은 플레이어 전체를 전체 화면으로 만들므로, 바와 메뉴를 그대로 쓸 수 있다. iPhone처럼 요소 단위의 전체 화면이 없는 환경에서는 OS의 동영상 전체 화면에 맡긴다.',
      '다음 부분을 기다리는 동안에는 “처리 중” 표시를, 불러오지 못했을 때는 문장을 보여 준다. 둘 다 읽어 준다.',
      '오른쪽에서 왼쪽으로 쓰는 언어에서도 바는 뒤집지 않는다. 재생 조작과 재생 위치는 글의 방향이 아니라 시간의 방향을 따른다.',
      '좁은 컨테이너와 터치 기기에서는 음량 손잡이를 표시하지 않는다. 음소거 버튼은 남고, 음량은 기기의 버튼으로 바꿀 수 있다.',
    ],
  },
  codeCaption: '사용법',
  code: "import { AudioPlayer, VideoPlayer } from '@genelab/gassan';\n\n<VideoPlayer\n  label=\"제품 소개\"\n  poster=\"/media/intro.jpg\"\n  src={[\n    { src: '/media/intro.webm', type: 'video/webm' },\n    { src: '/media/intro.mp4', type: 'video/mp4' },\n  ]}\n  tracks={[\n    { src: '/media/intro.ja.vtt', srcLang: 'ja', label: '日本語', default: true },\n    { src: '/media/intro.en.vtt', srcLang: 'en', label: 'English' },\n  ]}\n/>\n\n<AudioPlayer label=\"제12회 방송\" src=\"/media/episode-12.mp3\" />",
  a11yCaption: '플레이어의 동작',
} satisfies typeof ja;
