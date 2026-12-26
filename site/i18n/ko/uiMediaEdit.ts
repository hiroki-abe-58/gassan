import type ja from '../ja/uiMediaEdit';

export default {
  lead: '오디오와 동영상을 편집하는 화면을 위한 컴포넌트. 파형과 범위 선택, 여러 트랙의 타임라인과 마커, 믹서와 레벨 미터, 자막 편집. 컴포넌트는 소리도 영상도 재생하지 않는다. 시간·배열·값을 받아 그리고, 움직인 결과를 알릴 뿐이다. 소리 내기·잘라 내기·저장은 사용하는 쪽의 몫이다.',
  waveform: {
    title: '파형',
    intro: '`Waveform`은 오디오의 봉우리(`peaks`)를 막대로 그리고, 그 위에 재생 위치와 범위를 겹친다. `onSeek`를 넘기면 파형 전체가 재생 위치 슬라이더가 되고, `selection`·`defaultSelection`·`onSelectionChange` 중 하나를 넘기면 범위의 손잡이 2개가 나온다.',
    exampleTitle: '범위를 골라 재생하기',
    exampleDescription: '파형을 누르면 재생 위치가 그곳으로 옮겨 간다. 양 끝의 손잡이로 범위를 바꾸고, “범위 재생”으로 그 사이만 소리를 낸다.',
    notes: [
      '재생 위치(`currentTime`)는 사용하는 쪽이 넘긴다. `audio` 요소의 `timeupdate`는 1초에 몇 번밖에 오지 않으므로, 선을 부드럽게 움직이려면 소리가 나는 동안에만 `requestAnimationFrame`으로 위치를 읽는다.',
      '`onSeek`를 넘기지 않고 `currentTime`만 넘기면 위치를 보여 주기만 한다(움직일 수 없다). 재생 위치도 범위도 움직일 수 없을 때는 전체가 한 장의 그림(`role="img"`).',
      '파형 아래의 시간(“0:03.0 – 0:09.0”)은 눈에 보여 주기만 한다. 읽어 줄 때는 손잡이가 자기 시간을 말한다(“범위 시작, 3초”).',
      '시작 손잡이는 끝을 넘지 않고, 끝 손잡이는 시작보다 앞으로 가지 않는다. 둘이 같은 위치에 겹치면, 앞쪽 절반에서는 끝 손잡이를, 뒤쪽 절반에서는 시작 손잡이를 잡을 수 있다(가장자리에서 겹쳐도, 움직일 수 있는 쪽을 잡을 수 있다).',
      '간격(`step`)은 기본값이 0.1초. 정수를 넘기면 시간 표기에서 소수가 사라진다. 동영상의 프레임에 맞추려면 1프레임의 초(초당 30프레임이면 `1 / 30`)를 넘긴다.',
      '봉우리의 수를 표시 너비에 맞출 필요는 없다(칸을 면의 너비로 늘여서 그린다). 200~1000개 정도가 기준.',
      '높이는 `--g-waveform-block-size`(기본값 6rem). 시간의 방향은 글의 방향을 따르지 않으므로, 오른쪽에서 왼쪽으로 쓰는 언어에서도 왼쪽이 시작.',
    ],
  },
  peaks: {
    title: '봉우리 만들기',
    intro: '`readAudioPeaks`는 오디오 파일(`Blob`)이나 그 내용(`ArrayBuffer`)을 받아, 봉우리의 배열과 길이를 돌려준다. 전체를 `count`개(기본값 512)로 나누고, 구간마다 모든 채널 가운데 가장 큰 진폭을 취한다.',
    notes: [
      '오디오를 디코딩하는 것은 브라우저(Web Audio). 디코딩한 소리는 압축하지 않은 형태로 통째로 메모리에 올라간다(44.1 kHz 스테레오 1시간이면 약 1.3 GB). 긴 오디오의 봉우리는 서버에서 만들어 숫자의 배열만 넘긴다.',
      '크기는 고르게 맞추지 않는다. 조용한 녹음은 낮은 봉우리 그대로 나온다. 면 가득 보여 주고 싶을 때는 가장 큰 봉우리로 전체를 나눈 다음 넘긴다.',
      '브라우저가 디코딩하지 못하는 형식이나 깨진 파일에서는 reject한다. 기다리는 동안과 실패했을 때 어떻게 보여 줄지는 사용하는 쪽이 정한다.',
    ],
  },
  timeline: {
    title: '타임라인',
    intro: '`MediaTimeline`은 여러 트랙에 클립을 늘어놓는 편집 면. 클립을 잡고 옮기기·다른 트랙으로 옮기기·양 끝을 끌어 길이 바꾸기·재생 위치에서 나누기·확대와 축소·재생 위치 이동까지 갖췄다. 컴포넌트는 `tracks`를 고쳐 쓰지 않는다. 움직인 결과를 `onClipChange`로, 나눌 위치를 `onClipSplit`으로 알리므로, 사용하는 쪽이 다시 배치한다.',
    exampleTitle: '클립을 옮기고 자르기',
    exampleDescription: '클립을 끌면 놓일 자리가 점선 테두리로 나타난다. 선택하면 양 끝에 손잡이가 나와 길이를 바꿀 수 있다. 눈금 띠를 누르면 재생 위치가 옮겨 가고, “재생 위치에서 분할”로 선택한 클립을 그 자리에서 둘로 나눈다.',
    notes: [
      '무엇을 넘기느냐에 따라 할 수 있는 일이 정해진다. `onSelect`로 클립이 버튼이 되고, `onClipChange`로 옮길 수 있게 되고, `onClipSplit`으로 분할 버튼이 나오고, `onSeek`로 눈금 띠가 재생 위치 슬라이더가 된다. 아무것도 넘기지 않으면 보여 주기만 한다.',
      '같은 트랙의 클립은 겹치지 않는다. 끌어다 놓을 자리가 차 있으면 가장 가까운 빈자리로 붙인다. 들어갈 빈자리가 어디에도 없는 트랙으로는 옮겨 가지 않는다.',
      '끄는 동작에만 의존하지 않는다. 키로도 옮길 수 있지만 세밀한 값을 맞추기는 번거로우므로, 선택한 클립의 시작과 길이를 숫자로 바꾸는 입력란을 사용하는 쪽에서 곁들인다(위의 견본처럼). `onClipChange`를 넘기고 `onSelect`를 넘기지 않으면 개발 중에 경고한다.',
      '끝의 손잡이는 끄는 동안에는 모양만 바꾸고, 놓았을 때 한 번만 알린다(`kind`는 `start` 또는 `end`). 옆 클립과 전체의 끝에서 멈추고, 간격 하나보다 짧아지지는 않는다.',
      '`locked`를 붙인 트랙과 클립은 선택할 수는 있지만, 옮길 수도 나눌 수도 없다. 잠긴 트랙에는 다른 클립도 들어가지 않는다.',
      '트랙에 `group`을 붙이면 클립은 같은 그룹의 트랙 사이에서만 옮길 수 있다(영상 클립을 소리 트랙에 놓지 못하게 한다). 끌어도, Alt + ↑ / ↓로도 다른 그룹의 트랙은 건너뛴다. `group`을 생략한 트랙끼리는 같은 그룹.',
      '클립에 `trimLimit`을 붙이면 끝을 그 길이까지만 늘일 수 있다(`start`는 시작 쪽 끝을 앞으로, `end`는 끝나는 쪽 끝을 뒤로, 몇 초 더 늘일 수 있는지). 소재보다 길게 할 수 없는 클립에 쓴다. 손잡이는 간격에 맞는 안쪽 자리에서 멈춘다. 줄이는 것은 막지 않는다.',
      '클립에 `peaks`(소리의 봉우리. 0~1)를 붙이면 이름 아래에 파형을 그린다. 장식이므로 읽어 주지 않는다. 봉우리는 클립의 지금 길이에 맞춰 펼친다. 끝을 끄는 동안에는 봉우리를 시간에 고정해 두고(줄인 곳은 가려지고, 늘인 곳은 비어 있다), 다 끌고 나면 사용하는 쪽이 새 길이의 봉우리를 다시 넘긴다. `VideoEditorPage`는 소재의 봉우리(`media`의 `peaks`)에서 클립이 쓰는 부분을 스스로 잘라 낸다.',
      '`onClipRemove`를 넘기면 “클립 삭제” 버튼이 나오고, 선택한 클립을 삭제하라는 알림이 온다(클립 위에서 Delete / Backspace를 눌러도). 클립이 사라지면 이름을 읽어 주고, 포커스를 같은 트랙의 옆 클립으로 옮긴다. 컴포넌트에는 되돌리는 길이 없으므로 사용하는 쪽에서 마련한다.',
      '터치에서는 클립을 길게 누른(0.3초) 뒤에 끈다. 바로 손가락을 움직이면 창이 가로로 스크롤된다. 끄는 도중에 Esc를 누르면 취소한다.',
      '확대율(`zoom`)은 1초당 px. 기본값은 40이고, 버튼을 누를 때마다 2배·절반이 된다(`minZoom`의 기본값은 5, `maxZoom`은 320). 확대해도 창 한가운데의 시간은 움직이지 않는다. 재생 위치를 따라 창이 저절로 움직이는 일은 없다.',
      '간격(`step`)은 기본값이 0.1초. 옮기기·길이 바꾸기·재생 위치가 모두 이 간격에 맞춰진다. 트랙의 높이는 `--g-media-timeline-track-size`(기본값 3rem). 클립의 색은 `color`에 CSS 색을 넘겨 바꾼다.',
      '시간의 방향은 글의 방향을 따르지 않으므로, 오른쪽에서 왼쪽으로 쓰는 언어에서도 왼쪽이 시작.',
    ],
  },
  markers: {
    title: '마커',
    intro: '`MediaTimeline`에 `markers`를 넘기면 눈금 아래에 마커 줄이 나온다. 장의 첫머리·고칠 곳·박자의 위치 같은 시간의 표시를 둔다. 이름표의 왼쪽 끝이 그 시간이고, 선이 트랙 아래까지 뻗는다. 컴포넌트는 `markers`를 고쳐 쓰지 않는다. 움직인 결과를 `onMarkerChange`로, 추가할 위치를 `onMarkerAdd`로 알리므로, 사용하는 쪽이 배열을 다시 만든다.',
    exampleTitle: '마커를 추가하고 옮기기',
    exampleDescription: '“마커 추가”를 누르면 재생 위치에 마커가 붙는다. 이름표를 끌면 시간이 바뀌고, 누르면 재생 위치가 그곳으로 옮겨 가 이름과 시간을 고치는 입력란이 열린다.',
    notes: [
      '무엇을 넘기느냐에 따라 할 수 있는 일이 정해진다. `onMarkerSelect`로 마커가 버튼이 되고, `onMarkerChange`로 옮길 수 있게 되고, `onMarkerAdd`로 “마커 추가” 버튼이 나온다. `markers`만 넘기면 보여 주기만 한다.',
      '눌렀을 때 무엇을 할지는 사용하는 쪽이 정한다. 컴포넌트는 누른 마커를 알릴 뿐이다(재생 위치 옮기기·이름을 고치는 입력란 열기·삭제하기 어디에나 쓸 수 있다).',
      '옮기려면 잡고 끌거나 Alt + ← / →. 끄는 동안에는 이름표와 선만 움직이고, 놓았을 때 한 번만 알린다. 전체 길이 밖으로는 나가지 않는다. 다른 마커는 건너뛸 수 있고, 같은 시간에도 둘 수 있다.',
      '끄는 동작에만 의존하지 않는다. 누른 마커의 시간을 숫자로 바꾸는 입력란을 사용하는 쪽에서 곁들인다(위의 견본처럼). `onMarkerChange`를 넘기고 `onMarkerSelect`를 넘기지 않으면 개발 중에 경고한다.',
      '“마커 추가”는 재생 위치(`currentTime`)의 초를 간격에 맞춰 알린다. 재생 위치를 넘기지 않은 동안에는 누를 수 없다. 이름과 `id`는 사용하는 쪽이 붙인다.',
      '이름표는 다음 마커 앞에서 잘라 말줄임표(…)로 줄인다(겹쳐서 이름을 가리지 않는다). 누를 수 있는 크기(24px)보다 작아지지는 않는다. 끝에 바짝 붙은 마커는 이름표를 선의 왼쪽으로 낸다.',
      '색은 `color`에 CSS 색을 넘겨 바꾼다. 색만으로 종류를 구분하지 않는다(이름에도 적는다).',
      '`markers`에 빈 배열을 넘겨도 줄은 나온다(앞으로 추가할 자리가 보인다). 줄을 내지 않으려면 `markers`를 넘기지 않는다.',
    ],
  },
  mixer: {
    title: '믹서',
    intro: '`Mixer`는 채널을 가로로 늘어놓고, 채널마다 음량(세로 페이더)·좌우 위치(팬)·음소거·솔로·미터를 갖게 한다. 컴포넌트는 소리를 내지 않고, 값도 갖지 않는다. 바꾼 뒤의 배열을 `onChannelsChange`로 알리므로, 사용하는 쪽이 `channels`를 갱신해 소리에 적용한다.',
    exampleTitle: '세 가지 소리 섞기',
    exampleDescription: '“소리 내기”를 누르면 Web Audio로 세 가지 소리가 나고 미터가 움직인다. 페이더로 음량을, 팬으로 좌우를, 음소거와 솔로로 소리를 낼 채널을 정한다. “전체”는 합친 뒤의 음량.',
    notes: [
      '값을 넘긴 조작만 나온다. `pan`을 넘긴 채널에는 팬 손잡이가, `muted`·`solo`를 넘긴 채널에는 각각의 버튼이, `level`을 넘긴 채널에는 미터가 나온다. 누르지 않은 동안의 `muted`·`solo`에는 `false`를 넘긴다(생략하면 버튼이 나오지 않는다). 전체 음량처럼 음량만 있는 채널도 만들 수 있다.',
      '음량은 0~1(`HTMLMediaElement.volume`·`GainNode.gain`과 같은 방향), 팬은 -1(왼쪽)~1(오른쪽)(`StereoPannerNode.pan`과 같다). 범위 밖의 값은 범위 안으로 맞춰서 그린다.',
      '음소거와 솔로를 반영한 음량은 `mixerGain(channel, channels)`가 돌려준다. 음소거이면 0. 어느 하나라도 솔로이면, 솔로가 아닌 채널은 0. 솔로는 하나로 한정되지 않는다. `solo`를 넘기지 않은 채널은 다른 채널의 솔로로 소리가 꺼지지 않는다.',
      '소리가 나지 않는 채널(음소거이거나, 다른 채널의 솔로로 꺼져 있다)은 페이더의 색을 흐리게 한다.',
      '미터는 지금의 진폭(0~1)을 받아 dB(-60~0) 눈금으로 그린다. 2개를 넘기면 좌우 2개의 막대. 1 이상은 클리핑으로, 막대의 색이 바뀌고 “클리핑”이라고 읽는다. 컴포넌트는 소리를 측정하지 않으므로, 진폭은 사용하는 쪽이 넘긴다(Web Audio의 `AnalyserNode` 등).',
      '미터만 쓰려면 `LevelMeter`(녹음 입력·읽어 준 음성의 크기). 기본값은 가로이고, `orientation="vertical"`로 세로가 된다.',
      '페이더는 `Modal.Slider`의 `orientation="vertical"`. 믹서 밖에서도 세로 슬라이더로 쓸 수 있다(아래가 최솟값).',
      '채널이 컨테이너에 다 들어가지 않으면 가로로 스크롤한다. 채널의 너비는 5.5rem. 이름이 다 들어가지 않으면 말줄임표로 자른다(읽어 줄 때는 이름 전체).',
      '팬은 글의 방향과 관계없이 왼쪽이 왼쪽.',
    ],
  },
  captions: {
    title: '자막 편집',
    intro: '`CaptionEditor`는 시간이 붙은 자막의 행(시작·종료·본문)을 목록에서 고친다. 받아쓰기나 동영상 생성에서 나온 자막을 손보는 데 쓴다. 컴포넌트는 값을 갖지 않는다. 바꾼 뒤의 배열을 `onCuesChange`로 알리므로, 사용하는 쪽이 `cues`를 갱신한다.',
    exampleTitle: '자막 고치기',
    exampleDescription: '시간과 본문을 고치면 아래의 WebVTT가 그 자리에서 바뀐다. 재생 위치 슬라이더를 움직이면 그 시간에 나와 있는 행에 표시가 붙는다.',
    notes: [
      '시간 입력란은 “1:23.4” 형태로 보여 준다. 입력한 글자는 포커스를 옮기거나 Enter를 누를 때 읽는다(“83.4”, “0:01:23.4”도 받는다). 읽을 수 없으면 원래 값으로 되돌린다. ↑와 ↓는 간격(`step`. 기본값 0.1초) 하나만큼 움직인다.',
      '종료가 시작보다 뒤가 아닌 행에는 오류 알림을 낸다. 앞 행과 겹치는 행에는 알림만 낸다(겹치는 자막은 형식상으로는 쓸 수 있다). 어느 쪽이든 컴포넌트는 값을 고치지 않는다. 고치는 것은 사람이다.',
      '행은 넘긴 순서 그대로 그린다. 시간으로 정렬하지 않는다(시작 시간을 입력하는 도중에 행이 움직이지 않도록). 정렬하려면 사용하는 쪽에서 `cues`를 정렬해서 넘긴다.',
      '`currentTime`을 넘기면 그 시간에 나와 있는 행에 표시가 붙는다(바탕과 테두리의 색이 바뀌고 번호가 굵어진다). “자막 추가”는 그 위치에, 시간 순서에 맞는 자리에 2초짜리 행을 만든다. 넘기지 않으면 마지막 행 뒤에 만든다.',
      '`onSeek`를 넘기면 행에 “여기로 이동”이 나온다. 행의 시작 시간이 오므로, 동영상의 `currentTime`에 넣는다.',
      '`duration`을 넘기면 시간을 그 안으로 맞춘다.',
      '추가하면 새 행의 본문으로, 삭제하면 다음 행의 본문으로 포커스가 옮겨 간다. 추가와 삭제는 읽어 준다.',
      '파일과 주고받기는 `parseCaptions(text)`와 `formatCaptions(cues, format)`. 읽는 쪽은 WebVTT와 SRT를 구분한다. 쓰는 쪽은 기본값이 WebVTT(`\'srt\'`로 SRT)이고, 시작이 빠른 순서로 늘어놓으며, 본문이 빈 행은 쓰지 않는다.',
      '쓴 WebVTT는 `VideoPlayer`의 `tracks`에 넘길 수 있다(`URL.createObjectURL(new Blob([vtt], { type: \'text/vtt\' }))`).',
      '좁은 컨테이너에서는 시간 2개를 한 줄에, 본문과 버튼을 그 아래에 둔다.',
    ],
  },
  keys: {
    timelineIntro: '타임라인은 Tab으로 “조작 띠 → 재생 위치 → 마커 → 클립” 순서로 옮겨 간다(조작 띠 안에서는 ← →로 옮긴다). 마커는 시간 순서. 클립은 위쪽 트랙부터 시간 순서. 선택한 클립 바로 뒤에 양 끝의 손잡이가 이어진다.',
    mixerIntro: '믹서는 Tab으로 채널마다 “팬 → 음량 → 음소거 → 솔로” 순서로 옮겨 간다. 손잡이는 →와 ↑로 간격 하나만큼 늘고, ←와 ↓로 줄어든다(Page Up / Page Down으로 크게, Home / End로 끝까지). 버튼은 Enter나 Space로 전환한다.',
    timelineCaption: '타임라인의 키 조작',
    timelineRows: [
      { key: 'Enter / Space', action: '클립을 선택한다 / 선택을 해제한다(마커에서는 눌렀음을 알린다)' },
      { key: 'Alt + ← / →', action: '클립이나 마커를 간격 하나만큼 옮긴다(클립은 옆 클립에 닿으면 건너뛴다)' },
      { key: 'Alt + ↑ / ↓', action: '위 / 아래 트랙(같은 그룹)의 가장 가까운 빈자리로 옮긴다' },
      { key: 'Delete / Backspace', action: '포커스가 있는 클립을 삭제한다(`onClipRemove`를 넘겼을 때)' },
      { key: '← / →', action: '양 끝의 손잡이와 재생 위치를 간격 하나만큼 움직인다(파형과 같다)' },
      { key: 'Esc', action: '끄는 도중에 취소한다' },
    ],
    title: '키보드',
    intro: '재생 위치와 범위의 손잡이 2개는 모두 브라우저의 슬라이더. Tab으로 “재생 위치 → 범위 시작 → 범위 끝” 순서로 옮겨 간다.',
    tableCaption: '파형의 키 조작',
    head: { key: '키', action: '동작' },
    rows: [
      { key: '← / →', action: '간격 하나만큼 뒤로 / 앞으로(↓ / ↑도 같다)' },
      { key: 'Page Down / Page Up', action: '크게 뒤로 / 앞으로(폭은 브라우저가 정한다)' },
      { key: 'Home / End', action: '처음 / 끝으로(범위의 손잡이는 다른 쪽 손잡이를 넘지 않는다)' },
    ],
  },
  choose: {
    title: '어느 것을 쓸까',
    tableCaption: '시간이나 범위를 다루는 컴포넌트의 구분',
    head: { part: '컴포넌트', when: '쓰는 상황' },
    rows: [
      { part: 'Waveform', when: '소리의 모양을 보면서 위치를 찾고 범위를 잘라 내는 곳(오디오 편집·받아쓰기 확인·클립 잘라 내기)' },
      { part: 'MediaTimeline', when: '여러 트랙에 소재를 늘어놓고 순서와 길이를 짜는 곳(동영상 편집·오디오 오버더빙·자막 배치)' },
      { part: 'Mixer', when: '여러 소리의 음량과 좌우를 정하는 곳(동영상의 소리 조정·음악 제작·스트리밍의 소리)' },
      { part: 'LevelMeter', when: '지금 소리의 크기를 보여 주는 곳(녹음 입력·마이크 확인)' },
      { part: 'CaptionEditor', when: '시간이 붙은 자막의 행을 고치는 곳(받아쓰기 손보기·동영상 자막 만들기)' },
      { part: 'AudioPlayer', when: '오디오를 듣기만 하는 곳(재생·음량·속도까지 한 벌)' },
      { part: 'RangeSlider', when: '소리의 모양이 필요 없고, 숫자의 범위를 고르는 곳(가격·나이)' },
    ],
  },
  codeCaption: '사용법',
  code: `import { Waveform, readAudioPeaks } from '@genelab/gassan';

const { peaks, duration } = await readAudioPeaks(file); // file은 고른 오디오 파일

<Waveform
  label="인터뷰 오디오"
  peaks={peaks}
  duration={duration}
  currentTime={time}
  onSeek={(next) => { audio.currentTime = next; setTime(next); }}
  selection={selection} // [시작, 끝](초)
  onSelectionChange={setSelection}
/>`,
  timelineCodeCaption: '타임라인 사용법',
  timelineCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="소개 동영상"
  tracks={tracks} // [{ id, title, clips: [{ id, title, start, duration }] }](초)
  duration={30}
  currentTime={time}
  onSeek={setTime}
  selectedId={selectedId}
  onSelect={setSelectedId}
  // 컴포넌트는 tracks를 고쳐 쓰지 않는다. 알림을 받아 사용하는 쪽이 다시 배치한다
  onClipChange={({ clip, trackId, start, duration }) => moveClip(clip.id, trackId, start, duration)}
  onClipSplit={({ clip, trackId, at }) => splitClip(clip.id, trackId, at)}
  onClipRemove={({ clip }) => removeClip(clip.id)}
/>`,
  markersCodeCaption: '마커 사용법',
  markersCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="소개 동영상"
  tracks={tracks}
  duration={30}
  currentTime={time}
  onSeek={setTime}
  markers={markers} // [{ id, time, title }](초)
  onMarkerSelect={(marker) => setTime(marker.time)}
  // 컴포넌트는 markers를 고쳐 쓰지 않는다. 알림을 받아 사용하는 쪽이 다시 만든다
  onMarkerChange={({ marker, time }) => moveMarker(marker.id, time)}
  onMarkerAdd={(time) => addMarker(time)} // 재생 위치의 초
/>`,
  mixerCodeCaption: '믹서 사용법',
  mixerCode: `import { Mixer, mixerGain } from '@genelab/gassan';

<Mixer
  label="믹서"
  channels={channels} // [{ id, title, volume, pan, muted, solo, level }]
  onChannelsChange={setChannels} // 바꾼 뒤의 배열이 온다
/>

// 소리에 적용한다(Web Audio의 예)
for (const channel of channels) {
  nodes[channel.id].gain.gain.value = mixerGain(channel, channels); // 음소거와 솔로를 반영한 음량
  nodes[channel.id].pan.pan.value = channel.pan ?? 0;
}`,
  captionsCodeCaption: '자막 편집 사용법',
  captionsCode: `import { CaptionEditor, formatCaptions, parseCaptions } from '@genelab/gassan';

// 받아쓰기 결과(WebVTT 또는 SRT)를 행의 배열로 바꾼다
const [cues, setCues] = useState(() => parseCaptions(transcript));

<CaptionEditor
  label="자막"
  cues={cues}
  onCuesChange={setCues} // 바꾼 뒤의 배열이 온다
  duration={video.duration}
  currentTime={time} // 이 시간에 나와 있는 행에 표시가 붙는다
  onSeek={(at) => (video.currentTime = at)}
/>

// 저장할 때
const vtt = formatCaptions(cues); // 'srt'를 넘기면 SRT`,
  a11yCaption: '파형·타임라인·믹서·자막 편집의 동작',
} satisfies typeof ja;
