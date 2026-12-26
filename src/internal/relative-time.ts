import { dayKeyFormat, daysBetween } from './day-key';

/**
 * 「今」「5 分前」「3 時間前」「昨日」「2 日前」、7 日より前は日付（年が違えば、年も書く）。
 * 日付と、日の段（「昨日」）は timeZone で決める（渡さなければ、見ている人の時間帯）。
 * 分と時間は切り捨てる（59 分 40 秒前を「60 分前」にしない）。日の段は、経った時間ではなく暦の日の差で書く
 * （「昨日」「一昨日」は暦の語。46 時間前でも、暦で 1 日前なら「昨日」）。読めない日時は空にする。
 * いまの時刻から数えるので、サーバーとブラウザで分単位がずれうる（描く側の time に suppressHydrationWarning を付ける）。
 */
export function relativeTime(value: Date | string, locale: string, timeZone?: string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = Date.now();
  const seconds = (date.getTime() - now) / 1000;
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return format.format(0, 'second');
  if (abs < 3600) return format.format(Math.trunc(seconds / 60), 'minute');
  if (abs < 86_400) return format.format(Math.trunc(seconds / 3600), 'hour');
  const dayKey = dayKeyFormat(timeZone);
  const days = daysBetween(dayKey(date), dayKey(new Date(now)));
  if (Math.abs(days) < 7) return format.format(days, 'day');
  const year = (at: Date | number): string => new Intl.DateTimeFormat('en', { year: 'numeric', timeZone }).format(at);
  return new Intl.DateTimeFormat(locale, { year: year(date) === year(now) ? undefined : 'numeric', month: 'short', day: 'numeric', timeZone }).format(date);
}
