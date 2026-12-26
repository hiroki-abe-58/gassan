import type ja from '../ja/checkout';

export default {
  lead: '購物車、結帳，以及訂單詳細資料。這是購物網站的「買商品」三個頁面，做成了只有內容的頁面。購物車的內容、運費與折扣的計算、付款、訂單資料都留給使用端自行處理，頁面只負責呈現方式與操作，以及告知需要修正的地方。外框（頁首與頁尾）由使用端包上。',
  cart: {
    title: '購物車',
    intro:
      '依序疊放商品清單、金額（小計、運費、折扣、總計）、前往結帳的按鈕的頁面。變更數量時會呼叫 `onQuantityChange`，按下「刪除」時會呼叫 `onRemove`。處理完成後，重新傳入 `lines`。金額依傳入的 `lines` 計算並顯示。回傳失敗的訊息（`{ error }`）時，會顯示在該商品的那一列，數量則恢復原值。連續按下時，只會採用最後一次要求的數量的結果。運費尚未確定時，不要傳入 `shippingFee`（不計入總計，並註明於結帳時確定）。傳入 `coupon` 後，會顯示優惠碼欄位。折扣金額以 `discounts` 傳入。',
    code: `import { CartPage } from '@genelab/gassan';

import { useCart } from './cart'; // 購物車的內容，以及對伺服器的請求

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
        onApply: (code) => cart.applyCoupon(code), // 無法使用時回傳 { error: '…' }
        onRemove: () => cart.removeCoupon(),
      }}
      checkoutHref="/checkout"
      continueHref="/products"
    >
      訂單滿 5,000 日圓免運費。
    </CartPage>
  );
}`,
  },
  checkout: {
    title: '結帳',
    intro:
      '在同一頁詢問聯絡方式、收件地址、配送方式與付款方式的頁面。右側（容器較窄時在下方）會持續顯示訂單內容與金額。送出之前不會對欄位提示錯誤；有需要修正的地方時，會在上方顯示摘要並把焦點移過去。按下摘要中的項目，就會移到該欄位（如果是地址這類群組，則移到其中第一個需要修正的地方）。全部填妥後，值會傳到 `onSubmit`。訂單不會在這個頁面送出。按鈕是「前往確認訂單」，接著顯示訂單的最終確認（`OrderReviewPage`）。傳入 `savedAddresses` 後，可以從已儲存的收件地址中選擇，只有選了「填寫新的收件地址」時才會顯示欄位。',
    variants: { guest: '第一次訂購', member: '有已儲存的收件地址' },
    code: `import { CheckoutPage } from '@genelab/gassan';

import { lookupAddress, saveCheckout } from './api';

export function Checkout({ cart, navigate }) {
  return (
    <CheckoutPage
      items={cart.items}
      discounts={cart.discounts}
      lookupAddress={lookupAddress} // 依郵遞區號查詢地址
      shippingMethods={[
        { value: 'standard', label: '一般配送', description: '3〜5 天送達', end: '¥550' },
        { value: 'express', label: '快速配送', description: '隔天送達', end: '¥990' },
      ]}
      paymentMethods={[
        { value: 'card', label: '信用卡' },
        { value: 'cod', label: '貨到付款', end: '手續費 ¥330' },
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
    title: '配合所選的方式',
    intro:
      '運費與手續費會隨所選的方式而改變。以 `onValuesChange` 接收目前的值，再重新傳入 `shippingFee` 與 `fees`。選擇配送方式之前，不要傳入 `shippingFee`（不計入總計，並註明選擇配送方式後確定）。各方式專屬的欄位（配送時段、金流服務商提供的卡號輸入元件）放在該方式的 `content` 中。只有在選取該方式期間，才會顯示在選項下方。其中的值由使用端自行保存。這個頁面不會接收卡號。',
    code: `const [values, setValues] = useState<CheckoutValues>();
const shipping = SHIPPING.find((method) => method.value === values?.shipping);

<CheckoutPage
  items={cart.items}
  onValuesChange={setValues}
  shippingFee={shipping?.fee}
  fees={values?.payment === 'cod' ? [{ label: '貨到付款手續費', amount: 330 }] : []}
  shippingMethods={SHIPPING.map((method) => ({
    value: method.value,
    label: method.label,
    end: <Price amount={method.fee} size="sm" />,
    // 只在選取期間顯示。值由自己保存
    content: method.value === 'standard' ? <DeliveryTime value={time} onValueChange={setTime} /> : undefined,
  }))}
  paymentMethods={[
    { value: 'card', label: '信用卡', content: <CardElement /> }, // 金流服務商的元件
    { value: 'cod', label: '貨到付款' },
  ]}
  onSubmit={(next) => saveCheckout({ ...next, time })}
/>`,
  },
  order: {
    title: '訂單詳細資料',
    intro:
      '下單之後檢視的頁面。列出訂單編號、訂購日期、狀態，以及商品、收件地址、配送與付款方式、金額（章節標題與金額的寫法，與訂單的最終確認相同）。傳入 `progress` 後，會以步驟顯示目前進行到哪裡；傳入 `shipment` 後，會顯示物流業者與貨件追蹤號碼。標題下方（`children`）可以放置通知，所以只要換掉 `title`，也能當作剛下單後的「感謝您的訂購」頁面。',
    variants: { shipped: '已出貨的訂單', thanks: '剛下單之後' },
    code: `import { Banner, Button, OrderDetailPage } from '@genelab/gassan';

export function Order({ order, justPlaced }) {
  return (
    <OrderDetailPage
      title={justPlaced ? '感謝您的訂購' : undefined}
      breadcrumbs={[{ label: '訂單紀錄', href: '/orders' }, { label: order.number }]}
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
      actions={<Button onAction={() => downloadReceipt(order.id)}>下載收據</Button>}
    >
      {justPlaced ? <Banner tone="success">已收到您的訂單。確認信已寄出。</Banner> : null}
    </OrderDetailPage>
  );
}`,
  },
  samples: {
    colorAndSize: '{0}、{1}',
    lowStock: '只剩 2 件',
    quantityLimit: '這項商品一次最多可訂購 3 件。',
    cartNote: '訂單滿 5,000 日圓免運費。在本範例中，可以使用優惠碼「WELCOME10」。',
    couponLabel: '優惠碼（{0}）',
    couponInvalid: '這個優惠碼無法使用。請確認輸入的內容。',
    shipping: { standard: '一般配送', standardText: '3〜5 天送達', free: '免費', express: '快速配送', expressText: '隔天送達', expressNote: '快速配送無法選擇配送時段。' },
    time: { label: '配送時段', any: '不指定', morning: '上午', afternoon: '14〜16 時', evening: '18〜20 時' },
    payment: { card: '信用卡', cardNote: '卡號將在下一個畫面輸入。', cod: '貨到付款', codFee: '貨到付款手續費', bank: '銀行轉帳', bankText: '目前無法使用' },
    saved: { home: '佐藤葵', homeAddress: '〒100-0005 東京都千代田區丸之內 1-1-1', homePhone: '090-1234-5678', office: '佐藤葵（公司）', officeAddress: '〒060-0001 北海道札幌市中央區北一條西 2-2', officePhone: '011-123-4567' },
    review: { deliveryTiming: '送出訂單後 3〜5 天送達', paymentTiming: '送出訂單時付款', cancellationPolicy: '收到商品後 30 天內可以退貨。退貨運費由顧客負擔。' },
    order: {
      history: '訂單紀錄',
      shipped: '已出貨',
      accepted: '已受理',
      steps: { accepted: '受理訂單', preparing: '準備出貨', shipped: '出貨', delivered: '送達' },
      carrier: 'Atlas 物流',
      shippedDelivery: '預計明天送達',
      paid: '已付款',
      receipt: '下載收據',
      receiptDone: '這是範例，不會產生收據。',
      thanksTitle: '感謝您的訂購',
      thanksText: '已收到您的訂單。確認信已寄到 {0}。',
    },
  },
  a11yCaption: '購買流程頁面的行為',
} satisfies typeof ja;
