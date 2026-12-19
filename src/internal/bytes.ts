/**
 * バイト数を、言語に合わせた単位つきの文にする（「512 kB」「1.2 MB」「3.4 GB」）。
 * 1,000 の倍数で数える（macOS と、ブラウザのダウンロードの表示と同じ）。
 */
export function formatBytes(bytes: number, locale: string): string {
  const [unit, divisor] =
    bytes < 1_000_000 ? (['kilobyte', 1_000] as const) : bytes < 1_000_000_000 ? (['megabyte', 1_000_000] as const) : (['gigabyte', 1_000_000_000] as const);
  return new Intl.NumberFormat(locale, { style: 'unit', unit, maximumFractionDigits: 1 }).format(bytes / divisor);
}
