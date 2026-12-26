import type ja from '../ja/checkout';

export default {
  lead: '장바구니, 주문 절차, 주문 상세. 물건을 파는 사이트의 “사기” 세 장을, 내용만 있는 페이지로 준비했다. 장바구니 내용, 배송비와 할인 계산, 결제, 주문 데이터는 사용하는 쪽에 남겨 두고, 페이지는 보여 주는 방식과 조작, 고칠 곳을 알리는 방법을 맡는다. 바깥 틀(헤더와 푸터)은 사용하는 쪽에서 감싼다.',
  cart: {
    title: '장바구니',
    intro:
      '상품 목록과 금액(상품 금액·배송비·할인·합계), 주문 절차로 가는 버튼을 쌓은 페이지. 수량을 바꾸면 `onQuantityChange`가, “삭제”를 누르면 `onRemove`가 호출된다. 끝나면 `lines`를 다시 넘긴다. 금액은 넘겨받은 `lines`를 바탕으로 적는다. 실패했다는 문장(`{ error }`)을 돌려주면 그 행에 보여 주고, 수량은 원래대로 되돌린다. 연달아 눌렀을 때는 마지막에 요청한 수량의 결과만 받는다. 배송비가 아직 정해지지 않았다면 `shippingFee`를 넘기지 않는다(합계에는 넣지 않고, 주문 절차에서 결정된다고 적는다). `coupon`을 넘기면 쿠폰 입력란이 나타난다. 할인 금액은 `discounts`로 넘긴다.',
    code: `import { CartPage } from '@genelab/gassan';

import { useCart } from './cart'; // 장바구니 내용과 서버에 보내는 요청

export function Cart() {
  const cart = useCart();

  return (
    <CartPage
      lines={cart.lines}
      onQuantityChange={(id, quantity) => cart.setQuantity(id, quantity)}
      onRemove={(id) => cart.remove(id)}
      discounts={cart.discounts}
      coupon={{
        applied: cart.couponCode,
        onApply: (code) => cart.applyCoupon(code), // 쓸 수 없으면 { error: '…' }를 돌려준다
        onRemove: () => cart.removeCoupon(),
      }}
      checkoutHref="/checkout"
      continueHref="/products"
    >
      5,000엔 이상 주문하시면 배송비가 무료입니다.
    </CartPage>
  );
}`,
  },
  checkout: {
    title: '주문 절차',
    intro:
      '연락처·배송지·배송 방법·결제 방법을 한 장에서 묻는 페이지. 오른쪽(좁으면 아래)에 주문 내용과 금액을 계속 보여 준다. 제출하기 전까지는 입력란을 오류로 다그치지 않고, 고칠 곳이 있으면 위에 요약을 보여 주고 포커스를 옮긴다. 요약의 행을 누르면 그 입력란(주소 같은 묶음이라면 그 안에서 처음으로 고칠 곳)으로 이동한다. 다 갖춰졌으면 값이 `onSubmit`으로 전달된다. 이 페이지에서는 주문을 확정하지 않는다. 버튼은 “주문 내용 확인으로 이동”이고, 다음에 주문 최종 확인(`OrderReviewPage`)을 보여 준다. `savedAddresses`를 넘기면 등록된 배송지 중에서 고를 수 있고, “새 배송지 입력”을 선택했을 때만 입력란이 나타난다.',
    variants: { guest: '첫 주문', member: '등록된 배송지가 있을 때' },
    code: `import { CheckoutPage } from '@genelab/gassan';

import { lookupAddress, saveCheckout } from './api';

export function Checkout({ cart, navigate }) {
  return (
    <CheckoutPage
      items={cart.items}
      discounts={cart.discounts}
      lookupAddress={lookupAddress} // 우편번호로 주소를 찾는다
      shippingMethods={[
        { value: 'standard', label: '일반 배송', description: '3~5일 안에 도착', end: '¥550' },
        { value: 'express', label: '빠른 배송', description: '다음 날 도착', end: '¥990' },
      ]}
      paymentMethods={[
        { value: 'card', label: '신용카드' },
        { value: 'cod', label: '수령 시 결제', end: '수수료 ¥330' },
      ]}
      onSubmit={async (values) => {
        const result = await saveCheckout(values);
        if (result.error) return { error: result.error };
        navigate('/checkout/review');
      }}
      cartHref="/cart"
    />
  );
}`,
  },
  methods: {
    title: '선택한 방법에 맞추기',
    intro:
      '배송비와 수수료는 선택한 방법에 따라 달라진다. `onValuesChange`로 현재 값을 받아서 `shippingFee`와 `fees`를 다시 넘긴다. 배송 방법을 선택하기 전까지는 `shippingFee`를 넘기지 않는다(합계에는 넣지 않고, 선택하면 결정된다고 적는다). 방법별 입력란(배송 시간대, 카드 번호를 입력하는 결제 대행사의 컴포넌트)은 그 방법의 `content`에 둔다. 선택한 동안에만 선택지 아래에 나타난다. 그 안의 값은 사용하는 쪽이 갖는다. 카드 번호는 이 페이지에서 받지 않는다.',
    code: `const [values, setValues] = useState<CheckoutValues>();
const shipping = SHIPPING.find((method) => method.value === values?.shipping);

<CheckoutPage
  items={cart.items}
  onValuesChange={setValues}
  shippingFee={shipping?.fee}
  fees={values?.payment === 'cod' ? [{ label: '수령 시 결제 수수료', amount: 330 }] : []}
  shippingMethods={SHIPPING.map((method) => ({
    value: method.value,
    label: method.label,
    end: <Price amount={method.fee} size="sm" />,
    // 선택한 동안에만 나타난다. 값은 직접 갖는다
    content: method.value === 'standard' ? <DeliveryTime value={time} onValueChange={setTime} /> : undefined,
  }))}
  paymentMethods={[
    { value: 'card', label: '신용카드', content: <CardElement /> }, // 결제 대행사의 컴포넌트
    { value: 'cod', label: '수령 시 결제' },
  ]}
  onSubmit={(next) => saveCheckout({ ...next, time })}
/>`,
  },
  order: {
    title: '주문 상세',
    intro:
      '주문한 뒤에 보는 페이지. 주문 번호·주문일·상태와, 상품·배송지·배송 및 결제 방법·금액을 늘어놓는다(절의 제목과 금액을 적는 방식은 주문 최종 확인과 같다). `progress`를 넘기면 어디까지 진행됐는지를 단계로 보여 주고, `shipment`를 넘기면 택배사와 운송장 번호를 보여 준다. 제목 아래(`children`)에 알림을 둘 수 있으므로, `title`을 바꾸면 주문 직후의 “감사합니다” 페이지로도 쓸 수 있다.',
    variants: { shipped: '발송 완료된 주문', thanks: '주문 직후' },
    code: `import { Banner, Button, OrderDetailPage } from '@genelab/gassan';

export function Order({ order, justPlaced }) {
  return (
    <OrderDetailPage
      title={justPlaced ? '주문해 주셔서 감사합니다' : undefined}
      breadcrumbs={[{ label: '주문 내역', href: '/orders' }, { label: order.number }]}
      orderNumber={order.number}
      placedAt={order.placedAt}
      status={{ label: order.statusLabel, tone: order.shipped ? 'info' : 'neutral' }}
      progress={{ steps: STEPS, current: order.step }}
      shipment={order.shipment}
      items={order.items}
      shippingFee={order.shippingFee}
      discounts={order.discounts}
      shippingAddress={order.addressLines}
      delivery={order.delivery}
      payment={order.payment}
      actions={<Button onAction={() => downloadReceipt(order.id)}>영수증 다운로드</Button>}
    >
      {justPlaced ? <Banner tone="success">주문이 접수되었습니다. 확인 메일을 보내 드렸습니다.</Banner> : null}
    </OrderDetailPage>
  );
}`,
  },
  samples: {
    colorAndSize: '{0}·{1}',
    lowStock: '2개 남음',
    quantityLimit: '이 상품은 한 번에 3개까지 주문하실 수 있습니다.',
    cartNote: '5,000엔 이상 주문하시면 배송비가 무료입니다. 견본에서는 쿠폰 코드 “WELCOME10”을 쓸 수 있습니다.',
    couponLabel: '쿠폰({0})',
    couponInvalid: '이 쿠폰 코드는 사용할 수 없습니다. 입력한 문자를 확인해 주세요.',
    shipping: { standard: '일반 배송', standardText: '3~5일 안에 도착', free: '무료', express: '빠른 배송', expressText: '다음 날 도착', expressNote: '빠른 배송은 배송 시간대를 선택할 수 없습니다.' },
    time: { label: '배송 시간대', any: '지정 안 함', morning: '오전', afternoon: '14~16시', evening: '18~20시' },
    payment: { card: '신용카드', cardNote: '카드 번호는 다음 화면에서 입력합니다.', cod: '수령 시 결제', codFee: '수령 시 결제 수수료', bank: '은행 이체', bankText: '지금은 이용하실 수 없습니다' },
    saved: { home: '사토 아오이', homeAddress: '〒100-0005 도쿄도 지요다구 마루노우치 1-1-1', homePhone: '090-1234-5678', office: '사토 아오이(직장)', officeAddress: '〒060-0001 홋카이도 삿포로시 주오구 기타이치조니시 2-2', officePhone: '011-123-4567' },
    review: { deliveryTiming: '주문 확정 후 3~5일 안에 도착', paymentTiming: '주문을 확정할 때 결제', cancellationPolicy: '받으신 날부터 30일 이내라면 반품할 수 있습니다. 반품 배송비는 고객 부담입니다.' },
    order: {
      history: '주문 내역',
      shipped: '발송 완료',
      accepted: '접수 완료',
      steps: { accepted: '주문 접수', preparing: '발송 준비', shipped: '발송', delivered: '배송 완료' },
      carrier: 'Atlas 운수',
      shippedDelivery: '내일 도착 예정',
      paid: '결제 완료',
      receipt: '영수증 다운로드',
      receiptDone: '견본이므로 영수증은 나오지 않습니다.',
      thanksTitle: '주문해 주셔서 감사합니다',
      thanksText: '주문이 접수되었습니다. 확인 메일을 {0} 주소로 보내 드렸습니다.',
    },
  },
  a11yCaption: '구매를 위한 페이지의 동작',
} satisfies typeof ja;
