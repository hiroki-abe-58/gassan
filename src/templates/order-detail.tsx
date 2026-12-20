import { useId, type ReactNode } from 'react';

import { Badge, DescriptionList, type StatusTone } from '../display';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { Steps, type BreadcrumbItem, type StepItem } from '../navigation';
import { PageHeader } from '../page-header';
import { formatDate } from './form';
import { orderDetailLabels, orderReviewLabels } from './labels';
import { OrderAddress, OrderAmounts, OrderItems, OrderSection, methodAndTiming, orderMoney, orderSubtotal, type OrderAmount, type OrderItem } from './order-parts';
import { useTemplateLabels, useTimeZone } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface OrderProgress {
  /** 段の名前（「ご注文の受付」「発送の準備」「発送」「お届け」）。 */
  steps: readonly StepItem[];
  /** 今の段（0 から）。それより前は済んだ段。全部済んだら steps.length。 */
  current: number;
}

export interface OrderShipment {
  /** 配送業者。 */
  carrier: string;
  /** 追跡番号。 */
  trackingNumber: string;
  /** 配送業者の追跡のページ。 */
  trackingHref?: string;
}

export interface OrderDetailPageProps extends DataAttributes {
  /** 注文番号。 */
  orderNumber: string;
  /** 注文した日時。 */
  placedAt: Date | string;
  /** 注文の状態（「発送済み」「キャンセル済み」）。色だけに頼らないよう、言葉で渡す。 */
  status: { label: string; tone?: StatusTone };
  /** お届けまでの進み具合。キャンセルした注文などでは渡さない。 */
  progress?: OrderProgress;
  /** 配送の追跡。発送したら渡す。 */
  shipment?: OrderShipment;
  items: readonly OrderItem[];
  /** 送料（税込）。0 なら「無料」と書く。 */
  shippingFee: number;
  /** 手数料。 */
  fees?: readonly OrderAmount[];
  /** 割引（クーポン・ポイント）。 */
  discounts?: readonly OrderAmount[];
  /** 通貨（ISO 4217）。既定 'JPY'。 */
  currency?: string;
  /** お届け先（行ごと。名前・郵便番号と住所・電話番号）。 */
  shippingAddress: readonly string[];
  delivery: { method: ReactNode; timing: ReactNode };
  payment: { method: ReactNode; timing: ReactNode };
  /** 見出しの横の操作（Button。「領収書」「もう一度買う」「キャンセルする」）。 */
  actions?: ReactNode;
  /** 見出しの下に置く知らせ（注文した直後の「ご注文ありがとうございます」など）。 */
  children?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  title?: ReactNode;
  className?: string;
}

const ORDER_DETAIL_LABELS = { orderReview: orderReviewLabels, orderDetail: orderDetailLabels } as const;

/**
 * 注文の詳細。P-51。中身だけを描く（外枠は利用側が包む）。注文の履歴から開くページと、注文した直後のページを兼ねる。
 *
 * 並びは、見出しと操作 → 知らせ → 注文番号・注文日・状態 → お届けの状況（手順と追跡）→ 商品・お届け先・お届け・
 * お支払い → 金額。節の見出しと金額の書き方は、最終確認（P-32）と同じにする（注文の前と後で、同じ事柄の名前を変えない）。
 * 状態は印（Badge）の言葉で伝える。進み具合は手順（U-24）で、済んだ段・今の段を言葉でも添える。
 */
export function OrderDetailPage({
  orderNumber,
  placedAt,
  status,
  progress,
  shipment,
  items,
  shippingFee,
  fees = [],
  discounts = [],
  currency = 'JPY',
  shippingAddress,
  delivery,
  payment,
  actions,
  children,
  breadcrumbs,
  title,
  className,
  ...rest
}: OrderDetailPageProps): ReactNode {
  const labels = useTemplateLabels(ORDER_DETAIL_LABELS);
  const { orderReview: o, orderDetail: d } = labels;
  const timeZone = useTimeZone();
  const base = useId();
  const money = orderMoney(labels.locale, currency);
  const placed = formatDate(placedAt, labels.locale, timeZone);

  return (
    <div {...domPassthrough(rest, 'OrderDetailPage')} className={cx('g-order-detail', className)}>
      <PageHeader title={title ?? d.title} breadcrumbs={breadcrumbs} actions={actions} />
      {children}
      <DescriptionList
        items={[
          { term: d.number, details: orderNumber },
          { term: d.placedAt, details: <time dateTime={placed.iso}>{placed.text}</time> },
          { term: d.status, details: <Badge tone={status.tone}>{status.label}</Badge> },
        ]}
      />
      {progress || shipment ? (
        <section className="g-order-progress" aria-labelledby={`${base}-progress`}>
          <h2 id={`${base}-progress`} className="g-app-subtitle">
            {d.progress}
          </h2>
          {progress ? <Steps items={progress.steps} current={progress.current} label={d.progress} /> : null}
          {shipment ? (
            <DescriptionList
              items={[
                { term: d.carrier, details: shipment.carrier },
                {
                  term: d.trackingNumber,
                  details: shipment.trackingHref ? (
                    <>
                      {shipment.trackingNumber} <a href={shipment.trackingHref}>{d.track}</a>
                    </>
                  ) : (
                    shipment.trackingNumber
                  ),
                },
              ]}
            />
          ) : null}
        </section>
      ) : null}
      <div className="g-order-review-layout">
        <div className="g-order-review-main">
          <OrderSection id={`${base}-items`} heading={o.items}>
            <OrderItems items={items} money={money} labels={o} />
          </OrderSection>
          <OrderSection id={`${base}-address`} heading={o.address}>
            <OrderAddress lines={shippingAddress} />
          </OrderSection>
          <OrderSection id={`${base}-delivery`} heading={o.delivery}>
            <DescriptionList items={methodAndTiming(o, delivery)} />
          </OrderSection>
          <OrderSection id={`${base}-payment`} heading={o.payment}>
            <DescriptionList items={methodAndTiming(o, payment)} />
          </OrderSection>
        </div>
        <section className="g-order-summary" aria-labelledby={`${base}-summary`}>
          <h2 id={`${base}-summary`} className="g-app-subtitle">
            {o.summary}
          </h2>
          <OrderAmounts subtotal={orderSubtotal(items)} shippingFee={shippingFee} fees={fees} discounts={discounts} money={money} labels={o} />
        </section>
      </div>
    </div>
  );
}
