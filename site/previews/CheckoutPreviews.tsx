import { useState, type ReactNode } from 'react';

import {
  Banner,
  Button,
  CartPage,
  CheckoutPage,
  ModalField,
  ModalSelect,
  OrderDetailPage,
  OrderReviewPage,
  Phrase,
  SiteLayout,
  toast,
  useLabels,
  type CartLine,
  type CheckoutMethod,
  type CheckoutValues,
  type PostalAddress,
} from '@genelab/gassan';

import { POSTAL_SAMPLES } from '../data/japan';
import { fmt, useT } from '../i18n';
import { USER_EMAIL, go, minutesAgo, preview, wait } from './shared';

/** 見本の注文（絵と名前は、商品の見本と同じ）。 */
const ORDER = [
  { kind: 'shirt', color: 'navy', size: 'M', price: 8800, quantity: 1 },
  { kind: 'mug', color: 'white', size: undefined, price: 1980, quantity: 2 },
  { kind: 'tote', color: 'beige', size: undefined, price: 2640, quantity: 1 },
] as const;

/** 見本で使えるクーポンコード（1 割引き）。 */
const COUPON = 'WELCOME10';
/** お急ぎ便の送料と、代金引換の手数料。通常配送は無料。 */
const EXPRESS_FEE = 990;
const COD_FEE = 330;
const TIMES = ['any', 'morning', 'afternoon', 'evening'] as const;
const ORDER_NUMBER = 'A-1218-0042';

/** 見本の注文を、カートの行にする（注文の商品としても、そのまま渡せる）。 */
function useSampleLines(): CartLine[] {
  const { shop, checkout } = useT();
  const s = shop.samples;
  return ORDER.map((item) => ({
    id: item.kind,
    name: s.products[item.kind],
    href: preview('shop-product'),
    image: { src: `media/product-${item.kind}-${item.color}.svg`, alt: '' },
    options: item.size ? fmt(checkout.samples.colorAndSize, s.colors[item.color], item.size) : s.colors[item.color],
    price: item.price,
    quantity: item.quantity,
  }));
}

/**
 * カート（P-49）。サーバーの代わりに、少し待ってから中身を書き換える。シャツを 4 点以上にしようとすると
 * 失敗の文を返す。トートは残り 2 点。クーポンは WELCOME10 だけが使える。
 */
function ShopCartSample(): ReactNode {
  const c = useT().checkout.samples;
  const all = useSampleLines();
  // カートの中身（行の id → 数量）。消した行は持たない
  const [quantities, setQuantities] = useState<Readonly<Record<string, number>>>(() => Object.fromEntries(ORDER.map((item) => [item.kind, item.quantity])));
  const [coupon, setCoupon] = useState<string>();
  const lines = all.flatMap((line) => {
    const quantity = quantities[line.id];
    if (quantity === undefined) return [];
    return [line.id === 'tote' ? { ...line, quantity, maxQuantity: 2, note: c.lowStock } : { ...line, quantity, maxQuantity: 10 }];
  });
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  return (
    <SiteLayout>
      <CartPage
        lines={lines}
        onQuantityChange={async (id, quantity) => {
          await wait(400);
          if (id === 'shirt' && quantity > 3) return { error: c.quantityLimit };
          setQuantities((before) => ({ ...before, [id]: quantity }));
          return undefined;
        }}
        onRemove={async (id) => {
          await wait(300);
          setQuantities((before) => Object.fromEntries(Object.entries(before).filter(([key]) => key !== id)));
        }}
        discounts={coupon ? [{ label: fmt(c.couponLabel, coupon), amount: Math.round(subtotal * 0.1) }] : []}
        coupon={{
          applied: coupon,
          onApply: async (code) => {
            await wait(500);
            if (code.toUpperCase() !== COUPON) return { error: c.couponInvalid };
            setCoupon(COUPON);
            return undefined;
          },
          onRemove: () => setCoupon(undefined),
        }}
        checkoutHref={preview('shop-checkout')}
        continueHref={preview('shop-list')}
      >
        {c.cartNote}
      </CartPage>
    </SiteLayout>
  );
}

/** 見本の郵便番号の表から引く（日本の入力の見本と同じ。待ち時間を真似る）。 */
const lookupAddress = (postalCode: string): Promise<readonly PostalAddress[]> => wait(300).then(() => POSTAL_SAMPLES[postalCode] ?? []);

/**
 * 注文の手続き（P-50）。選んだ方法で、送料（お急ぎ便）と手数料（代金引換）が変わる。通常配送を選ぶと
 * お届けの時間帯の欄が出る（値は見本が持つ）。member なら、登録済みのお届け先から選ぶ（メールアドレスは尋ねない）。
 */
function ShopCheckoutSample({ member }: { member: boolean }): ReactNode {
  const c = useT().checkout.samples;
  const items = useSampleLines();
  const [values, setValues] = useState<CheckoutValues>();
  const [time, setTime] = useState<string>('any');
  // 選択肢の端の金額は、金額の面と同じ書き方（文言の言語の通貨の書き方）にする
  const money = new Intl.NumberFormat(useLabels().locale, { style: 'currency', currency: 'JPY' });
  const note = (text: string): ReactNode => (
    <p className="g-help">
      <Phrase>{text}</Phrase>
    </p>
  );
  const shippingMethods: CheckoutMethod[] = [
    {
      value: 'standard',
      label: c.shipping.standard,
      description: c.shipping.standardText,
      end: c.shipping.free,
      content: (
        <ModalField label={c.time.label}>
          {(control) => <ModalSelect {...control} value={time} onValueChange={setTime} options={TIMES.map((value) => ({ value, label: c.time[value] }))} />}
        </ModalField>
      ),
    },
    { value: 'express', label: c.shipping.express, description: c.shipping.expressText, end: money.format(EXPRESS_FEE), content: note(c.shipping.expressNote) },
  ];
  const paymentMethods: CheckoutMethod[] = [
    { value: 'card', label: c.payment.card, content: note(c.payment.cardNote) },
    { value: 'cod', label: c.payment.cod, end: money.format(COD_FEE) },
    { value: 'bank', label: c.payment.bank, description: c.payment.bankText, disabled: true },
  ];
  return (
    <SiteLayout>
      <CheckoutPage
        items={items}
        onValuesChange={setValues}
        shippingFee={values?.shipping === 'express' ? EXPRESS_FEE : values?.shipping === 'standard' ? 0 : undefined}
        fees={values?.payment === 'cod' ? [{ label: c.payment.codFee, amount: COD_FEE }] : []}
        askEmail={!member}
        savedAddresses={
          member
            ? [
                { id: 'home', name: c.saved.home, lines: [c.saved.homeAddress, c.saved.homePhone] },
                { id: 'office', name: c.saved.office, lines: [c.saved.officeAddress, c.saved.officePhone] },
              ]
            : []
        }
        lookupAddress={lookupAddress}
        shippingMethods={shippingMethods}
        paymentMethods={paymentMethods}
        onSubmit={async () => {
          await wait(700);
          go('shop-review');
        }}
        cartHref={preview('shop-cart')}
      />
    </SiteLayout>
  );
}

/** 注文の最終確認（P-32）を、同じ注文で。手続きの見本から進んできて、確定すると「注文した直後」へ進む。 */
function ShopReviewSample(): ReactNode {
  const c = useT().checkout.samples;
  return (
    <SiteLayout>
      <OrderReviewPage
        items={useSampleLines()}
        shippingFee={0}
        shippingAddress={[c.saved.home, c.saved.homeAddress, c.saved.homePhone]}
        delivery={{ method: c.shipping.standard, timing: c.review.deliveryTiming }}
        payment={{ method: c.payment.card, timing: c.review.paymentTiming }}
        cancellationPolicy={c.review.cancellationPolicy}
        onEdit={() => go('shop-checkout')}
        onSubmit={async () => {
          await wait(900);
          go('shop-order-thanks');
        }}
      />
    </SiteLayout>
  );
}

/**
 * 注文の詳細（P-51）。thanks なら、注文した直後のページ（題を替え、見出しの下に知らせを置く。まだ発送していない）。
 * 追跡のページは見本に無いので、同じ見本を開く。
 */
function ShopOrderSample({ thanks }: { thanks: boolean }): ReactNode {
  const { shop, checkout } = useT();
  const c = checkout.samples;
  const o = c.order;
  const items = useSampleLines();
  return (
    <SiteLayout>
      <OrderDetailPage
        title={thanks ? o.thanksTitle : undefined}
        breadcrumbs={thanks ? undefined : [{ label: shop.samples.home, href: preview('pricing') }, { label: o.history, href: preview('shop-order') }, { label: ORDER_NUMBER }]}
        orderNumber={ORDER_NUMBER}
        placedAt={minutesAgo(thanks ? 1 : 2 * 1440)}
        status={thanks ? { label: o.accepted } : { label: o.shipped, tone: 'info' }}
        progress={{
          steps: [{ label: o.steps.accepted }, { label: o.steps.preparing }, { label: o.steps.shipped }, { label: o.steps.delivered }],
          current: thanks ? 0 : 2,
        }}
        shipment={thanks ? undefined : { carrier: o.carrier, trackingNumber: '1234-5678-9012', trackingHref: preview('shop-order') }}
        items={items}
        shippingFee={0}
        shippingAddress={[c.saved.home, c.saved.homeAddress, c.saved.homePhone]}
        delivery={{ method: c.shipping.standard, timing: thanks ? c.review.deliveryTiming : o.shippedDelivery }}
        payment={{ method: c.payment.card, timing: o.paid }}
        actions={
          <Button
            variant="secondary"
            onAction={() => {
              toast(o.receiptDone);
            }}
          >
            {o.receipt}
          </Button>
        }
      >
        {thanks ? <Banner tone="success">{fmt(o.thanksText, USER_EMAIL)}</Banner> : null}
      </OrderDetailPage>
    </SiteLayout>
  );
}

/** カートと注文の見本（#/preview/<name>）。名前の一覧は TemplatePreview の PREVIEWS にある。 */
export function CheckoutPreview({ name }: { name: string }): ReactNode {
  switch (name) {
    case 'shop-cart':
      return <ShopCartSample />;
    case 'shop-checkout':
      return <ShopCheckoutSample member={false} />;
    case 'shop-checkout-member':
      return <ShopCheckoutSample member />;
    case 'shop-review':
      return <ShopReviewSample />;
    case 'shop-order':
      return <ShopOrderSample thanks={false} />;
    case 'shop-order-thanks':
      return <ShopOrderSample thanks />;
    default:
      return null;
  }
}
