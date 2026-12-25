import type ja from '../../ja/demos/timelineEdit';

export default {
  label: '소개 동영상',
  tracks: { video: '영상', voice: '내레이션', music: '음악' },
  clips: { opening: '오프닝', interview: '인터뷰', ending: '마무리', voice1: '해설 1', voice2: '해설 2', bgm: 'BGM' },
  start: '시작',
  length: '길이',
  unit: '초',
  pick: '클립을 선택하면 시작과 길이를 숫자로 바꿀 수 있습니다. 음악 트랙은 잠가 두었습니다.',
  comments: {
    group: '트랙의 그룹. 클립은 같은 그룹의 트랙 사이에서만 옮길 수 있다(영상 클립은 소리 트랙으로 옮겨 가지 않는다)',
    locked: '잠근 트랙. 선택할 수는 있지만 옮길 수 없다',
    peaks: '클립 안에 그리는 파형(소리의 봉우리. 0~1). 여기에서는 식으로 만들었다. 실제 소리에서는 readAudioPeaks로 만들 수 있다. 봉우리는 클립의 지금 길이에 맞춰 펼친다',
    remove: '선택한 클립을 삭제한다(“클립 삭제” 버튼이나 클립 위에서 Delete). 되돌리는 길은 사용하는 쪽에서 마련한다',
    place: '컴포넌트는 tracks를 고쳐 쓰지 않는다. 알림을 받아 클립을 다시 배치한다(다른 트랙으로 옮겨 가기도 한다)',
    split: '선택한 클립을 재생 위치에서 둘로 나눈다. 뒤쪽 절반에는 새 id를 매긴다',
    bounds: '숫자 입력란의 하한과 상한. 앞 클립의 끝부터 다음 클립의 시작까지',
    fields: '같은 변경을 숫자로도 할 수 있게 한다(끄는 동작을 할 수 없는 사람을 위한 길. WCAG 2.5.7)',
  },
} satisfies typeof ja;
