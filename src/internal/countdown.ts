/** カウントダウンの単位。大きい順。 */
export type CountdownUnit = 'day' | 'hour' | 'minute' | 'second';

const UNITS: readonly CountdownUnit[] = ['day', 'hour', 'minute', 'second'];
const SECONDS: Record<CountdownUnit, number> = { day: 86_400, hour: 3600, minute: 60, second: 1 };

/** 残りを知らせる節目（秒）。1 時間・10 分・5 分・1 分・10 秒。 */
const MILESTONES: readonly number[] = [3600, 600, 300, 60, 10];

/** 残りの秒数。端数は切り上げる（10 分の初めは 600、終わりちょうどで 0）。過ぎていれば 0。 */
export function countdownSeconds(end: number, now: number): number {
  const left = end - now;
  return left > 0 ? Math.ceil(left / 1000) : 0;
}

/** 残りの秒数を、largest から秒までの単位に分ける。largest より大きいぶんは、largest に含める。 */
export function countdownParts(seconds: number, largest: CountdownUnit): { unit: CountdownUnit; value: number }[] {
  let rest = seconds;
  return UNITS.slice(UNITS.indexOf(largest)).map((unit) => {
    const value = Math.floor(rest / SECONDS[unit]);
    rest -= value * SECONDS[unit];
    return { unit, value };
  });
}

/** before から after へ減る間に、節目をまたいだか。 */
export function countdownCrossed(before: number, after: number): boolean {
  return after > 0 && MILESTONES.some((milestone) => before > milestone && milestone >= after);
}

/** 数と単位（その言語の、省かない名前）。number は、digits 桁に満たなければ 0 で埋める。 */
export function countdownCell(value: number, unit: CountdownUnit, locale: string, digits: number): { number: string; unit: string } {
  const parts = new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long', minimumIntegerDigits: digits, useGrouping: false }).formatToParts(value);
  return {
    number: parts.filter((part) => part.type === 'integer').map((part) => part.value).join(''),
    unit: parts.filter((part) => part.type === 'unit').map((part) => part.value).join(''),
  };
}

/** 残りを言葉にする（「2 日 3 時間 4 分 5 秒」）。先頭の 0 の単位は省く。0 秒は、秒だけ。 */
export function countdownText(seconds: number, largest: CountdownUnit, locale: string): string {
  const parts = countdownParts(seconds, largest);
  const from = parts.findIndex((part) => part.value > 0);
  return parts
    .slice(from === -1 ? parts.length - 1 : from)
    .map((part) => new Intl.NumberFormat(locale, { style: 'unit', unit: part.unit, unitDisplay: 'long' }).format(part.value))
    .join(' ');
}

/** 節目の知らせに使う、短い言い方。いちばん大きい単位だけ（「10 分」「59 秒」）。 */
export function countdownRough(seconds: number, locale: string): string {
  const first = countdownParts(seconds, 'day').find((part) => part.value > 0) ?? { unit: 'second' as const, value: 0 };
  return new Intl.NumberFormat(locale, { style: 'unit', unit: first.unit, unitDisplay: 'long' }).format(first.value);
}

/** 時計の形（「1:02:03」「9:59」）。先頭は埋めず、2 つ目からは 2 桁。 */
export function countdownClock(seconds: number, largest: CountdownUnit, locale: string): string {
  const plain = new Intl.NumberFormat(locale, { useGrouping: false });
  const padded = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  return countdownParts(seconds, largest)
    .map((part, index) => (index === 0 ? plain : padded).format(part.value))
    .join(':');
}
