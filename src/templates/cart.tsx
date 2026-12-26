import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Button } from '../button';
import { EmptyState } from '../display';
import { ModalField } from '../fields';
import { ModalInput, ModalNumberField } from '../inputs';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { FormError, runAction, type SubmitResult } from './form';
import { cartLabels, commonLabels, orderReviewLabels } from './labels';
import { OrderAmounts, orderMoney, orderSubtotal, type OrderAmount } from './order-parts';
import { SiteButtonLink, SiteLink, useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** key を外した表。 */
const without = <T,>(record: Readonly<Record<string, T>>, key: string): Record<string, T> => Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));

export interface CartLine {
  id: string;
  name: string;
  /** 商品のページ。渡すと、名前がリンクになる。 */
  href?: string;
  /** 商品の絵。名前が同じことを言っているなら、alt は空でよい。 */
  image?: { src: string; alt: string };
  /** 選んだもの（「ネイビー・M」）。 */
  options?: string;
  /** 単価（税込）。 */
  price: number;
  quantity: number;
  /** 一度に買える数の上限。 */
  maxQuantity?: number;
  /** 行に添える知らせ（「残り 2 点」「お取り寄せ: 1〜2 週間」）。 */
  note?: ReactNode;
}

export interface CartCoupon {
  /** いま使っているコード。渡している間は、欄の代わりに、使っていることと「外す」を出す。 */
  applied?: string;
  /** コードを使う。使えないコードは { error } で理由を返す（欄のエラーにする）。 */
  onApply: (code: string) => SubmitResult | Promise<SubmitResult>;
  onRemove: () => SubmitResult | Promise<SubmitResult>;
}

export interface CartPageProps extends DataAttributes {
  /** カートの中身。空なら、商品が無いことと、買い物へ戻る道を出す。 */
  lines: readonly CartLine[];
  /** 数量を変える。済んだら（結果を返す前に）lines を渡し直す。失敗は { error } で返す（投げても同じ文を出す）。 */
  onQuantityChange: (id: string, quantity: number) => SubmitResult | Promise<SubmitResult>;
  /** 行を消す。済んだら（結果を返す前に）lines を渡し直す。 */
  onRemove: (id: string) => SubmitResult | Promise<SubmitResult>;
  /** 送料（税込）。0 なら「無料」と書く。まだ決まらないなら渡さない（「注文の手続きで決まります」と書き、合計に入れない）。 */
  shippingFee?: number;
  /** 手数料。 */
  fees?: readonly OrderAmount[];
  /** 割引（クーポン・ポイント）。 */
  discounts?: readonly OrderAmount[];
  /** クーポンの欄。渡すと、金額の下に出す。割引の金額は discounts で渡す。 */
  coupon?: CartCoupon;
  /** 通貨（ISO 4217）。既定 'JPY'。 */
  currency?: string;
  /** 注文の手続きのページ。 */
  checkoutHref: string;
  /** 買い物へ戻るページ（商品の一覧）。 */
  continueHref?: string;
  /** 手続きへのボタンの下に置く注記（送料の案内など）。 */
  children?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const CART_LABELS = { common: commonLabels, orderReview: orderReviewLabels, cart: cartLabels } as const;

/** 操作の名前と読み上げに入れる、行の名前。選んだもの（色・サイズ）があれば添える（同じ名前の色違いを、名前で見分けられる）。 */
const nameOf = (line: CartLine): string => (line.options ? `${line.name} ${line.options}` : line.name);

/**
 * カート。P-49。中身だけを描く（外枠は利用側が包む）。
 *
 * 並びは、商品の一覧（絵・名前・選んだもの・単価・数量・削除・金額）→ 金額（小計・送料・割引・合計）→ クーポン →
 * 注文の手続きへのボタン。器が広ければ、金額から後ろを右の列に置く（順は変えない）。
 * 数量は − と + の付いた欄（I-07）で、数が変わるたびに onQuantityChange を呼ぶ。打っている途中の空欄や範囲の外は
 * 頼まず、欄を離れたときに渡された数へ戻す。金額は、渡された lines から書く（先回りして書き換えない）。
 * 結果は、見えない知らせ（role="status"）で読み上げ、失敗はその行に出す（role="alert"）。行を消したら、
 * 一覧の見出し（空になったら、商品が無いことの知らせ）へフォーカスを移す（消えたボタンに置き去りにしない）。
 */
export function CartPage({
  lines,
  onQuantityChange,
  onRemove,
  shippingFee,
  fees = [],
  discounts = [],
  coupon,
  currency = 'JPY',
  checkoutHref,
  continueHref,
  children,
  title,
  description,
  className,
  ...rest
}: CartPageProps): ReactNode {
  const labels = useTemplateLabels(CART_LABELS);
  const { common, orderReview: o, cart: c } = labels;
  const phrase = usePhrase();
  const base = useId();
  const money = orderMoney(labels.locale, currency);

  // 打っている途中の数（空欄は null）。結果が届いたら消して、渡された数に戻す
  const [drafts, setDrafts] = useState<Readonly<Record<string, number | null>>>({});
  // 行ごとの、頼んで結果を待っている数。続けて押したとき、最後に頼んだものの結果だけを受け取る
  const requested = useRef(new Map<string, number>());
  const [errors, setErrors] = useState<Readonly<Record<string, ReactNode>>>({});
  const [announcement, setAnnouncement] = useState('');
  const setError = (id: string, error: ReactNode): void => setErrors((before) => ({ ...before, [id]: error }));

  const changeQuantity = async (line: CartLine, next: number | null): Promise<void> => {
    setDrafts((before) => ({ ...before, [line.id]: next }));
    // 空欄・範囲の外・小数は、まだ頼まない
    if (next === null || !Number.isInteger(next) || next < 1 || next > (line.maxQuantity ?? Infinity)) return;
    if (next === (requested.current.get(line.id) ?? line.quantity)) return;
    requested.current.set(line.id, next);
    const failure = await runAction(() => onQuantityChange(line.id, next), common.submitFailed);
    if (requested.current.get(line.id) !== next) return;
    requested.current.delete(line.id);
    // 待つ間に打ち直した打ちかけ（頼んでいない数・空欄）は、消さない（打っている数を、届いた数で書き換えない）
    setDrafts((before) => (before[line.id] === next ? without(before, line.id) : before));
    setError(line.id, failure);
    if (!failure) setSettled({ line, removed: false });
  };

  // うまく済んだ操作。読み上げとフォーカスは、結果と一緒に渡し直された lines から決める。頼んだ数を利用側が丸めたら
  // （在庫に合わせた）その数を言い、消されなかった行は「削除しました」と言わず、フォーカスも動かさない
  const [settled, setSettled] = useState<{ line: CartLine; removed: boolean } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const emptyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!settled) return;
    const now = lines.find((line) => line.id === settled.line.id);
    if (!settled.removed) {
      if (now) setAnnouncement(c.quantityChanged(nameOf(now), now.quantity));
    } else if (!now) {
      setAnnouncement(c.removed(nameOf(settled.line)));
      // 残った一覧の見出し（空になったら、その知らせ）へ移す
      (headingRef.current ?? emptyRef.current)?.focus();
    }
    // 済んだときの lines だけを見る（後から別の理由で lines が変わっても、読み上げ直さない）
  }, [settled]);
  const remove = async (line: CartLine): Promise<void> => {
    const failure = await runAction(() => onRemove(line.id), common.submitFailed);
    setError(line.id, failure);
    if (!failure) setSettled({ line, removed: true });
  };

  const [code, setCode] = useState('');
  const [couponError, setCouponError] = useState<ReactNode>(null);
  const [couponPending, setCouponPending] = useState(false);
  // クーポンの操作の回数。済むたびに、入れ替わった中身（使ったら「外す」、外したら欄、使えなければ欄）へフォーカスを移す
  const [couponMoves, setCouponMoves] = useState(0);
  const couponRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (couponMoves > 0) couponRef.current?.querySelector<HTMLElement>('input, button')?.focus();
  }, [couponMoves]);
  const applyCoupon = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!coupon || couponPending) return;
    const value = code.trim();
    let failure: ReactNode = common.requiredField(c.couponCode);
    if (value) {
      setCouponPending(true);
      failure = await runAction(() => coupon.onApply(value), common.submitFailed);
      setCouponPending(false);
    }
    setCouponError(failure);
    if (!failure) {
      setCode('');
      setAnnouncement(c.couponAdded);
    }
    setCouponMoves((count) => count + 1);
  };
  const removeCoupon = async (): Promise<void> => {
    if (!coupon) return;
    const failure = await runAction(() => coupon.onRemove(), common.submitFailed);
    setCouponError(failure);
    if (failure) return;
    setAnnouncement(c.couponRemoved);
    setCouponMoves((count) => count + 1);
  };

  return (
    <div {...domPassthrough(rest, 'CartPage')} className={cx('g-cart', className)}>
      <PageHeader title={title ?? c.title} description={description} />
      <p className="g-sr-only" role="status">
        {announcement}
      </p>
      {lines.length === 0 ? (
        <div ref={emptyRef} tabIndex={-1} className="g-cart-empty">
          <EmptyState
            title={c.empty}
            description={c.emptyDescription}
            actions={
              continueHref ? (
                <SiteButtonLink href={continueHref} variant="primary">
                  {c.continueShopping}
                </SiteButtonLink>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="g-order-review-layout">
          <section className="g-order-review-main g-cart-items" aria-labelledby={`${base}-items`}>
            <h2 ref={headingRef} id={`${base}-items`} tabIndex={-1} className="g-app-subtitle g-cart-heading">
              {phrase(c.items(lines.reduce((count, line) => count + line.quantity, 0)))}
            </h2>
            {/* Safari は list-style: none の ul を一覧として読まないので、役割を書く */}
            <ul className="g-cart-lines" role="list">
              {lines.map((line) => (
                <li key={line.id} className="g-cart-line">
                  {line.image ? <img className="g-cart-image" src={line.image.src} alt={line.image.alt} loading="lazy" decoding="async" /> : null}
                  <div className="g-cart-main">
                    <div className="g-cart-body">
                      <p className="g-cart-name">{line.href ? <SiteLink href={line.href}>{phrase(line.name)}</SiteLink> : phrase(line.name)}</p>
                      {line.options ? <p className="g-cart-meta">{phrase(line.options)}</p> : null}
                      <p className="g-cart-meta">{o.unitPrice(money.format(line.price))}</p>
                      {line.note ? <p className="g-cart-meta">{phrase(line.note)}</p> : null}
                    </div>
                    <div className="g-cart-controls">
                      <div
                        className="g-cart-quantity"
                        onBlur={(event) => {
                          // 頼んでいない打ちかけ（空欄・小数）は、欄を離れたら、渡された数に戻す（− と + へ移る間は、離れたことにしない）。
                          // 結果を待っている間なら、頼んだ数に戻す（結果が届いたら、渡された数になる）
                          if (event.currentTarget.contains(event.relatedTarget)) return;
                          const waiting = requested.current.get(line.id);
                          setDrafts((before) => (waiting === undefined ? without(before, line.id) : { ...before, [line.id]: waiting }));
                        }}
                      >
                        <ModalNumberField
                          aria-label={c.quantityOf(nameOf(line))}
                          value={line.id in drafts ? drafts[line.id] : line.quantity}
                          onValueChange={(next) => void changeQuantity(line, next)}
                          min={1}
                          // 上限を越えている行（在庫が減った）は、いまの数までを欄の範囲にする。欄は離れるときに範囲の端へ
                          // 寄せるので、通り過ぎただけで数量が変わってしまう。増やす注文は、changeQuantity が本来の上限で止める
                          max={line.maxQuantity === undefined ? undefined : Math.max(line.maxQuantity, line.quantity)}
                        />
                      </div>
                      <Button size="sm" variant="tertiary" aria-label={c.removeOf(nameOf(line))} onAction={() => remove(line)}>
                        {c.remove}
                      </Button>
                    </div>
                    <p className="g-cart-amount g-order-number">
                      <span className="g-sr-only">{o.lineTotal} </span>
                      {money.format(line.price * line.quantity)}
                    </p>
                    <FormError>{errors[line.id]}</FormError>
                  </div>
                </li>
              ))}
            </ul>
            {continueHref ? (
              <p className="g-cart-continue">
                <SiteLink href={continueHref}>{c.continueShopping}</SiteLink>
              </p>
            ) : null}
          </section>
          <section className="g-order-summary" aria-labelledby={`${base}-summary`}>
            <h2 id={`${base}-summary`} className="g-app-subtitle">
              {o.summary}
            </h2>
            <OrderAmounts subtotal={orderSubtotal(lines)} shippingFee={shippingFee} shippingNote={c.shippingLater} fees={fees} discounts={discounts} money={money} labels={o} />
            {coupon ? (
              <div ref={couponRef} className="g-cart-coupon">
                {coupon.applied ? (
                  <>
                    <p className="g-cart-coupon-applied">
                      <span>{phrase(c.couponApplied(coupon.applied))}</span>
                      <Button size="sm" variant="tertiary" aria-label={c.removeCouponOf(coupon.applied)} onAction={removeCoupon}>
                        {c.removeCoupon}
                      </Button>
                    </p>
                    <FormError>{couponError}</FormError>
                  </>
                ) : (
                  <form noValidate onSubmit={(event) => void applyCoupon(event)}>
                    <ModalField label={c.couponCode} required requiredBadge={false} error={couponError}>
                      {(control) => (
                        <div className="g-cart-coupon-row">
                          <ModalInput
                            {...control}
                            name="coupon"
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            value={code}
                            onChange={(event) => setCode(event.target.value)}
                          />
                          <Button type="submit" loading={couponPending}>
                            {c.applyCoupon}
                          </Button>
                        </div>
                      )}
                    </ModalField>
                  </form>
                )}
              </div>
            ) : null}
            <div className="g-order-submit">
              <SiteButtonLink href={checkoutHref} variant="primary" block>
                {c.checkout}
              </SiteButtonLink>
              {children ? <div className="g-order-submit-note">{phrase(children)}</div> : null}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
