import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { AddressFields, type AddressFieldsProps, type JapaneseAddress } from '../address-fields';
import { Button } from '../button';
import { RadioCards } from '../choices';
import { ModalEmailInput } from '../email-input';
import { ModalField, ModalFieldset } from '../fields';
import { ModalInput } from '../inputs';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { isPhoneNumber, isPostalCode, normalizePhone } from '../japanese';
import { NameFields, type NameFieldsProps, type PersonName } from '../name-fields';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { ErrorSummary, FormError, looksLikeEmail, runAction, useSummaryFocus, type SubmitResult } from './form';
import { checkoutLabels, commonLabels, orderReviewLabels, phoneSignInLabels } from './labels';
import { OrderAmounts, OrderItems, OrderSection, orderMoney, orderSubtotal, type OrderAmount, type OrderItem } from './order-parts';
import { SiteLink, useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface CheckoutMethod {
  value: string;
  label: string;
  /** 名前の下の補足（「3〜5 日でお届け」）。 */
  description?: ReactNode;
  /** 終わりの端に添える語（送料・手数料。「¥550」「無料」）。 */
  end?: ReactNode;
  disabled?: boolean;
  /** 選んでいる間、選択肢の下に出すもの（お届けの日時・カードの欄・決済代行の部品）。値は利用側が持つ。 */
  content?: ReactNode;
}

export interface CheckoutSavedAddress {
  id: string;
  /** 宛名（「山田 太郎」）。 */
  name: string;
  /** 郵便番号と住所・電話番号（行ごと）。 */
  lines: readonly string[];
}

export interface CheckoutValues {
  /** 連絡先のメールアドレス（askEmail のとき）。 */
  email: string;
  /** 選んだ登録済みのお届け先の id。新しく入力するなら null（name・address・phone を使う）。 */
  addressId: string | null;
  name: PersonName;
  address: JapaneseAddress;
  phone: string;
  /** 選んだ配送の方法の value。 */
  shipping: string;
  /** 選んだお支払いの方法の value。 */
  payment: string;
}

export interface CheckoutPageProps extends DataAttributes {
  /** 注文する商品。 */
  items: readonly OrderItem[];
  /** 送料（税込）。0 なら「無料」と書く。配送の方法を選ぶまで決まらないなら渡さない。 */
  shippingFee?: number;
  /** 手数料（代金引換の手数料など）。 */
  fees?: readonly OrderAmount[];
  /** 割引（クーポン・ポイント）。 */
  discounts?: readonly OrderAmount[];
  /** 通貨（ISO 4217）。既定 'JPY'。 */
  currency?: string;
  /** 初めの値。addressId を渡さなければ、登録済みのお届け先の 1 つ目を選んでおく。 */
  defaultValues?: Partial<CheckoutValues>;
  /** 値が変わったとき（選んだ配送の方法・お支払いの方法に合わせて、送料と手数料を渡し直す）。 */
  onValuesChange?: (values: CheckoutValues) => void;
  /** 連絡先のメールアドレスを尋ねる。既定 true。ログインしている人には false にする。 */
  askEmail?: boolean;
  /** 登録済みのお届け先。渡すと、その中から選べる（新しく入力することもできる）。 */
  savedAddresses?: readonly CheckoutSavedAddress[];
  /** お名前のフリガナの欄。既定 false（出さない）。 */
  kana?: NameFieldsProps['kana'];
  /** 郵便番号から住所の候補を返す（I-27 の lookup）。 */
  lookupAddress?: AddressFieldsProps['lookup'];
  shippingMethods: readonly CheckoutMethod[];
  paymentMethods: readonly CheckoutMethod[];
  /** お支払いの方法の後ろに足す節（ギフト包装・備考・ポイント）。値は利用側が持つ。 */
  children?: ReactNode;
  /** 次へ進む（注文の最終確認へ）。失敗は { error } で返す（投げても同じ文を出す）。 */
  onSubmit: (values: CheckoutValues) => SubmitResult | Promise<SubmitResult>;
  /** カートのページ。渡すと「カートに戻る」を出す。 */
  cartHref?: string;
  /** 送るボタンの文。既定は「注文内容の確認へ進む」。 */
  submitLabel?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const CHECKOUT_LABELS = { common: commonLabels, phoneSignIn: phoneSignInLabels, orderReview: orderReviewLabels, checkout: checkoutLabels } as const;

/** 「新しいお届け先を入力する」の選択肢の値。登録済みのお届け先の id と重ならないよう、空にする。 */
const NEW_ADDRESS = '';

type Errors = Record<string, string>;

/** 束（name・address）の中の、欄ごとの直す所。 */
function partsOf(errors: Errors, prefix: string): Record<string, string> {
  const parts: Record<string, string> = {};
  for (const [key, message] of Object.entries(errors)) if (key.startsWith(`${prefix}.`)) parts[key.slice(prefix.length + 1)] = message;
  return parts;
}

/**
 * 注文の手続き。P-50。中身だけを描く（外枠は利用側が包む）。
 *
 * 並びは、連絡先 → お届け先（登録済みから選ぶか、お名前・住所・電話番号を入力）→ 配送の方法 → お支払いの方法 →
 * 注文の内容（商品と金額）→ 次へ進むボタン。器が広ければ、注文の内容から後ろを右の列に置く（順は変えない）。
 * ここではまだ注文を確定しない。送ると利用側が最終確認（P-32）へ進め、確定はそこで行う（ボタンの下にも、そう書く）。
 * 配送とお支払いの方法はカードの形の選択肢（I-44）で、選んでいる方法の下に、利用側の中身（お届けの日時・カードの欄）を
 * 出せる。カードの番号はこのページの値に入れない（決済代行の部品か I-41 を、利用側が中身として渡す）。
 * 送るまでは欄を責めず、直す所があれば上にまとめを出してフォーカスを移す（P-03）。お名前と住所は、束で 1 行にまとめる。
 */
export function CheckoutPage({
  items,
  shippingFee,
  fees = [],
  discounts = [],
  currency = 'JPY',
  defaultValues,
  onValuesChange,
  askEmail = true,
  savedAddresses = [],
  kana = false,
  lookupAddress,
  shippingMethods,
  paymentMethods,
  children,
  onSubmit,
  cartHref,
  submitLabel,
  title,
  description,
  className,
  ...rest
}: CheckoutPageProps): ReactNode {
  const labels = useTemplateLabels(CHECKOUT_LABELS);
  const { common, orderReview: o, checkout: c } = labels;
  const phrase = usePhrase();
  const base = useId();
  const money = orderMoney(labels.locale, currency);
  const { summaryRef, focusSummary } = useSummaryFocus();

  const [values, setValues] = useState<CheckoutValues>(() => ({
    email: '',
    addressId: savedAddresses[0]?.id ?? null,
    name: { familyName: '', givenName: '', familyNameKana: '', givenNameKana: '' },
    address: { postalCode: '', prefecture: '', city: '', line1: '', line2: '' },
    phone: '',
    shipping: '',
    payment: '',
    ...defaultValues,
  }));
  // 非同期の結果（郵便番号から引いた住所）を、その間に変わった値に重ねるため
  const latest = useRef(values);
  latest.current = values;
  const update = (patch: Partial<CheckoutValues>): void => {
    latest.current = { ...latest.current, ...patch };
    setValues(latest.current);
    onValuesChange?.(latest.current);
  };

  const saved = savedAddresses.find((address) => address.id === values.addressId);
  const chosen = (methods: readonly CheckoutMethod[], value: string): CheckoutMethod | undefined => methods.find((method) => method.value === value && !method.disabled);
  const shipping = chosen(shippingMethods, values.shipping);
  const payment = chosen(paymentMethods, values.payment);

  const check = (): Errors => {
    const e: Errors = {};
    if (askEmail) {
      if (!values.email.trim()) e.email = common.requiredField(common.email);
      else if (!looksLikeEmail(values.email)) e.email = common.invalidEmail;
    }
    if (!saved) {
      const { name, address, phone } = values;
      if (!name.familyName.trim()) e['name.familyName'] = common.requiredField(common.name);
      if (!name.givenName.trim()) e['name.givenName'] = common.requiredField(common.name);
      if (!address.postalCode) e['address.postalCode'] = common.requiredField(c.address);
      else if (!isPostalCode(address.postalCode)) e['address.postalCode'] = c.invalidPostalCode;
      if (!address.prefecture) e['address.prefecture'] = common.requiredField(c.address);
      if (!address.city.trim()) e['address.city'] = common.requiredField(c.address);
      if (!address.line1.trim()) e['address.line1'] = common.requiredField(c.address);
      if (!phone) e.phone = common.requiredField(c.phone);
      else if (!isPhoneNumber(phone)) e.phone = labels.phoneSignIn.invalidPhone;
    }
    if (!shipping) e.shipping = c.chooseRequired(c.shipping);
    if (!payment) e.payment = c.chooseRequired(c.payment);
    return e;
  };
  // 送ろうとするまでは、直す所を出さない。その後は、打つたびに直す
  const [attempted, setAttempted] = useState(false);
  const e = attempted ? check() : {};
  const idOf = (key: string): string => `${base}-${key}`;
  // まとめは、欄か束ごとに 1 行（束の中の最初の直す所の文）。押すと、その欄か、束の中の最初の直す所へ移る
  const summary = ['email', 'name', 'address', 'phone', 'shipping', 'payment'].flatMap((key) => {
    const message = Object.entries(e).find(([name]) => name === key || name.startsWith(`${key}.`))?.[1];
    return message ? [[idOf(key), message] as const] : [];
  });

  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<ReactNode>(null);
  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending) return;
    setAttempted(true);
    if (Object.keys(check()).length > 0) {
      focusSummary();
      return;
    }
    setPending(true);
    const failure = await runAction(() => onSubmit(values), common.submitFailed);
    setPending(false);
    setFormError(failure);
  };

  /** 見出しのすぐ下の選択肢の束の名前（legend）。見出しと同じことを言うので、読み上げにだけ残す（場所も取らせない。templates.css）。 */
  const hiddenLegend = (text: string): ReactNode => <span className="g-sr-only">{text}</span>;
  const methods = (key: 'shipping' | 'payment', heading: string, options: readonly CheckoutMethod[], current: CheckoutMethod | undefined): ReactNode => (
    <OrderSection id={idOf(`${key}-title`)} heading={heading}>
      <ModalFieldset id={idOf(key)} className="g-checkout-choice" label={hiddenLegend(heading)} required requiredBadge={false} error={e[key]}>
        <RadioCards name={key} options={options} value={current?.value ?? null} onValueChange={(value) => update(key === 'shipping' ? { shipping: value } : { payment: value })} />
      </ModalFieldset>
      {current?.content}
    </OrderSection>
  );

  return (
    <div {...domPassthrough(rest, 'CheckoutPage')} className={cx('g-checkout', className)}>
      <PageHeader title={title ?? c.title} description={description} />
      <form className="g-order-review-layout" noValidate onSubmit={(event) => void submit(event)}>
        <div className="g-order-review-main">
          <ErrorSummary title={common.errorSummary} items={summary} summaryRef={summaryRef} />
          {askEmail ? (
            <OrderSection id={idOf('contact-title')} heading={c.contact}>
              <ModalField id={idOf('email')} label={common.email} required help={c.emailHelp} error={e.email}>
                {(control) => <ModalEmailInput {...control} name="email" value={values.email} onChange={(event) => update({ email: event.target.value })} />}
              </ModalField>
            </OrderSection>
          ) : null}
          <OrderSection id={idOf('address-title')} heading={o.address}>
            {savedAddresses.length > 0 ? (
              <ModalFieldset className="g-checkout-choice" label={hiddenLegend(c.savedAddresses)} required requiredBadge={false}>
                <RadioCards
                  name="addressId"
                  options={[
                    ...savedAddresses.map((address) => ({ value: address.id, label: address.name, description: address.lines.join(' ') })),
                    { value: NEW_ADDRESS, label: c.newAddress },
                  ]}
                  value={saved ? saved.id : NEW_ADDRESS}
                  onValueChange={(value) => update({ addressId: value === NEW_ADDRESS ? null : value })}
                />
              </ModalFieldset>
            ) : null}
            {saved ? null : (
              <div className="g-checkout-fields">
                <div id={idOf('name')}>
                  <NameFields label={common.name} required kana={kana} autoCompleteSection="shipping" value={values.name} onValueChange={(name) => update({ name })} errors={partsOf(e, 'name')} />
                </div>
                <div id={idOf('address')}>
                  <AddressFields
                    label={c.address}
                    required
                    lookup={lookupAddress}
                    autoCompleteSection="shipping"
                    value={values.address}
                    onValueChange={(address) => update({ address })}
                    errors={partsOf(e, 'address')}
                  />
                </div>
                <ModalField id={idOf('phone')} label={c.phone} required help={c.phoneHelp} error={e.phone}>
                  {(control) => (
                    <ModalInput
                      {...control}
                      type="tel"
                      name="phone"
                      autoComplete="shipping tel"
                      normalize={normalizePhone}
                      value={values.phone}
                      onChange={(event) => update({ phone: event.target.value })}
                    />
                  )}
                </ModalField>
              </div>
            )}
          </OrderSection>
          {methods('shipping', c.shipping, shippingMethods, shipping)}
          {methods('payment', c.payment, paymentMethods, payment)}
          {children}
        </div>
        <section className="g-order-summary" aria-labelledby={idOf('summary-title')}>
          <h2 id={idOf('summary-title')} className="g-app-subtitle">
            {c.summary}
          </h2>
          <OrderItems items={items} money={money} labels={o} />
          <OrderAmounts subtotal={orderSubtotal(items)} shippingFee={shippingFee} shippingNote={c.shippingLater} fees={fees} discounts={discounts} money={money} labels={o} />
          <div className="g-order-submit">
            <FormError>{formError}</FormError>
            <Button type="submit" variant="primary" block loading={pending}>
              {submitLabel ?? c.submit}
            </Button>
            <p className="g-order-submit-note">{phrase(c.submitNote)}</p>
            {cartHref ? (
              <p className="g-checkout-back">
                <SiteLink href={cartHref}>{c.backToCart}</SiteLink>
              </p>
            ) : null}
          </div>
        </section>
      </form>
    </div>
  );
}
