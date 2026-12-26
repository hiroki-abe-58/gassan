import type ja from '../../ja/demos/layerPanelBasic';

export default {
  label: '레이어',
  flatAlt: '레이어를 겹친 이미지',
  names: {
    waves: '물결 무늬',
    swirl: '소용돌이 무늬',
    base: '배경',
  },
  comments: {
    layers: '맨 앞이 가장 앞쪽 레이어. 직접 만든 값(여기서는 겹칠 이미지 source)을 더한 타입이어도 된다',
    flatten: '보이는 레이어를 뒤쪽부터 차례로 겹쳐 한 장의 이미지로 만든다',
    change: '바꾼 뒤의 배열을 받는다(두 번째 인수로 무엇이 바뀌었는지 알 수 있다)',
  },
} satisfies typeof ja;
