import type ja from '../../ja/demos/captionEdit';

export default {
  label: '견본 자막',
  position: '재생 위치',
  seconds: '초',
  file: 'captions.vtt',
  lines: ['안녕하세요. gassan을 소개합니다.', '자막은 시간과 문장을 가진 행의 배열입니다.', '이 목록에서 시간과 문장을 고칠 수 있습니다.'],
  comments: {
    position: '견본에는 동영상이 없으므로 재생 위치는 슬라이더로 움직인다. 실제로는 동영상의 currentTime을 넘긴다',
    change: '바꾼 뒤의 배열이 온다. 컴포넌트는 값을 갖지 않는다',
    current: '지금의 재생 위치. 이 시간에 나와 있는 행에 표시가 붙고, “자막 추가”는 이 위치에 행을 만든다',
    seek: '행의 “여기로 이동”. 행의 시작 시간이 오므로 동영상의 currentTime에 넣는다',
    file: 'WebVTT로 바꾼다. Blob으로 만들어 URL을 만들면 VideoPlayer의 tracks에 넘길 수 있다',
  },
} satisfies typeof ja;
