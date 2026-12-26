import type ja from '../../ja/demos/mixerLive';

export default {
  label: '견본 믹서',
  channels: { bass: '베이스', pad: '패드', bell: '벨', master: '전체' },
  play: '소리 내기',
  stop: '정지',
  note: '“소리 내기”를 누르면 높이가 다른 세 가지 소리가 납니다. 음량에 주의하세요. 소리를 내기 전에도 손잡이와 버튼은 움직일 수 있습니다.',
  comments: {
    master: '전체 음량. 팬과 솔로는 넘기지 않으므로 그 조작은 나오지 않고, 다른 채널의 솔로로도 소리가 꺼지지 않는다',
    sides: '전체의 미터는 좌우 2개의 막대. 좌우로 나눠 각각의 진폭을 측정한다',
    chain: '소리 → 음량(gain) → 좌우(pan) → 측정하는 곳(meter) → 전체',
    apply: '값이 바뀔 때마다 소리에 적용한다. mixerGain은 음소거와 솔로를 반영한 음량을 돌려준다',
    meter: '소리가 나는 동안에는 그릴 때마다 지금의 진폭(0~1)을 읽는다',
    shown: '이름과 지금의 진폭을 더해서 넘긴다. 진폭을 넘긴 채널에 미터가 나온다',
    change: '바꾼 뒤의 배열이 온다. 컴포넌트는 값을 갖지 않는다',
  },
} satisfies typeof ja;
