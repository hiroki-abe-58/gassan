import type ja from '../ja/uiProduct';

export default {
  lead: 'Price, RatingStars, ProductCard, ProductGrid, RadioCards는 물건을 파는 화면을 위한 컴포넌트. 상품 목록, 상품 페이지, 요금제나 배송 방법을 고르는 칸처럼 가격과 선택지를 보여 주는 화면에서 쓴다.',
  price: {
    title: '가격과 평점',
    intro:
      '`Price`는 금액을, `RatingStars`는 평균 평점을 보여 준다. 둘 다 보여 주기만 하는 컴포넌트여서 누를 수 없다. 평점을 입력받는 칸에는 `Modal.Rating`을 쓴다.',
    exampleTitle: '가격과 별',
    exampleDescription: '할인 전 금액은 취소선을 그어 곁들인다. 스크린 리더에는 “현재 가격”과 “정가”로 구분해서 전한다.',
  },
  card: {
    title: '상품 카드와 그리드',
    intro:
      '`ProductCard`는 이미지·배지·이름·평점·가격을 한 장에 담는다. `ProductGrid`에 넣으면 컨테이너의 너비에 맞춰 2~4열로 늘어선다. 배지에는 `Badge`, 평점에는 `RatingStars`, 가격에는 `Price`를 넘긴다.',
    exampleTitle: '상품 그리드',
    exampleDescription: '카드의 어디를 눌러도 상품 페이지로 이동한다. 마지막 카드의 “장바구니에 담기”는 카드 안의 조작으로서 따로 누를 수 있다.',
  },
  tiles: {
    title: '카드 모양의 선택지',
    intro:
      '`RadioCards`는 하나만 고르는 선택지를 카드 모양으로 늘어놓는다. 배송 방법이나 요금제처럼 이름 외에 보충 설명이나 가격을 보여 주고 싶을 때는 카드 모양이, 색상이나 사이즈 같은 짧은 말에는 `variant="chip"`이 알맞다. 그룹의 이름은 `Modal.Fieldset`으로 붙인다.',
    exampleTitle: '배송 방법·색상·사이즈',
    exampleDescription: '카드의 어디를 눌러도 선택할 수 있다. 키로는 Tab으로 그룹에 들어가고, 화살표로 선택지를 옮겨 다닌다.',
  },
  seats: {
    title: '좌석 선택',
    intro: '`SeatMap`은 영화관·공연장·교통수단의 좌석을 배치 그대로 보여 주고 고르게 한다.',
    exampleTitle: '영화관 좌석을 4석까지 고른다',
    exampleDescription: '색의 차이는 요금 구분. 빗금이 그어진 좌석은 이미 예매된 좌석이다. 4석을 고른 뒤에 다른 좌석을 누르면, 선택할 수 있는 수의 상한을 알린다.',
    notes: [
      '행(`rows`)마다 좌석을 앞에서부터 차례로 늘어놓아 넘긴다. `null`은 통로이며, 자리만 차지한다. 좌석 안에 나오는 것은 번호(`label`)이고, 읽어 주는 내용은 행의 이름과 합쳐 “A열 3번”이 된다.',
      '선택한 좌석은 id의 배열(`value`). 합계 금액이나 선택한 좌석의 목록은 이 배열을 가지고 사용하는 쪽에서 만든다.',
      '이미 예매된 좌석(`taken`)은 지우지 않고 남긴다. 어디가 비어 있는지는 주변이 얼마나 찼는지와 함께 보는 것이기 때문이다. 키로도 옮겨 갈 수 있으며, 예매된 좌석이라고 읽어 준다.',
      '`max`는 선택할 수 있는 수의 상한. 상한에 이르렀을 때 다른 좌석을 누르면, 선택하지 않고 알린다. `max`가 1일 때는 누른 좌석으로 선택을 바꾼다.',
      '구분(`zones`)은 요금이나 등급의 차이. 좌석의 색과 범례에 나온다. 색에만 기대지 않도록, 가리키고 있는 좌석의 구분을 아래에 글자로 보여 주고, 읽어 주는 내용에도 넣는다.',
      '키로는 화살표로 옆 좌석으로(통로는 건너뛴다), Home과 End로 행의 양 끝으로, Ctrl + Home과 Ctrl + End로 표의 양 끝으로 옮기고, Space나 Enter로 선택하거나 해제한다. Tab이 멈추는 곳은 한 좌석뿐.',
      '넓은 표는 컨테이너 안에서 가로로 스크롤한다. 좌석을 줄이면 누를 수 없게 되므로 줄이지 않는다. 좌석의 크기는 `--g-seat-size`(기본값 2rem)로 바꿀 수 있다.',
      '고르는 동안 다른 사람이 좌석을 먼저 예매하는 일이 있다. 빈 좌석 정보를 다시 가져와 `taken`을 다시 넘기고, 선택해 둔 좌석이 예매되었으면 `value`에서 빼고 알리는 것은 사용하는 쪽의 책임이다. 좌석을 확보해 두는 시간에 제한이 있다면 `Countdown`과 함께 쓴다.',
    ],
    code: "import { SeatMap } from '@genelab/gassan';\n\n<SeatMap\n  label=\"좌석\"\n  front=\"스크린\"\n  rows={[\n    { label: 'A', seats: [{ id: 'A-1', label: '1' }, { id: 'A-2', label: '2', taken: true }, null, { id: 'A-3', label: '3' }] },\n  ]}\n  max={4}\n  value={seats}\n  onValueChange={setSeats}\n/>",
  },
  behavior: {
    title: '설계 방침',
    body: [
      '금액의 표기는 문구의 언어와 통화로 정해진다. 자릿수 구분, 통화 기호, 소수 자릿수를 직접 조립하지 않아도 된다.',
      '할인은 색이 아니라 굵기와 취소선으로 나타낸다. 취소선은 스크린 리더가 읽어 주지 않으므로, 어느 쪽이 지금 가격인지를 보이지 않는 텍스트로 구분해서 전한다.',
      '별은 전체가 하나의 이미지로 읽힌다. “5점 중 4.2점 (평가 128개)”처럼 만점, 평점, 평가 수를 한 문장으로 전한다.',
      '별을 채우는 폭은 평점의 비율로 정해진다. 4.2라면 별 5개 중 84%가 채워지며, 절반이나 4분의 1 단위로 반올림하지 않는다.',
      '상품 카드의 링크는 이름에만 둔다. 누를 수 있는 영역은 카드 전체로 넓혀 두었으므로 이미지나 가격을 눌러도 이동할 수 있다. Tab이 멈추는 곳은 카드 한 장에 하나.',
      '이미지는 화면에 가까워진 뒤에 불러온다. 비율(`ratio`)로 자리를 먼저 확보하므로, 불러올 때 배치가 움직이지 않는다.',
      '선택지 카드의 안쪽은 브라우저의 라디오 버튼. 화살표 키로 옮기기, 폼 제출, 필수 여부 확인은 브라우저가 그대로 처리한다.',
      '선택한 카드는 테두리의 굵기와 체크 표시로 나타낸다. 표시가 들어갈 자리는 처음부터 잡아 두므로, 선택해도 안의 글자는 움직이지 않는다.',
      '색 견본은 장식이며, 스크린 리더가 읽어 주지 않는다. 색의 이름은 반드시 `label`에 쓴다.',
      '라우터의 링크(Next.js의 `Link` 등)로 페이지를 이동할 때는 `ProductCard`의 `renderLink`로 그리는 방법을 넘긴다.',
    ],
  },
  codeCaption: '사용법',
  code: "import { Badge, Modal, Price, ProductCard, ProductGrid, RadioCards, RatingStars } from '@genelab/gassan';\n\n<ProductGrid aria-label=\"새로 들어온 상품\">\n  {products.map((product) => (\n    <ProductCard\n      key={product.id}\n      name={product.name}\n      href={`/products/${product.id}`}\n      image={{ src: product.image, alt: '' }}\n      badges={product.isNew ? <Badge tone=\"accent\">신상품</Badge> : undefined}\n      rating={<RatingStars value={product.rating} count={product.reviews} size=\"sm\" />}\n      price={<Price amount={product.price} compareAt={product.listPrice} note=\"세금 포함\" size=\"sm\" />}\n    />\n  ))}\n</ProductGrid>\n\n<Modal.Fieldset label=\"배송 방법\" required>\n  <RadioCards\n    name=\"shipping\"\n    value={shipping}\n    onValueChange={setShipping}\n    options={[\n      { value: 'standard', label: '일반 배송', description: '3~5일 안에 도착', end: '¥500' },\n      { value: 'express', label: '빠른 배송', description: '내일 오전에 도착', end: '¥900' },\n    ]}\n  />\n</Modal.Fieldset>",
  a11yCaption: '상품을 보여 주는 컴포넌트의 동작',
} satisfies typeof ja;
