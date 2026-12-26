import { parseClock } from './internal/media';

/** 字幕の 1 行。時間は秒。 */
export interface CaptionCue {
  id: string;
  /** 出し始める時間（秒）。 */
  start: number;
  /** 消す時間（秒）。 */
  end: number;
  /** 字幕の文。改行を含められる。 */
  text: string;
}

/** 字幕のファイルの形。'vtt' は WebVTT（video の track に渡せる）、'srt' は SubRip。 */
export type CaptionFormat = 'vtt' | 'srt';

/**
 * 字幕のファイル（WebVTT・SRT）の中身を、行の並びに直す。形は見分ける（どちらも「開始 --> 終了」の行を持つ）。
 *
 * 空行で区切った塊ごとに、時間の行を探し、その下を文にする。時間の行の無い塊（WEBVTT の見出し・NOTE・STYLE）と、
 * 時間を読めない塊は飛ばす。時間の行の後ろの設定（WebVTT の position など）と、行の番号は捨てる。
 * 文の中のタグ（`<i>`・`<v 話者>`）は、そのまま残す。id は、ファイルの順に c1・c2…。並びはファイルの順のまま。
 */
export function parseCaptions(text: string): CaptionCue[] {
  const cues: CaptionCue[] = [];
  // 改行をそろえてから、空行（空白だけの行も）で塊に分ける
  const blocks = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split(/\n(?:[ \t]*\n)+/);
  for (const block of blocks) {
    const lines = block.split('\n');
    const at = lines.findIndex((line) => line.includes('-->'));
    const [from = '', to = ''] = (lines[at] ?? '').split('-->');
    const start = parseClock(from);
    // 終了の後ろには、WebVTT の設定（position:10% など）が続くことがある
    const end = parseClock(to.trim().split(/\s/)[0] ?? '');
    if (start === null || end === null) continue;
    // formatCaptions が「--&gt;」に直した「-->」を、元に戻す（書いて読み戻すと、同じ文になる）
    cues.push({ id: `c${String(cues.length + 1)}`, start, end, text: lines.slice(at + 1).join('\n').trim().replaceAll('--&gt;', '-->') });
  }
  return cues;
}

/** 秒を「00:01:23.400」（SRT はコンマ）に。 */
function stamp(seconds: number, separator: string): string {
  const total = Math.max(0, Math.round(seconds * 1000));
  const part = (value: number, width = 2): string => String(value).padStart(width, '0');
  return `${part(Math.floor(total / 3_600_000))}:${part(Math.floor(total / 60_000) % 60)}:${part(Math.floor(total / 1000) % 60)}${separator}${part(total % 1000, 3)}`;
}

/**
 * 行の並びを、字幕のファイルの中身に直す。既定は WebVTT。
 *
 * 開始の早い順に並べ直して書く（同じ開始は、渡した順）。文が空の行は書かない。文の中の空行は詰める（空行は、塊の区切りになる）。
 * WebVTT では、文の中の「-->」を「--&gt;」に直す（時間の行と取り違えられないように）。
 */
export function formatCaptions(cues: readonly CaptionCue[], format: CaptionFormat = 'vtt'): string {
  const blocks = [...cues]
    .sort((a, b) => a.start - b.start)
    .map((cue) => ({ ...cue, text: cue.text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== '').join('\n') }))
    .filter((cue) => cue.text !== '');
  if (format === 'srt') {
    return blocks.map((cue, index) => `${String(index + 1)}\n${stamp(cue.start, ',')} --> ${stamp(cue.end, ',')}\n${cue.text}\n`).join('\n');
  }
  return ['WEBVTT\n', ...blocks.map((cue) => `${stamp(cue.start, '.')} --> ${stamp(cue.end, '.')}\n${cue.text.replaceAll('-->', '--&gt;')}\n`)].join('\n');
}
