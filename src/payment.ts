/*
 * 支払いのカードの番号・有効期限を扱う関数。カードの欄（I-41）が使い、単体でも使える。
 * どれも画面を持たない関数で、React に依らない。
 *
 * 番号の頭の範囲と桁数は、ブランドが公開しているものの目安（2026 年 12 月時点）。範囲は増えることがあるので、
 * 「知らない番号」を誤りにはしない（ブランドが分からなくても、桁数とチェックの数字が合えば通す）。
 * 本当に使えるカードかどうかは、決済の事業者に問い合わせるまで分からない。
 */

import { digitsOf } from './japanese';

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'jcb' | 'diners' | 'discover' | 'unionpay';

interface BrandRule {
  brand: CardBrand;
  /** 番号の頭の範囲（両端を含む）。同じ桁数で比べる。 */
  ranges: readonly (readonly [number, number])[];
  /** 番号の桁数。 */
  lengths: readonly number[];
  /** 見せるときの区切り方（4-6-5 など）。足りない桁は、最後に 1 つの組で足す。 */
  groups: readonly number[];
  /** セキュリティコードの桁数。 */
  codeLength: 3 | 4;
}

const FOURS = [4, 4, 4, 4] as const;
const LONG = [16, 17, 18, 19] as const;

// 頭の範囲は重ならないので、順番は問わない。値は書いたままの配列にする（使わない束から外せるように、先頭で計算しない）
const RULES: readonly BrandRule[] = [
  { brand: 'amex', ranges: [[34, 34], [37, 37]], lengths: [15], groups: [4, 6, 5], codeLength: 4 },
  { brand: 'diners', ranges: [[300, 305], [36, 36], [38, 39]], lengths: [14, 16, 17, 18, 19], groups: [4, 6, 4], codeLength: 3 },
  { brand: 'jcb', ranges: [[3528, 3589]], lengths: LONG, groups: FOURS, codeLength: 3 },
  { brand: 'discover', ranges: [[6011, 6011], [644, 649], [65, 65]], lengths: LONG, groups: FOURS, codeLength: 3 },
  { brand: 'unionpay', ranges: [[62, 62]], lengths: LONG, groups: FOURS, codeLength: 3 },
  { brand: 'mastercard', ranges: [[51, 55], [2221, 2720]], lengths: [16], groups: FOURS, codeLength: 3 },
  { brand: 'visa', ranges: [[4, 4]], lengths: [13, 16, 19], groups: FOURS, codeLength: 3 },
];

/** ブランドの名前（表記はブランドのもの。訳さない）。 */
export const CARD_BRAND_NAMES: Readonly<Record<CardBrand, string>> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  jcb: 'JCB',
  diners: 'Diners Club',
  discover: 'Discover',
  unionpay: 'UnionPay',
};

/** いちばん長い番号の桁数（ISO/IEC 7812）。 */
const MAX_LENGTH = 19;

const ruleOf = (number: string): BrandRule | undefined =>
  RULES.find((rule) =>
    rule.ranges.some(([from, to]) => {
      const width = String(from).length;
      if (number.length < width) return false;
      const head = Number(number.slice(0, width));
      return head >= from && head <= to;
    }),
  );

/**
 * 番号の頭から、カードのブランドを見分ける。打っている途中の番号でもよい（頭の桁がそろうまでは null）。
 * 見分けられない番号は null（誤りという意味ではない）。
 */
export function cardBrand(number: string): CardBrand | null {
  return ruleOf(digitsOf(number))?.brand ?? null;
}

/** そのブランドのセキュリティコードの桁数（American Express は 4、ほかは 3）。 */
export function cardCodeLength(brand: CardBrand | null): 3 | 4 {
  return RULES.find((rule) => rule.brand === brand)?.codeLength ?? 3;
}

/**
 * カードの番号を、数字だけにして 4 桁ずつ（American Express は 4-6-5、Diners Club は 14 桁までなら 4-6-4）空白で区切る。
 * 全角の数字は半角にし、数字のほかは落とす。打っている途中の文字列に当てても崩れない（入力欄の normalize に渡せる）。
 */
export function formatCardNumber(value: string): string {
  const number = digitsOf(value).slice(0, MAX_LENGTH);
  const own = ruleOf(number)?.groups ?? FOURS;
  // ブランドの区切りに収まらない長さ（Diners Club の 16 桁など）は、4 桁ずつに戻す
  const groups = number.length <= own.reduce((sum, size) => sum + size, 0) ? own : FOURS;
  const parts: string[] = [];
  let start = 0;
  for (const size of groups) {
    if (start >= number.length) break;
    parts.push(number.slice(start, start + size));
    start += size;
  }
  if (start < number.length) parts.push(number.slice(start));
  return parts.join(' ');
}

/** チェックの数字（Luhn）が合っているか。 */
function luhn(number: string): boolean {
  let sum = 0;
  for (let index = 0; index < number.length; index += 1) {
    const digit = Number(number[number.length - 1 - index]);
    // 右から数えて偶数番目の桁は 2 倍し、2 桁になったら各桁を足す（= 9 を引く）
    const doubled = index % 2 === 1 ? digit * 2 : digit;
    sum += doubled > 9 ? doubled - 9 : doubled;
  }
  return sum % 10 === 0;
}

/**
 * カードの番号として形が合っているか（桁数と、チェックの数字）。空白やハイフンが入っていてもよい。
 * ブランドが分かる番号はそのブランドの桁数で、分からない番号は 12〜19 桁で確かめる。
 * 打ち間違いを見つけるための検査で、そのカードが使えるかどうかは分からない。
 */
export function isCardNumber(value: string): boolean {
  const number = digitsOf(value);
  const lengths = ruleOf(number)?.lengths;
  const fits = lengths ? lengths.includes(number.length) : number.length >= 12 && number.length <= MAX_LENGTH;
  return fits && luhn(number);
}

/**
 * 有効期限を「月/年」（'08/29'）の形にそろえる。打っている途中の文字列に当てても崩れない。
 * 月を 1 桁で打って「/」を続けたとき（'8/'）と、月にならない数で始めたとき（'8'・'13'）は、月の頭に 0 を足す。
 * 年を 4 桁で受けたとき（自動入力の '08/2029'、手で打った 2029）は下 2 桁にする。打っている途中の '08/202' は
 * そのまま待つ（20 年はもう切れているので、20 で始まる年は 4 桁の途中として読む）。
 */
export function formatCardExpiry(value: string): string {
  const text = value.normalize('NFKC');
  let number = digitsOf(text);
  if (/^\s*([2-9]|1[3-9])/.test(text) || /^\s*\d\s*[/-]/.test(text)) number = `0${number}`;
  if (number.startsWith('20', 2)) {
    // 年が 4 桁（'082029'）なら世紀を落とし、その途中（'08202'）なら待つ
    if (number.length >= 6) number = number.slice(0, 2) + number.slice(4, 6);
    else if (number.length === 5) return `${number.slice(0, 2)}/${number.slice(2)}`;
  }
  number = number.slice(0, 4);
  return number.length > 2 ? `${number.slice(0, 2)}/${number.slice(2)}` : number;
}

/**
 * 有効期限（'MM/YY'）が形として合っていて、まだ切れていないか。カードは、書かれた月の終わりまで使える。
 * now は「いま」（テストで固定する）。年は 2000 年代として読む。
 */
export function isCardExpiry(value: string, now: Date = new Date()): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}
