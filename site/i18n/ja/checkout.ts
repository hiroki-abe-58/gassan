export default {
  lead: 'カート、注文の手続き、注文の詳細。ものを売るサイトの「買う」の 3 枚を、中身だけのページとして用意した。カートの中身、送料と割引の計算、決済、注文のデータは利用側に残し、ページは見せ方と操作、直す所の伝え方を受け持つ。外枠（ヘッダとフッタ）は、利用側が包む。',
  cart: {
    title: 'カート',
    intro:
      '商品の一覧と、金額（小計・送料・割引・合計）、注文の手続きへのボタンを積んだページ。数量を変えると `onQuantityChange`、「削除」を押すと `onRemove` が呼ばれる。済んだら `lines` を渡し直す。金額は、渡された `lines` から書く。失敗の文（`{ error }`）を返すと、その行に出し、数量は元に戻す。続けて押したときは、最後に頼んだ数の結果だけを受け取る。送料がまだ決まらないなら `shippingFee` を渡さない（合計には入れず、手続きで決まると書く）。`coupon` を渡すと、クーポンの欄が出る。割引の金額は `discounts` で渡す。',
    code: `import { CartPage } from '@genelab/gassan';

import { useCart } from './cart'; // カートの中身と、サーバーへの頼みごと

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
        onApply: (code) => cart.applyCoupon(code), // 使えなければ { error: '…' } を返す
        onRemove: () => cart.removeCoupon(),
      }}
      checkoutHref="/checkout"
      continueHref="/products"
    >
      5,000 円以上のご注文は送料無料です。
    </CartPage>
  );
}`,
  },
  checkout: {
    title: '注文の手続き',
    intro:
      '連絡先・お届け先・配送の方法・お支払いの方法を 1 枚で聞くページ。右（狭ければ下）に、注文の内容と金額を出し続ける。送るまでは欄を責めず、直す所があれば、上にまとめを出してフォーカスを移す。まとめの行を押すと、その欄（住所のような束なら、中の最初の直す所）へ移る。そろっていれば、値が `onSubmit` に届く。このページでは注文を確定しない。ボタンは「注文内容の確認へ進む」で、次に注文の最終確認（`OrderReviewPage`）を見せる。`savedAddresses` を渡すと、登録済みのお届け先から選べ、「新しいお届け先を入力する」を選んだときだけ欄が出る。',
    variants: { guest: '初めての注文', member: '登録済みのお届け先がある' },
    code: `import { CheckoutPage } from '@genelab/gassan';

import { lookupAddress, saveCheckout } from './api';

export function Checkout({ cart, navigate }) {
  return (
    <CheckoutPage
      items={cart.items}
      discounts={cart.discounts}
      lookupAddress={lookupAddress} // 郵便番号から住所を引く
      shippingMethods={[
        { value: 'standard', label: '通常配送', description: '3〜5 日でお届け', end: '¥550' },
        { value: 'express', label: 'お急ぎ便', description: '翌日にお届け', end: '¥990' },
      ]}
      paymentMethods={[
        { value: 'card', label: 'クレジットカード' },
        { value: 'cod', label: '代金引換', end: '手数料 ¥330' },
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
    title: '選んだ方法に合わせる',
    intro:
      '送料や手数料は、選んだ方法で変わる。`onValuesChange` でいまの値を受け取り、`shippingFee` と `fees` を渡し直す。配送の方法を選ぶまでは `shippingFee` を渡さない（合計には入れず、選ぶと決まると書く）。方法ごとの欄（お届けの時間帯、カードの番号を入れる決済会社の部品）は、その方法の `content` に置く。選んでいる間だけ、選択肢の下に出る。中の値は利用側が持つ。カードの番号は、このページでは受け取らない。',
    code: `const [values, setValues] = useState<CheckoutValues>();
const shipping = SHIPPING.find((method) => method.value === values?.shipping);

<CheckoutPage
  items={cart.items}
  onValuesChange={setValues}
  shippingFee={shipping?.fee}
  fees={values?.payment === 'cod' ? [{ label: '代引き手数料', amount: 330 }] : []}
  shippingMethods={SHIPPING.map((method) => ({
    value: method.value,
    label: method.label,
    end: <Price amount={method.fee} size="sm" />,
    // 選んでいる間だけ出る。値は自分で持つ
    content: method.value === 'standard' ? <DeliveryTime value={time} onValueChange={setTime} /> : undefined,
  }))}
  paymentMethods={[
    { value: 'card', label: 'クレジットカード', content: <CardElement /> }, // 決済会社の部品
    { value: 'cod', label: '代金引換' },
  ]}
  onSubmit={(next) => saveCheckout({ ...next, time })}
/>`,
  },
  order: {
    title: '注文の詳細',
    intro:
      '注文した後に見るページ。注文番号・注文日・状態と、商品・お届け先・お届けとお支払いの方法・金額を並べる（節の見出しと金額の書き方は、注文の最終確認と同じ）。`progress` を渡すと、どこまで進んだかを手順で示し、`shipment` を渡すと、配送業者と追跡番号を出す。見出しの下（`children`）に知らせを置けるので、`title` を替えれば、注文した直後の「ありがとうございます」のページにもなる。',
    variants: { shipped: '発送済みの注文', thanks: '注文した直後' },
    code: `import { Banner, Button, OrderDetailPage } from '@genelab/gassan';

export function Order({ order, justPlaced }) {
  return (
    <OrderDetailPage
      title={justPlaced ? 'ご注文ありがとうございます' : undefined}
      breadcrumbs={[{ label: 'ご注文の履歴', href: '/orders' }, { label: order.number }]}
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
      actions={<Button onAction={() => downloadReceipt(order.id)}>領収書をダウンロード</Button>}
    >
      {justPlaced ? <Banner tone="success">ご注文を受け付けました。確認のメールをお送りしました。</Banner> : null}
    </OrderDetailPage>
  );
}`,
  },
  samples: {
    colorAndSize: '{0}・{1}',
    lowStock: '残り 2 点',
    quantityLimit: 'この商品は、一度に 3 点までご注文いただけます。',
    cartNote: '5,000 円以上のご注文は送料無料です。見本では、クーポンコード「WELCOME10」が使えます。',
    couponLabel: 'クーポン（{0}）',
    couponInvalid: 'このクーポンコードは使えません。入力した文字を確かめてください。',
    shipping: { standard: '通常配送', standardText: '3〜5 日でお届け', free: '無料', express: 'お急ぎ便', expressText: '翌日にお届け', expressNote: 'お急ぎ便は、お届けの時間帯を選べません。' },
    time: { label: 'お届けの時間帯', any: '指定しない', morning: '午前中', afternoon: '14〜16 時', evening: '18〜20 時' },
    payment: { card: 'クレジットカード', cardNote: 'カードの番号は、次の画面で入力します。', cod: '代金引換', codFee: '代引き手数料', bank: '銀行振込', bankText: 'ただいまご利用いただけません' },
    saved: { home: '佐藤 あおい', homeAddress: '〒100-0005 東京都千代田区丸の内 1-1-1', homePhone: '090-1234-5678', office: '佐藤 あおい（勤務先）', officeAddress: '〒060-0001 北海道札幌市中央区北一条西 2-2', officePhone: '011-123-4567' },
    review: { deliveryTiming: 'ご注文の確定から 3〜5 日でお届け', paymentTiming: 'ご注文の確定のときにお支払い', cancellationPolicy: '届いてから 30 日以内なら、返品できます。返品の送料は、お客様のご負担です。' },
    order: {
      history: 'ご注文の履歴',
      shipped: '発送済み',
      accepted: '受付済み',
      steps: { accepted: 'ご注文の受付', preparing: '発送の準備', shipped: '発送', delivered: 'お届け' },
      carrier: 'Atlas 運輸',
      shippedDelivery: '明日のお届け予定',
      paid: 'お支払い済み',
      receipt: '領収書をダウンロード',
      receiptDone: '見本なので、領収書は出ません。',
      thanksTitle: 'ご注文を承りました',
      thanksText: 'ご注文ありがとうございます。確認のメールを {0} へお送りしました。',
    },
  },
  a11yCaption: '買うためのページの振る舞い',
};
