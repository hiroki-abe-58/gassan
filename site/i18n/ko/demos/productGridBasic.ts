import type ja from '../../ja/demos/productGridBasic';

export default {
  label: '새로 들어온 상품',
  brand: 'Atlas Wear',
  names: { tee: '코튼 티셔츠', tote: '캔버스 토트백', cap: '트윌 캡', mug: '도자기 머그컵' },
  badgeNew: '신상품',
  badgeSale: '세일',
  taxIncluded: '세금 포함',
  addToCart: '장바구니에 담기',
  added: '장바구니에 담았습니다',
  comments: {
    grid: 'ProductGrid는 이름이 있는 목록. 카드를 하나씩 항목으로 만든다',
    link: '링크는 이름에만 둔다. 누를 수 있는 영역은 카드 전체로 넓어진다',
    actions: 'actions의 조작은 링크의 누를 수 있는 영역보다 위에 놓여 누를 수 있다',
  },
} satisfies typeof ja;
