import type ja from '../ja/shop';

export default {
  lead: '상품 목록과 상품 상세. 물건을 파는 사이트의 “찾기”와 “고르기” 두 장을, 내용만 있는 페이지로 준비했다. 상품 데이터, 필터링과 정렬 계산, 장바구니는 사용하는 쪽에 남겨 두고, 페이지는 보여 주는 방식과 조작을 맡는다. 바깥 틀(헤더와 푸터)은 사용하는 쪽에서 감싼다.',
  list: {
    title: '상품 목록',
    intro:
      '필터·상품 수·정렬·상품 그리드·페이지 이동을 쌓은 페이지. 현재 조건은 `query`(필터·정렬·페이지)로 넘기고, 바뀌면 `onQueryChange`로 전달된다. 받은 조건으로 상품을 다시 가져와서 `products`(현재 페이지의 몫)와 `total`(조건에 맞는 수)을 다시 넘긴다. 필터는 컨테이너가 넓으면 왼쪽 열에, 좁으면 “필터” 버튼으로 여는 패널에 나타난다. 조건을 바꾸면 1페이지로 돌아간다. 다시 가져오는 동안에는 `loading`을 넘긴다.',
    code: `import { useState } from 'react';
import { ProductListPage, type ProductListQuery } from '@genelab/gassan';

import { useProducts } from './api'; // 조건에 맞는 상품을 가져온다

const SORTS = [
  { value: 'recommended', label: '추천순' },
  { value: 'price-asc', label: '낮은 가격순' },
  { value: 'rating', label: '평점 높은순' },
];

export function Shirts() {
  const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: 'recommended', page: 1 });
  const { products, total, pageCount, facets, loading } = useProducts('shirts', query);

  return (
    <ProductListPage
      title="셔츠"
      breadcrumbs={[{ label: '홈', href: '/' }, { label: '셔츠' }]}
      products={products}
      total={total}
      pageCount={pageCount}
      facets={facets}
      sortOptions={SORTS}
      query={query}
      onQueryChange={setQuery}
      loading={loading}
      priceNote="세금 포함"
    />
  );
}`,
  },
  detail: {
    title: '상품 상세',
    intro:
      '사진·이름·평점·가격·옵션·수량·“장바구니에 담기”와, 그 아래의 상품 설명·사양·리뷰·관련 상품을 쌓은 페이지. 사진은 누르면 크게 볼 수 있다. 색상이나 사이즈(`options`)는 모두 선택해야 장바구니에 담을 수 있으며, 선택하지 않고 누르면 선택하지 않은 그룹에 오류를 보여 준다. `onAddToCart`에는 선택한 옵션과 수량이 전달된다. 실패했다는 문장(`{ error }`)을 돌려주면 버튼 아래에 보여 준다. 성공하면 “장바구니에 담았습니다”라고 알리고, 페이지는 이동하지 않는다. 상품 설명·사양·리뷰·관련 상품은 넘긴 것만 나타난다.',
    code: `import { ProductDetailPage } from '@genelab/gassan';

import { addToCart } from './api';

export function Product({ product }) {
  return (
    <ProductDetailPage
      name={product.name}
      breadcrumbs={[{ label: '홈', href: '/' }, { label: '셔츠', href: '/shirts' }, { label: product.name }]}
      images={product.images}
      rating={{ value: product.rating, count: product.reviewCount }}
      price={product.price}
      compareAt={product.listPrice}
      priceNote="세금 포함"
      options={[
        { id: 'color', label: '색상', options: product.colors },
        { id: 'size', label: '사이즈', options: product.sizes },
      ]}
      stock={product.stock}
      onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
      cartHref="/cart"
      description={product.description}
      specs={product.specs}
      reviews={product.reviews}
      reviewsHref={\`/products/\${product.id}/reviews\`}
      related={product.related}
    />
  );
}`,
  },
  variants: {
    title: '선택한 옵션에 맞추기',
    intro:
      '색상에 따라 사진이 다르거나 사이즈에 따라 재고가 다른 상품에서는, `onOptionsChange`로 선택한 옵션을 받아서 `images`·`price`·`stock`과 선택지의 `disabled`를 다시 넘긴다. 사진 묶음이 바뀌면 첫 장부터 다시 보여 준다. 재고가 없는(`stock="out"`) 동안에는 버튼이 누를 수 없는 상태로 남고, 그 이유로 재고 상태를 읽어 준다.',
    code: `const [chosen, setChosen] = useState({});
const variant = findVariant(product, chosen); // 선택한 색상과 사이즈의 조합

<ProductDetailPage
  name={product.name}
  images={imagesOf(product, chosen.color)}
  price={variant?.price ?? product.price}
  stock={variant?.stock}
  options={[
    { id: 'color', label: '색상', options: product.colors },
    // 선택한 색상에 없는 사이즈는 선택할 수 없게 한다
    { id: 'size', label: '사이즈', options: product.sizes.map((size) => ({ ...size, disabled: !hasVariant(product, chosen.color, size.value) })) },
  ]}
  onOptionsChange={setChosen}
  onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
/>`,
  },
  samples: {
    home: '홈',
    allProducts: '전체 상품',
    listDescription: '매일 입고 쓰기 좋은 기본 옷과 잡화.',
    brand: 'Atlas Wear',
    taxIncluded: '세금 포함',
    nameWithColor: '{0} ({1})',
    facets: { category: '카테고리', color: '색상', price: '가격' },
    categories: { tops: '상의', goods: '잡화', tableware: '식기' },
    colors: { white: '화이트', navy: '네이비', beige: '베이지' },
    prices: { low: '3,000엔 미만', middle: '3,000~6,000엔', high: '6,000엔 이상' },
    sorts: { recommended: '추천순', priceAsc: '낮은 가격순', priceDesc: '높은 가격순', rating: '평점 높은순' },
    badges: { new: '신상품', sale: '세일' },
    products: {
      shirt: '리넨 셔츠',
      tee: '코튼 티셔츠',
      cap: '트윌 캡',
      tote: '캔버스 토트백',
      mug: '도자기 머그컵',
      socks: '골지 양말',
    },
    detail: {
      optionColor: '색상',
      optionSize: '사이즈',
      alts: { front: '{0} 셔츠의 앞면', back: '{0} 셔츠의 뒷면', collar: '{0} 셔츠의 깃과 단추' },
      description:
        '빨수록 부드러워지는 프랑스산 리넨 셔츠입니다. 바람이 잘 통해서 여름에는 한 장만으로, 봄과 가을에는 겉옷처럼 걸쳐 입을 수 있습니다. 품이 넉넉해서 어깨를 편하게 움직일 수 있습니다.',
      specs: [
        { term: '소재', details: '리넨 100%' },
        { term: '제조국', details: '일본' },
        { term: '세탁 방법', details: '세탁기로 빨 수 있습니다(세탁망 사용)' },
        { term: '총장', details: 'S 68 cm·M 71 cm·L 74 cm' },
      ],
      note: '5,000엔 이상 주문하시면 배송비가 무료입니다. 받으신 날부터 30일 이내라면 반품할 수 있습니다.',
      limit: '한 번에 담을 수 있는 수량은 3개까지입니다. 수량을 줄여 주세요.',
      reviews: [
        { author: '민지', title: '여름에는 이것만 입어요', body: '가볍고, 땀이 나도 몸에 달라붙지 않아요.\n세탁기로 빨아도 모양이 흐트러지지 않았습니다.' },
        { author: '준호', title: '조금 큰 편', body: '평소에는 M을 입는데 S가 딱 맞았습니다. 원단은 아주 좋아요.' },
        { author: '서연', title: '색이 예뻐요', body: '네이비를 샀습니다. 사진 그대로 깊은 색이에요.' },
      ],
    },
  },
  a11yCaption: '상품을 보여 주는 페이지의 동작',
} satisfies typeof ja;
