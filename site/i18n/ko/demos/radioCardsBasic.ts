import type ja from '../../ja/demos/radioCardsBasic';

export default {
  shipping: '배송 방법',
  standard: { label: '일반 배송', description: '3~5일 안에 도착', price: '¥500' },
  express: { label: '빠른 배송', description: '내일 오전에 도착', price: '¥900' },
  pickup: { label: '매장에서 받기', description: '이 지역에서는 받을 수 없습니다', price: '무료' },
  color: '색상',
  colors: { white: '화이트', navy: '네이비', beige: '베이지' },
  size: '사이즈',
  comments: {
    card: 'radio의 이름은 label뿐. description과 end는 설명으로 읽힌다',
    disabled: '선택할 수 없는 선택지는 disabled',
    chip: 'chip은 짧은 말을 가로로 늘어놓는다. 색 견본은 장식이며, 색의 이름은 label에 쓴다',
    soldOut: '재고가 없는 사이즈는 선택할 수 없고, 취소선이 붙는다',
  },
} satisfies typeof ja;
