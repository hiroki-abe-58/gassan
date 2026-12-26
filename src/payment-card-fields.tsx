import { type ReactNode } from 'react';

import { ModalField, ModalFieldset, type FieldControlProps } from './fields';
import { ModalInput } from './inputs';
import { usePatchable } from './internal/controllable';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { digitsOf } from './japanese';
import { useLabels } from './labels';
import { CARD_BRAND_NAMES, cardBrand, cardCodeLength, formatCardExpiry, formatCardNumber } from './payment';

/** 支払いのカード。番号とセキュリティコードは数字だけ、有効期限は 'MM/YY' で持つ。 */
export interface PaymentCard {
  /** カードの番号（数字だけ。空白は入れない）。 */
  number: string;
  /** 有効期限（'MM/YY'）。 */
  expiry: string;
  /** セキュリティコード（3 桁。American Express は 4 桁）。 */
  code: string;
  /** カードの名義（打ったまま）。 */
  name: string;
}

type PaymentCardErrorKey = keyof PaymentCard;

const EMPTY_CARD: PaymentCard = { number: '', expiry: '', code: '', name: '' };

export interface PaymentCardFieldsProps extends DataAttributes {
  /** 束の名前（legend。「カード情報」）。 */
  label: ReactNode;
  value?: PaymentCard;
  defaultValue?: Partial<PaymentCard>;
  onValueChange?: (value: PaymentCard) => void;
  /** 名義の欄を出す。既定 true。 */
  showName?: boolean;
  /** 欄ごとのエラー。確かめるのは利用側（isCardNumber・isCardExpiry を使える）。 */
  errors?: Partial<Record<PaymentCardErrorKey, ReactNode>>;
  help?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  /**
   * ネイティブの form 送信の名前の頭。"card" なら card.number など。番号を自分のサーバーへ送ると PCI DSS の対象に
   * なるので、決済の事業者のトークンに替えてから送るなら渡さない。
   */
  name?: string;
  className?: string;
}

/**
 * 支払いのカードの欄（番号・有効期限・セキュリティコード・名義）。I-41。
 *
 * 番号は数字だけを受けて 4 桁ずつ（American Express は 4-6-5）空白で区切って見せ、値には数字だけを入れる。
 * 頭の数字からブランドを見分けて番号の欄の説明に名前で出し、変わったら role="status" で伝える（ロゴは持たない。
 * 欄の中には置かない。16 桁の番号だけで、狭い画面の欄はほぼ埋まる）。
 * 有効期限は「月/年」にそろえ、セキュリティコードはブランドの桁数（3 か 4）までを受け、どこに書いてあるかを説明に出す。
 * どの欄も数字のキーボード（inputMode）と、ブラウザのカードの自動入力（autocomplete="cc-number" ほか）に応える。
 * 値は部品の外へ送らない。確かめるのと、決済の事業者へ渡すのは利用側。
 */
export function PaymentCardFields({
  label,
  value,
  defaultValue,
  onValueChange,
  showName = true,
  errors,
  help,
  required = false,
  disabled,
  name,
  className,
  ...rest
}: PaymentCardFieldsProps): ReactNode {
  const labels = useLabels();
  const [current, update] = usePatchable<PaymentCard>(value, { ...EMPTY_CARD, ...defaultValue }, onValueChange);
  const fieldName = (key: keyof PaymentCard): string | undefined => (name ? `${name}.${key}` : undefined);
  const brand = cardBrand(current.number);
  const brandLabel = brand ? labels.cardBrand(CARD_BRAND_NAMES[brand]) : null;
  const codeLength = cardCodeLength(brand);

  return (
    <ModalFieldset
      {...domPassthrough(rest, 'PaymentCardFields')}
      label={label}
      help={help}
      required={required}
      className={className ? `g-payment ${className}` : 'g-payment'}
    >
      <ModalField label={labels.cardNumber} help={brandLabel ?? undefined} required={required} error={errors?.number}>
        {(control: FieldControlProps) => (
          <ModalInput
            {...control}
            name={fieldName('number')}
            value={formatCardNumber(current.number)}
            inputMode="numeric"
            autoComplete="cc-number"
            disabled={disabled}
            normalize={formatCardNumber}
            onChange={(event) => update({ number: digitsOf(event.target.value) })}
          />
        )}
      </ModalField>
      <div className="g-payment-row">
        <ModalField label={labels.cardExpiry} required={required} error={errors?.expiry}>
          {(control: FieldControlProps) => (
            <ModalInput
              {...control}
              name={fieldName('expiry')}
              value={current.expiry}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder={labels.cardExpiryPlaceholder}
              disabled={disabled}
              normalize={formatCardExpiry}
              onChange={(event) => update({ expiry: event.target.value })}
            />
          )}
        </ModalField>
        <ModalField label={labels.cardCode} help={labels.cardCodeHelp(codeLength)} required={required} error={errors?.code}>
          {(control: FieldControlProps) => (
            <ModalInput
              {...control}
              name={fieldName('code')}
              value={current.code}
              inputMode="numeric"
              autoComplete="cc-csc"
              disabled={disabled}
              normalize={(raw) => digitsOf(raw).slice(0, codeLength)}
              onChange={(event) => update({ code: event.target.value })}
            />
          )}
        </ModalField>
      </div>
      {showName ? (
        <ModalField label={labels.cardName} required={required} error={errors?.name}>
          {(control: FieldControlProps) => (
            <ModalInput
              {...control}
              name={fieldName('name')}
              value={current.name}
              autoComplete="cc-name"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={disabled}
              onChange={(event) => update({ name: event.target.value })}
            />
          )}
        </ModalField>
      ) : null}
      {/* ブランドは欄の説明とは別に、いつも置いてある領域で読み上げる（見分けた・変わったとき） */}
      <span className="g-sr-only" role="status">
        {brandLabel}
      </span>
    </ModalFieldset>
  );
}
