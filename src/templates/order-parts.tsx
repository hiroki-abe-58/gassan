import type { ReactNode } from 'react';

import type { DescriptionItem } from '../display';
import { usePhrase } from '../phrase';
import type { TemplateLabels } from './labels';
import { SiteLink } from './site';

/*
 * 注文を見せるページ（最終確認・カート・注文の手続き・注文の詳細）が共有する部品。公開はしない。
 * 見出しと金額の文言は、どのページも最終確認（orderReview）のものを使う（同じ金額に、ページごとの別の名前を付けない）。
 */

export interface OrderItem {
  /** 行を見分けるキー。既定は name。 */
  key?: string;
  name: string;
  /** 商品のページ。渡すと、名前がリンクになる。 */
  href?: string;
  /** 選んだもの（「ブラック・M サイズ」）。 */
  options?: string;
  /** 数量（分量）。 */
  quantity: number;
  /** 数量の単位（「個」「冊」「か月」）。既定は labels.orderReview.unit。 */
  unit?: string;
  /** 単価（税込）。 */
  price: number;
}

export interface OrderAmount {
  label: string;
  /** 金額（税込）。割引も正の値で書く（引く向きは置き場所で決まる）。 */
  amount: number;
}

type OrderLabels = TemplateLabels['orderReview'];

/** 金額の書き方。文言の言語（locale）の桁の区切りと、通貨の印にする。 */
export const orderMoney = (locale: string, currency: string): Intl.NumberFormat => new Intl.NumberFormat(locale, { style: 'currency', currency });

const sum = (list: readonly OrderAmount[]): number => list.reduce((total, entry) => total + entry.amount, 0);

/** 小計（商品の金額の合計）。 */
export const orderSubtotal = (items: readonly { price: number; quantity: number }[]): number => items.reduce((total, item) => total + item.price * item.quantity, 0);

/** 合計。小計に送料と手数料を足し、割引を引く。 */
export const orderTotal = (subtotal: number, shippingFee: number, fees: readonly OrderAmount[], discounts: readonly OrderAmount[]): number =>
  subtotal + shippingFee + sum(fees) - sum(discounts);

/** お届け・お支払いの「方法」と「時期」の 2 行。 */
export const methodAndTiming = (labels: OrderLabels, value: { method: ReactNode; timing: ReactNode }): DescriptionItem[] => [
  { term: labels.method, details: value.method },
  { term: labels.timing, details: value.timing },
];

/**
 * 行の key（既定は name）。同じ名前の行（色違いの商品・月ごとの利用料）が重なったら、2 つ目からは何番目かを足す。
 * 同じ key の行は、行が入れ替わったときに、消えたはずの行が表に残る（金額は items から書くので、表と食い違う）。
 */
export function rowKeys(items: readonly { key?: string; name: string }[]): string[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = item.key ?? item.name;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}\n${String(count)}`;
  });
}

/** 見出しのすぐ下の選択肢の束の名前（legend）。見出しと同じことを言うので、読み上げにだけ残す（場所も取らせない。templates.css）。 */
export const hiddenLegend = (text: string): ReactNode => <span className="g-sr-only">{text}</span>;

/** 見出しのある節。操作（「変更」）は、見出しの横に置く。 */
export function OrderSection({ id, heading, action, children }: { id: string; heading: string; action?: ReactNode; children: ReactNode }): ReactNode {
  const phrase = usePhrase();
  return (
    <section className="g-order-section" aria-labelledby={id}>
      <div className="g-order-section-head">
        <h2 id={id} className="g-app-subtitle">
          {phrase(heading)}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** 商品と数量と金額の表。行の見出しは商品の名前で、選んだものと単価をその下に添える。 */
export function OrderItems({ items, money, labels }: { items: readonly OrderItem[]; money: Intl.NumberFormat; labels: OrderLabels }): ReactNode {
  const phrase = usePhrase();
  const keys = rowKeys(items);
  return (
    <table className="g-order-items">
      <thead>
        <tr>
          <th scope="col">{phrase(labels.product)}</th>
          <th scope="col">{phrase(labels.quantity)}</th>
          <th scope="col">{phrase(labels.lineTotal)}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item, index) => (
          <tr key={keys[index]}>
            <th scope="row">
              <span className="g-order-item-name">{item.href ? <SiteLink href={item.href}>{phrase(item.name)}</SiteLink> : phrase(item.name)}</span>
              {item.options ? <span className="g-order-item-note">{phrase(item.options)}</span> : null}
              <span className="g-order-item-note">{labels.unitPrice(money.format(item.price))}</span>
            </th>
            <td className="g-order-number">{labels.quantityOf(item.quantity, item.unit ?? labels.unit)}</td>
            <td className="g-order-number">{money.format(item.price * item.quantity)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export interface OrderAmountsProps {
  subtotal: number;
  /** 送料（税込）。0 なら「無料」と書く。まだ決まらないなら渡さず、shippingNote を書く。 */
  shippingFee: number | undefined;
  /** 送料がまだ決まらないときに、金額の代わりに書く文。 */
  shippingNote?: string;
  fees: readonly OrderAmount[];
  discounts: readonly OrderAmount[];
  money: Intl.NumberFormat;
  labels: OrderLabels;
}

/** 金額の欄。小計 → 送料 → 手数料 → 割引 → 合計 の順に書く（割引は、引く向きの印を付ける）。 */
export function OrderAmounts({ subtotal, shippingFee, shippingNote, fees, discounts, money, labels }: OrderAmountsProps): ReactNode {
  const phrase = usePhrase();
  const pair = (term: ReactNode, detail: ReactNode, key: string, className?: string): ReactNode => (
    <div key={key}>
      <dt>{phrase(term)}</dt>
      <dd className={className}>{phrase(detail)}</dd>
    </div>
  );
  return (
    <dl className="g-order-amounts">
      {pair(labels.subtotal, money.format(subtotal), 'subtotal')}
      {/* まだ決まらない送料は、金額ではなく文（折り返せるようにする） */}
      {shippingFee === undefined
        ? pair(labels.shipping, shippingNote, 'shipping', 'g-order-amount-note')
        : pair(labels.shipping, shippingFee === 0 ? labels.free : money.format(shippingFee), 'shipping')}
      {fees.map((fee) => pair(fee.label, money.format(fee.amount), `fee-${fee.label}`))}
      {/* 0 の割引は、引く向きの印を付けない（-0 を、Intl は「-￥0」と書く） */}
      {discounts.map((discount) => pair(discount.label, money.format(discount.amount === 0 ? 0 : -discount.amount), `discount-${discount.label}`))}
      <div className="g-order-total">
        <dt>{phrase(labels.total)}</dt>
        <dd>{money.format(orderTotal(subtotal, shippingFee ?? 0, fees, discounts))}</dd>
      </div>
    </dl>
  );
}

/** お届け先（行ごと。名前・郵便番号と住所・電話番号）。 */
export function OrderAddress({ lines }: { lines: readonly string[] }): ReactNode {
  const phrase = usePhrase();
  return (
    <address className="g-order-address">
      {/* 利用者の住所も、語の途中では折らない（韓国語は空白で、日本語は文節で折る） */}
      {lines.map((line) => (
        <span key={line}>{phrase(line)}</span>
      ))}
    </address>
  );
}
