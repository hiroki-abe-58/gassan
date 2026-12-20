import type ja from '../ja/checkout';

export default {
  lead: '购物车、填写订单、订单详情。销售类网站里“买”的这三个页面，做成了只有内容的页面。购物车的内容、运费与优惠的计算、支付、订单的数据都留给应用自己处理，页面只负责呈现方式和操作，以及如何告知需要修改的地方。外框（页眉和页脚）由应用自己来包裹。',
  cart: {
    title: '购物车',
    intro:
      '由商品列表、金额（小计、运费、优惠、合计）和前往结算的按钮叠放而成的页面。更改数量时会调用 `onQuantityChange`，按下“删除”时会调用 `onRemove`。处理完成后重新传入 `lines`。金额根据传入的 `lines` 显示。返回失败的文字（`{ error }`）时，会显示在那一行上，数量恢复原样。连续按下时，只采用最后一次所请求数量的结果。运费还没确定时，不要传入 `shippingFee`（不计入合计，并注明在结算时确定）。传入 `coupon` 后，会显示优惠码的输入框。优惠的金额通过 `discounts` 传入。',
    code: `import { CartPage } from '@genelab/gassan';

import { useCart } from './cart'; // 购物车的内容，以及对服务器的请求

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
        onApply: (code) => cart.applyCoupon(code), // 不能使用时返回 { error: '…' }
        onRemove: () => cart.removeCoupon(),
      }}
      checkoutHref="/checkout"
      continueHref="/products"
    >
      订单满 5,000 日元免运费。
    </CartPage>
  );
}`,
  },
  checkout: {
    title: '填写订单',
    intro:
      '在一个页面上询问联系方式、收货地址、配送方式和支付方式的页面。右侧（较窄时在下方）始终显示订单内容和金额。在提交之前不会对输入项报错；如果有需要修改的地方，会在上方显示汇总并把焦点移过去。按下汇总中的某一行，会移到对应的输入项（如果是地址这样的一组，则移到其中第一个需要修改的地方）。全部填好后，值会传给 `onSubmit`。这个页面不会提交订单。按钮是“前往确认订单”，接下来显示订单的最终确认（`OrderReviewPage`）。传入 `savedAddresses` 后，可以从已保存的收货地址中选择，只有选了“填写新的收货地址”时才会显示输入项。',
    variants: { guest: '首次下单', member: '有已保存的收货地址' },
    code: `import { CheckoutPage } from '@genelab/gassan';

import { lookupAddress, saveCheckout } from './api';

export function Checkout({ cart, navigate }) {
  return (
    <CheckoutPage
      items={cart.items}
      discounts={cart.discounts}
      lookupAddress={lookupAddress} // 根据邮政编码查询地址
      shippingMethods={[
        { value: 'standard', label: '普通配送', description: '3〜5 天送达', end: '¥550' },
        { value: 'express', label: '加急配送', description: '次日送达', end: '¥990' },
      ]}
      paymentMethods={[
        { value: 'card', label: '信用卡' },
        { value: 'cod', label: '货到付款', end: '手续费 ¥330' },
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
    title: '配合所选的方式',
    intro:
      '运费和手续费会随所选的方式而变。通过 `onValuesChange` 接收当前的值，再重新传入 `shippingFee` 和 `fees`。选择配送方式之前，不要传入 `shippingFee`（不计入合计，并注明选择后确定）。各种方式各自的输入项（送达时间段、支付服务商提供的用来输入卡号的组件）放在该方式的 `content` 中。只有在选中期间，才会显示在选项下方。其中的值由应用自己保存。卡号不由这个页面接收。',
    code: `const [values, setValues] = useState<CheckoutValues>();
const shipping = SHIPPING.find((method) => method.value === values?.shipping);

<CheckoutPage
  items={cart.items}
  onValuesChange={setValues}
  shippingFee={shipping?.fee}
  fees={values?.payment === 'cod' ? [{ label: '货到付款手续费', amount: 330 }] : []}
  shippingMethods={SHIPPING.map((method) => ({
    value: method.value,
    label: method.label,
    end: <Price amount={method.fee} size="sm" />,
    // 只在选中期间显示。值由自己保存
    content: method.value === 'standard' ? <DeliveryTime value={time} onValueChange={setTime} /> : undefined,
  }))}
  paymentMethods={[
    { value: 'card', label: '信用卡', content: <CardElement /> }, // 支付服务商的组件
    { value: 'cod', label: '货到付款' },
  ]}
  onSubmit={(next) => saveCheckout({ ...next, time })}
/>`,
  },
  order: {
    title: '订单详情',
    intro:
      '下单之后查看的页面。列出订单编号、下单日期、状态，以及商品、收货地址、配送与付款的方式、金额（章节的标题和金额的写法，与订单的最终确认相同）。传入 `progress` 后，会用步骤显示进行到了哪一步；传入 `shipment` 后，会显示承运商和运单号。标题下方（`children`）可以放提示，所以只要更换 `title`，也可以用作刚下单后的“感谢您的订购”页面。',
    variants: { shipped: '已发货的订单', thanks: '刚下单后' },
    code: `import { Banner, Button, OrderDetailPage } from '@genelab/gassan';

export function Order({ order, justPlaced }) {
  return (
    <OrderDetailPage
      title={justPlaced ? '感谢您的订购' : undefined}
      breadcrumbs={[{ label: '订单记录', href: '/orders' }, { label: order.number }]}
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
      actions={<Button onAction={() => downloadReceipt(order.id)}>下载收据</Button>}
    >
      {justPlaced ? <Banner tone="success">我们已收到您的订单，并已发送确认邮件。</Banner> : null}
    </OrderDetailPage>
  );
}`,
  },
  samples: {
    colorAndSize: '{0}、{1}',
    lowStock: '仅剩 2 件',
    quantityLimit: '此商品一次最多可订购 3 件。',
    cartNote: '订单满 5,000 日元免运费。在本示例中，可以使用优惠码“WELCOME10”。',
    couponLabel: '优惠码（{0}）',
    couponInvalid: '此优惠码无法使用。请检查输入的内容。',
    shipping: { standard: '普通配送', standardText: '3〜5 天送达', free: '免费', express: '加急配送', expressText: '次日送达', expressNote: '加急配送无法选择送达时间段。' },
    time: { label: '送达时间段', any: '不指定', morning: '上午', afternoon: '14〜16 点', evening: '18〜20 点' },
    payment: { card: '信用卡', cardNote: '卡号将在下一个页面输入。', cod: '货到付款', codFee: '货到付款手续费', bank: '银行转账', bankText: '目前暂不可用' },
    saved: { home: '佐藤葵', homeAddress: '〒100-0005 东京都千代田区丸之内 1-1-1', homePhone: '090-1234-5678', office: '佐藤葵（公司）', officeAddress: '〒060-0001 北海道札幌市中央区北一条西 2-2', officePhone: '011-123-4567' },
    review: { deliveryTiming: '提交订单后 3〜5 天送达', paymentTiming: '提交订单时付款', cancellationPolicy: '收货后 30 天内可以退货。退货运费由顾客承担。' },
    order: {
      history: '订单记录',
      shipped: '已发货',
      accepted: '已受理',
      steps: { accepted: '受理订单', preparing: '准备发货', shipped: '发货', delivered: '送达' },
      carrier: 'Atlas 运输',
      shippedDelivery: '预计明天送达',
      paid: '已付款',
      receipt: '下载收据',
      receiptDone: '这是示例，不会生成收据。',
      thanksTitle: '感谢您的订购',
      thanksText: '我们已收到您的订单。确认邮件已发送至 {0}。',
    },
  },
  a11yCaption: '购买页面的行为',
} satisfies typeof ja;
