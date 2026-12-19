/*
 * CSV の読み書き。取り込みのページ（P-46）が使い、表の書き出しにもそのまま使える。
 * どれも画面を持たない関数で、React に依らない。
 */

export interface ParseCsvOptions {
  /** 区切り。既定は 1 行目から見分ける（カンマ・タブ・セミコロンのうち、引用符の外にいちばん多いもの）。 */
  delimiter?: string;
}

const DELIMITERS = [',', '\t', ';'] as const;

/** 1 行目の、引用符の外にある区切りの数から、区切りを見分ける。どれも無ければカンマ。 */
function detectDelimiter(source: string): string {
  const counts = new Map<string, number>(DELIMITERS.map((delimiter) => [delimiter, 0]));
  let quoted = false;
  for (const char of source) {
    if (char === '"') quoted = !quoted;
    else if (!quoted) {
      if (char === '\n' || char === '\r') break;
      const count = counts.get(char);
      if (count !== undefined) counts.set(char, count + 1);
    }
  }
  // 同じ数なら、並びの先（カンマ）を取る
  return DELIMITERS.reduce((best, delimiter) => ((counts.get(delimiter) ?? 0) > (counts.get(best) ?? 0) ? delimiter : best), ',');
}

/**
 * CSV の文字列を、行と欄の配列にする（RFC 4180）。
 *
 * 引用符の中の区切り・改行・重ねた引用符（""）を読む。先頭の BOM と、空の行（何も無い行）は除く。
 * 行の区切りは CRLF・LF・CR のどれでもよい。欄の前後の空白は削らない（意味のある空白かどうかは、使う側が決める）。
 */
export function parseCsv(text: string, options: ParseCsvOptions = {}): string[][] {
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const delimiter = options.delimiter ?? detectDelimiter(source);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char !== '"') field += char;
      else if (source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else quoted = false;
    } else if (char === '"' && field === '') {
      // 欄の頭の引用符だけを、引用の始まりと読む（途中の引用符は文字のまま）
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  // 改行で終わっていない、最後の行
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.length > 1 || cells[0] !== '');
}

export interface ToCsvOptions {
  /** 区切り。既定はカンマ。 */
  delimiter?: string;
  /** 先頭に BOM を付ける。付けないと、Excel は UTF-8 の日本語を読み違える。既定 true。 */
  bom?: boolean;
  /**
   * 「=」「+」「-」「@」で始まる文字の欄の頭に「'」を付ける。表計算ソフトが、欄を式として実行しないようにする
   * （CSV インジェクション）。数（number）で渡した欄には付けない。既定 true。
   */
  escapeFormulas?: boolean;
}

export type CsvValue = string | number | boolean | null | undefined;

/**
 * 行と欄の配列を、CSV の文字列にする（RFC 4180）。
 *
 * 区切り・引用符・改行を含む欄は引用符で包み、中の引用符は重ねる。行は CRLF で区切る。null と undefined は空の欄。
 */
export function toCsv(rows: readonly (readonly CsvValue[])[], options: ToCsvOptions = {}): string {
  const { delimiter = ',', bom = true, escapeFormulas = true } = options;
  const cell = (value: CsvValue): string => {
    if (value === null || value === undefined) return '';
    const raw = String(value);
    const text = escapeFormulas && typeof value === 'string' && /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return text.includes('"') || text.includes(delimiter) || /[\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return (bom ? '\ufeff' : '') + rows.map((row) => row.map(cell).join(delimiter)).join('\r\n');
}

/**
 * バイト列を文字列にする。BOM があれば UTF-16、無ければ UTF-8 として読み、UTF-8 として読めなければ fallback
 * （既定は Shift_JIS。Excel が日本語の環境で書き出す CSV）として読む。
 */
export function decodeCsv(bytes: ArrayBuffer, fallback = 'shift_jis'): string {
  const head = new Uint8Array(bytes.slice(0, 2));
  if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (head[0] === 0xfe && head[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // fatal の TextDecoder は、UTF-8 でないバイトで TypeError を投げる。それを合図に、別の文字コードで読み直す
    return new TextDecoder(fallback).decode(bytes);
  }
}

export interface ReadCsvOptions extends ParseCsvOptions {
  /** UTF-8 として読めないときの文字コード（TextDecoder の名前）。既定 'shift_jis'。 */
  encoding?: string;
}

/**
 * ファイルを読み、文字コードを見分けて（decodeCsv）、行と欄の配列にする（parseCsv）。
 * 読めなければ reject する。
 */
export function readCsvFile(file: Blob, options: ReadCsvOptions = {}): Promise<string[][]> {
  return new Promise((resolve, reject) => {
    // Blob.arrayBuffer() を持たない環境（古い WebView）でも動く FileReader で読む
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('[gassan] the file could not be read.'));
    reader.onload = () => {
      try {
        resolve(parseCsv(decodeCsv(reader.result as ArrayBuffer, options.encoding), options));
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
    reader.readAsArrayBuffer(file);
  });
}
