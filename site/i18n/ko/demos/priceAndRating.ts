import type ja from '../../ja/demos/priceAndRating';

export default {
  plain: '보통의 가격',
  sale: '할인했을 때',
  monthly: '다른 통화와, 뒤에 덧붙이는 말',
  rating: '평점과 평가 수',
  small: '작은 별(목록의 카드용)',
  taxIncluded: '세금 포함',
  perMonth: '/ 월',
  comments: {
    compare: 'compareAt은 할인 전 금액. amount보다 클 때만 나타난다',
    locale: '자릿수 구분과 통화 기호는 문구의 언어와 currency로 정해진다',
    stars: '별과 숫자는 하나의 이미지. 스크린 리더는 “5점 중 4.2점 (평가 128개)”로 읽는다',
  },
} satisfies typeof ja;
