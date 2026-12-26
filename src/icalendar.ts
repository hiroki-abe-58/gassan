/*
 * 予定表のファイル（iCalendar。RFC 5545）を書く。P-53。
 *
 * 予定を 1 つだけ入れた VCALENDAR にする。日時は UTC の絶対時刻（3.3.5 の FORM #2）で書くので、時間帯の定義
 * （VTIMEZONE）は要らない。受け取った予定表のアプリが、見る人の時間帯に直す。
 */

export interface ICalendarEvent {
  /**
   * 予定を見分ける、世界で 1 つの名前（「予約番号@自分のドメイン」。3.8.4.7）。
   * 同じ uid のファイルを取り込み直すと、予定表のアプリは同じ予定として扱う。
   */
  uid: string;
  /** 予定の名前（SUMMARY）。 */
  title: string;
  start: Date | string;
  /** 終わり。この時刻は含まない（3.6.1）。始まりより後でなければ書かない。 */
  end?: Date | string;
  /** この内容を最後に書き換えた日時（DTSTAMP。3.8.7.2）。 */
  updatedAt: Date | string;
  description?: string;
  location?: string;
  url?: string;
}

const toDate = (value: Date | string): Date => (value instanceof Date ? value : new Date(value));

/** UTC の日時（「19980119T070000Z」）。 */
const utc = (value: Date | string): string =>
  toDate(value)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+/, '');

/** 行を壊す制御文字ではない（タブは値に書ける）。 */
function printable(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return code === 9 || (code >= 32 && code !== 127);
}

/** TEXT の値（3.3.11）。\ ; , は \ で逃がし、改行は \n と書く（: は逃がさない）。ほかの制御文字は落とす。 */
function text(value: string): string {
  let out = '';
  for (const char of value.replace(/\r\n?/g, '\n')) {
    if (char === '\n') out += '\\n';
    else if (char === '\\' || char === ';' || char === ',') out += `\\${char}`;
    else if (printable(char)) out += char;
  }
  return out;
}

/** UTF-8 にしたときのオクテットの数。 */
function octets(char: string): number {
  const code = char.codePointAt(0) ?? 0;
  if (code < 0x80) return 1;
  if (code < 0x800) return 2;
  return code < 0x10000 ? 3 : 4;
}

/** 1 行は 75 オクテットまで（3.1）。越える所で折り、続きの行は空白 1 つで始める。文字の途中では折らない。 */
function fold(line: string): string {
  let out = '';
  let width = 0;
  for (const char of line) {
    const size = octets(char);
    if (width + size > 75) {
      out += '\r\n ';
      width = 1;
    }
    out += char;
    width += size;
  }
  return out;
}

/**
 * 予定を 1 つ入れた iCalendar のファイルの中身を返す。予約の確認のメールに添える・「予定表に追加」のリンクにする。
 *
 * 行の終わりは CRLF。text/calendar として渡す（拡張子は .ics）。
 */
export function toICalendar(event: ICalendarEvent): string {
  const start = toDate(event.start);
  const end = event.end === undefined ? undefined : toDate(event.end);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//gassan//toICalendar//EN',
    'BEGIN:VEVENT',
    `UID:${text(event.uid)}`,
    `DTSTAMP:${utc(event.updatedAt)}`,
    `DTSTART:${utc(start)}`,
    ...(end && end.getTime() > start.getTime() ? [`DTEND:${utc(end)}`] : []),
    `SUMMARY:${text(event.title)}`,
    ...(event.description ? [`DESCRIPTION:${text(event.description)}`] : []),
    ...(event.location ? [`LOCATION:${text(event.location)}`] : []),
    // URI の値は逃がさない（3.3.13）。空白は URI に無い
    ...(event.url ? [`URL:${[...event.url].filter((char) => printable(char) && char.trim() !== '').join('')}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map((line) => `${fold(line)}\r\n`).join('');
}
