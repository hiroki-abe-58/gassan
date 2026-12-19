import type ja from '../../ja/demos/virtualOrders';

export default {
  label: '주문 내역',
  first: '맨 처음으로',
  middle: '5000번째로',
  last: '맨 끝으로',
  order: '주문 #{0}',
  events: ['접수했습니다', '결제를 확인했습니다', '발송했습니다', '배송이 완료되었습니다'],
  range: '{0}건 중 {1}~{2}번째가 보인다',
  comments: {
    size: '높이는 미리 정한다(항목마다 다르면 위치로부터 높이를 돌려주는 함수를 넘긴다)',
  },
} satisfies typeof ja;
