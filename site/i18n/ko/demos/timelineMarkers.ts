import type ja from '../../ja/demos/timelineMarkers';

export default {
  label: '소개 동영상',
  tracks: { video: '영상', voice: '내레이션' },
  clips: { opening: '오프닝', interview: '인터뷰', ending: '마무리', voice1: '해설 1', voice2: '해설 2' },
  names: { main: '본편', retake: '재촬영', ending: '마무리' },
  fresh: '마커',
  name: '이름',
  time: '시간',
  unit: '초',
  remove: '이 마커 삭제',
  pick: '마커를 누르면 재생 위치가 그곳으로 옮겨 가고, 이름과 시간을 고칠 수 있습니다.',
  comments: {
    select: '누른 마커가 온다. 여기서는 재생 위치를 그곳으로 옮기고 아래의 입력란을 연다',
    move: '컴포넌트는 markers를 고쳐 쓰지 않는다. 알림을 받아 시간을 다시 놓는다',
    add: '재생 위치의 초가 온다. 이름을 붙여 추가하고, 바로 고칠 수 있도록 입력란을 연다',
    fields: '같은 변경을 숫자로도 할 수 있게 한다(끄는 동작을 할 수 없는 사람을 위한 길. WCAG 2.5.7)',
    remove: '삭제하면 누른 버튼도 사라진다. 포커스를 아래의 안내 문구로 옮긴다',
  },
} satisfies typeof ja;
