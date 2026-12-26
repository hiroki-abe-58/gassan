import { useId, type ReactNode } from 'react';

import { Badge, DescriptionList, type DescriptionItem, type StatusTone } from '../display';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { formatDate } from './form';
import { invoiceLabels, orderReviewLabels } from './labels';
import { OrderAddress, OrderSection, orderMoney, rowKeys } from './order-parts';
import { useTemplateLabels, useTimeZone } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface InvoiceParty {
  /** 氏名か名称（「株式会社サンプル 御中」）。敬称は、名前に含めて渡す。 */
  name: string;
  /** 名前の下に書く行（郵便番号と住所・電話番号・担当者）。 */
  lines?: readonly string[];
}

export interface InvoiceIssuer extends InvoiceParty {
  /** 登録番号（日本の適格請求書発行事業者なら「T」と 13 桁の数字）。 */
  registrationNumber?: string;
}

export interface InvoiceItem {
  /** 行を見分けるキー。既定は name。 */
  key?: string;
  /** 取引の内容（品名・役務の名前）。 */
  name: string;
  /** 取引の日（Date か 'YYYY-MM-DD'）。行ごとに違うときに渡す。 */
  date?: Date | string;
  quantity: number;
  /** 数量の単位（「個」「時間」「か月」）。既定は labels.orderReview.unit。 */
  unit?: string;
  unitPrice: number;
  /** 行の金額。既定は quantity × unitPrice。値引きや端数の処理をした後の金額を出すときに渡す。 */
  amount?: number;
  /** 税率（百分率。10 なら 10%）。 */
  taxRate: number;
  /** 軽減税率の対象か。対象の行には、税率の横にそう書き添える。 */
  reduced?: boolean;
}

export interface InvoiceTax {
  /** 税率（百分率）。 */
  rate: number;
  /** 軽減税率か。 */
  reduced?: boolean;
  /** この税率の対価の合計。 */
  taxable: number;
  /** この税率の税額。 */
  tax: number;
}

export interface InvoicePageProps extends DataAttributes {
  /** 請求書の番号。 */
  number: string;
  /** 発行した日（Date か 'YYYY-MM-DD'）。 */
  issuedAt: Date | string;
  /** 支払いの期限。 */
  dueAt?: Date | string;
  /** 状態（「お支払い済み」「期限超過」）。色だけに頼らないよう、言葉で渡す。 */
  status?: { label: string; tone?: StatusTone };
  /** 請求元（発行する側）。 */
  issuer: InvoiceIssuer;
  /** 請求先（受け取る側）。 */
  recipient: InvoiceParty;
  items: readonly InvoiceItem[];
  /** 行の金額と、税率ごとの対象額が、税抜か税込か。既定 'exclusive'（税抜）。列の名前に出す。 */
  priceBasis?: 'exclusive' | 'inclusive';
  /** 税率ごとの合計（対象額と税額）。税額は計算しない。発行する側が計算した値を、そのまま渡す。 */
  taxes: readonly InvoiceTax[];
  /** 請求する金額（税込）。 */
  total: number;
  /** 通貨（ISO 4217）。既定 'JPY'。 */
  currency?: string;
  /** 備考（振込先・支払いの条件）。 */
  notes?: ReactNode;
  /** 見出しの横の操作（Button。「印刷」「PDF を保存」「支払う」）。 */
  actions?: ReactNode;
  /** 見出しの下に置く知らせ（「お支払いの期限を過ぎています」など）。 */
  children?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  title?: ReactNode;
  className?: string;
}

const INVOICE_LABELS = { orderReview: orderReviewLabels, invoice: invoiceLabels } as const;

/**
 * 請求書。P-74。中身だけを描く（外枠は利用側が包む）。
 *
 * 並びは、見出しと操作 → 知らせ → 番号・発行日・期限・状態 → 請求先と請求元（登録番号）→ 明細（内容・数量・税率・金額）→
 * 税率ごとの合計（対象額と税額）と請求する金額 → 備考。日本の適格請求書の記載事項（発行者と登録番号・取引の日・内容と
 * 軽減税率の対象である旨・税率ごとの対価の合計と税率・税率ごとの税額・受け取る側の名前）を、渡した値で満たせる形にしてある。
 * 金額は計算しない（行の金額の既定を除く）。税額の端数の処理は発行する側の決めごとなので、計算した値をそのまま受け取る。
 * 軽減税率は、記号と凡例ではなく、税率の横に言葉で書く（読み上げでも、その行で伝わる）。
 */
export function InvoicePage({
  number,
  issuedAt,
  dueAt,
  status,
  issuer,
  recipient,
  items,
  priceBasis = 'exclusive',
  taxes,
  total,
  currency = 'JPY',
  notes,
  actions,
  children,
  breadcrumbs,
  title,
  className,
  ...rest
}: InvoicePageProps): ReactNode {
  const labels = useTemplateLabels(INVOICE_LABELS);
  const { orderReview: o, invoice: l } = labels;
  const timeZone = useTimeZone();
  const phrase = usePhrase();
  const base = useId();
  const money = orderMoney(labels.locale, currency);
  const percent = new Intl.NumberFormat(labels.locale, { style: 'percent', maximumFractionDigits: 3 });
  const rateText = (rate: number, reduced: boolean | undefined): string => l.rate(percent.format(rate / 100), reduced === true);
  const day = (value: Date | string): ReactNode => {
    const { text, iso } = formatDate(value, labels.locale, timeZone);
    // 空白で区切る書き方の日付（韓国語など）は、空白でだけ折る。区切りの無い日付（2026年10月1日）は、狭い表で折れる余地を残す
    return <time dateTime={iso}>{text.includes(' ') ? phrase(text) : text}</time>;
  };

  const facts: DescriptionItem[] = [
    { term: l.number, details: number },
    { term: l.issuedAt, details: day(issuedAt) },
  ];
  // 空の文字列（API が「期限なし」を空で返す）は、渡さなかったのと同じに扱う
  if (dueAt) facts.push({ term: l.dueAt, details: day(dueAt) });
  if (status) facts.push({ term: l.status, details: <Badge tone={status.tone}>{status.label}</Badge> });
  const keys = rowKeys(items);

  const party = (id: string, heading: string, who: InvoiceParty, extra?: ReactNode): ReactNode => (
    <section className="g-invoice-party" aria-labelledby={id}>
      <h2 id={id} className="g-app-subtitle">
        {phrase(heading)}
      </h2>
      <p className="g-invoice-name">{phrase(who.name)}</p>
      {who.lines && who.lines.length > 0 ? <OrderAddress lines={who.lines} /> : null}
      {extra}
    </section>
  );

  return (
    <div {...domPassthrough(rest, 'InvoicePage')} className={cx('g-invoice', className)}>
      <PageHeader title={title ?? l.title} breadcrumbs={breadcrumbs} actions={actions} />
      {children}
      <DescriptionList items={facts} />
      <div className="g-invoice-parties">
        {party(`${base}-recipient`, l.recipient, recipient)}
        {party(
          `${base}-issuer`,
          l.issuer,
          issuer,
          issuer.registrationNumber ? <p className="g-invoice-registration">{phrase(l.registrationNumber(issuer.registrationNumber))}</p> : null,
        )}
      </div>
      <OrderSection id={`${base}-items`} heading={l.items}>
        <table className="g-order-items">
          <thead>
            <tr>
              <th scope="col">{phrase(l.description)}</th>
              <th scope="col">{phrase(o.quantity)}</th>
              <th scope="col">{phrase(l.taxRate)}</th>
              <th scope="col">{phrase(l.amount[priceBasis])}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={keys[index]}>
                <th scope="row">
                  <span className="g-order-item-name">{phrase(item.name)}</span>
                  {item.date !== undefined ? <span className="g-order-item-note">{day(item.date)}</span> : null}
                  <span className="g-order-item-note">{o.unitPrice(money.format(item.unitPrice))}</span>
                </th>
                <td className="g-order-number">{o.quantityOf(item.quantity, item.unit ?? o.unit)}</td>
                <td>{phrase(rateText(item.taxRate, item.reduced))}</td>
                <td className="g-order-number">{money.format(item.amount ?? item.quantity * item.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </OrderSection>
      <OrderSection id={`${base}-taxes`} heading={l.taxes}>
        <table className="g-order-items">
          <thead>
            <tr>
              <th scope="col">{phrase(l.taxRate)}</th>
              <th scope="col">{phrase(l.taxable[priceBasis])}</th>
              <th scope="col">{phrase(l.tax)}</th>
            </tr>
          </thead>
          <tbody>
            {taxes.map((entry) => (
              <tr key={`${String(entry.rate)}-${String(entry.reduced === true)}`}>
                <th scope="row">{phrase(rateText(entry.rate, entry.reduced))}</th>
                <td className="g-order-number">{money.format(entry.taxable)}</td>
                <td className="g-order-number">{money.format(entry.tax)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="g-order-amounts">
          <div className="g-order-total">
            <dt>{phrase(l.total)}</dt>
            <dd>{money.format(total)}</dd>
          </div>
        </dl>
      </OrderSection>
      {/* false や空の文字列（条件 && 要素）で、見出しだけの節を出さない */}
      {notes ? (
        <OrderSection id={`${base}-notes`} heading={l.notes}>
          <div className="g-invoice-notes">{phrase(notes)}</div>
        </OrderSection>
      ) : null}
    </div>
  );
}
