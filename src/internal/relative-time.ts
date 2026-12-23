/**
 * 「たった今」「5 分前」「3 時間前」「昨日」「2 日前」、7 日より前は日付（年が違えば、年も書く）。
 * 日付は timeZone で書く（渡さなければ、見ている人の時間帯）。
 * いまの時刻から数えるので、サーバーとブラウザで分単位がずれうる（描く側の time に suppressHydrationWarning を付ける）。
 */
export function relativeTime(value: Date | string, locale: string, timeZone?: string): string {
  const date = value instanceof Date ? value : new Date(value);
  const now = Date.now();
  const seconds = Math.round((date.getTime() - now) / 1000);
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return format.format(0, 'second');
  if (abs < 3600) return format.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return format.format(Math.round(seconds / 3600), 'hour');
  if (abs < 7 * 86_400) return format.format(Math.round(seconds / 86_400), 'day');
  const year = (at: Date | number): string => new Intl.DateTimeFormat('en', { year: 'numeric', timeZone }).format(at);
  return new Intl.DateTimeFormat(locale, { year: year(date) === year(now) ? undefined : 'numeric', month: 'short', day: 'numeric', timeZone }).format(date);
}
