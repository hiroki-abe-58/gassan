/*
 * 時刻の計算。I-20 / U-42。
 *
 * 時刻は 'HH:mm'（24 時間）の文字列で持ち、計算は 0 時からの分で行う。ネイティブの input type="time" の値と同じ形。
 */
export const DAY_MINUTES = 24 * 60;

export type HourCycle = 'h12' | 'h23';

/** 'HH:mm' → 0 時からの分。読めなければ null。 */
export function parseTime(value: string | null | undefined): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value ?? '');
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

/** 0 時からの分 → 'HH:mm'。 */
export function formatTime(total: number): string {
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** その言語の慣習の時計（ja-JP は 24 時間、en-US は 12 時間）。 */
export function hourCycleOf(locale: string): HourCycle {
  const resolved = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
  return resolved === 'h11' || resolved === 'h12' ? 'h12' : 'h23';
}

/** 時刻の書き方は Intl に任せる（「09:05」「午前9:05」「9:05 AM」）。日付は要らないので UTC の 1970-01-01 に載せる。 */
export function timeFormatter(locale: string, cycle: HourCycle): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, {
    hour: cycle === 'h23' ? '2-digit' : 'numeric',
    minute: '2-digit',
    hourCycle: cycle,
    timeZone: 'UTC',
  });
}

/** 0 時からの分を、書式を当てるための Date（UTC の 1970-01-01）に載せる。 */
export const timeAsDate = (total: number): Date => new Date(Date.UTC(1970, 0, 1, Math.floor(total / 60), total % 60));
