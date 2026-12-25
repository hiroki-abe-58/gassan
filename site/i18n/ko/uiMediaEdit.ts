import type ja from '../ja/uiMediaEdit';

export default {
  lead: '오디오와 동영상을 편집하는 화면을 위한 컴포넌트. 파형과 범위 선택. 컴포넌트는 소리를 내지 않는다. 봉우리의 배열과 시간을 받아 그리고, 움직인 위치와 범위를 알릴 뿐이다. 소리 내기·잘라 내기·저장은 사용하는 쪽의 몫이다.',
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
  keys: {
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
  a11yCaption: '파형의 동작',
} satisfies typeof ja;
