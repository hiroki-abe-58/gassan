import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { Button } from './button';
import type { CaptionCue } from './captions';
import { ModalInput, ModalTextarea } from './inputs';
import { warnDuplicateKeys } from './internal/dom';
import { Icon } from './internal/icons';
import { useLiveStatus } from './internal/live-status';
import { clockOf, digitsOf, parseClock } from './internal/media';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';

/** 何を変えたか。 */
export interface CaptionChange {
  id: string;
  kind: 'start' | 'end' | 'text' | 'add' | 'remove';
}

export interface CaptionEditorProps extends DataAttributes {
  /** 編集の面の名前（読み上げ。「字幕」など）。 */
  label: string;
  /** 字幕の行。並びは渡した順のまま描く（時間で並べ替えない。打っている行が動かないように）。 */
  cues: readonly CaptionCue[];
  /** 変えたとき。next は変えた後の並び。受け取って cues を更新する（部品は値を持たない）。 */
  onCuesChange: (next: CaptionCue[], change: CaptionChange) => void;
  /** 全体の長さ（秒）。渡すと、時間をこの中に収める。 */
  duration?: number;
  /** いまの再生位置（秒）。渡すと、その時間に出ている行に印を付け、「足す」はこの位置に行を作る。 */
  currentTime?: number;
  /** 行の「ここへ移動」を押したとき（行の開始の時間）。渡した行にだけ、ボタンを出す。 */
  onSeek?: (time: number) => void;
  /** 時間の刻み（秒）。↑↓ で動かす幅と、時間の表記の小数の桁を決める。既定 0.1。 */
  step?: number;
  className?: string;
}

/** 足した行の長さ（秒）。 */
const NEW_LENGTH = 2;

/** 1000 分の 1 秒にそろえる（0.1 を足し重ねた端数を落とす）。 */
const tidy = (seconds: number): number => Math.round(seconds * 1000) / 1000;

interface TimeFieldProps {
  id: string;
  value: number;
  digits: number;
  withHours: boolean;
  step: number;
  max: number;
  invalid: boolean;
  describedBy: string | undefined;
  onCommit: (value: number) => void;
}

/**
 * 時間の欄。「1:23.4」の形で見せ、打った文字は、フォーカスを外すか Enter で読み取る（「83.4」「0:01:23.4」も受ける）。
 * 読めなければ、元の値に戻す。↑↓ は、刻み 1 つぶん動かす。
 */
function TimeField({ id, value, digits, withHours, step, max, invalid, describedBy, onCommit }: TimeFieldProps): ReactNode {
  // 打っている間だけ持つ文字。null は、値をそのまま見せている
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (next: number): void => {
    setDraft(null);
    const fitted = tidy(Math.min(max, Math.max(0, next)));
    if (fitted !== value) onCommit(fitted);
  };
  const read = (): void => {
    if (draft === null) return;
    const parsed = parseClock(draft);
    if (parsed === null) setDraft(null);
    else commit(parsed);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') read();
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const from = (draft === null ? null : parseClock(draft)) ?? value;
    commit(from + (event.key === 'ArrowUp' ? step : -step));
  };
  return (
    <ModalInput
      id={id}
      className="g-caption-time"
      autoComplete="off"
      value={draft ?? clockOf(value, withHours, digits)}
      aria-invalid={invalid || (draft !== null && parseClock(draft) === null) || undefined}
      aria-describedby={describedBy}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={read}
      onKeyDown={onKeyDown}
    />
  );
}

/**
 * 字幕の編集。U-73。
 *
 * 時間つきの字幕の行（開始・終了・本文）を、一覧で直す。行は名前のあるまとまり（「字幕 3」）で、欄はどれも標準の入力欄。
 * 部品は値を持たず、並べ替えもしない。変えた後の並びを知らせるので、利用側が cues を更新する。
 * 終了が開始より後でない行と、前の行に重なる行には、行の下に知らせを出す（直すのは人。部品は値を勝手に変えない）。
 * 足したら新しい行の本文へ、消したら次の行の本文へ、フォーカスを移す。
 * ファイルとの行き来は parseCaptions / formatCaptions（WebVTT・SRT）。
 */
export function CaptionEditor({ label, cues, onCuesChange, duration, currentTime, onSeek, step = 0.1, className, ...rest }: CaptionEditorProps): ReactNode {
  const labels = useLabels();
  const base = useId();
  const [status, tell] = useLiveStatus();
  const bodies = useRef(new Map<string, HTMLTextAreaElement>());
  const addButton = useRef<HTMLButtonElement>(null);
  // 頼んだ追加・削除。並びが変わった後に、受け入れられていたら、フォーカスを focus（行の id。null は「足す」のボタン）へ
  // 移して、message を読み上げる。受け入れられなかったら、何もしない（部品は値を持たないので、決めるのは利用側）
  const asked = useRef<{ kind: 'add' | 'remove'; id: string; focus: string | null; message: string } | undefined>(undefined);
  warnDuplicateKeys(
    'CaptionEditor',
    'cues の id',
    cues.map((cue) => cue.id),
  );

  useEffect(() => {
    const request = asked.current;
    if (!request) return;
    asked.current = undefined;
    if (cues.some((cue) => cue.id === request.id) !== (request.kind === 'add')) return;
    (request.focus === null ? addButton.current : bodies.current.get(request.focus))?.focus();
    tell(request.message);
  }, [cues, tell]);

  const digits = digitsOf(step);
  const max = duration ?? Number.POSITIVE_INFINITY;
  const withHours = (duration ?? Math.max(0, ...cues.map((cue) => cue.end))) >= 3600;

  const patch = (id: string, kind: 'start' | 'end' | 'text', values: Partial<CaptionCue>): void => {
    onCuesChange(
      cues.map((cue) => (cue.id === id ? { ...cue, ...values } : cue)),
      { id, kind },
    );
  };

  const add = (): void => {
    // いまの再生位置が分かれば、そこに、時間の順に合う所へ。分からなければ、最後の行の後ろへ
    const found = currentTime === undefined ? -1 : cues.findIndex((cue) => cue.start > currentTime);
    const index = found === -1 ? cues.length : found;
    const wanted = Math.max(0, currentTime ?? cues[cues.length - 1]?.end ?? 0);
    // 終わりちょうど（再生し終えた後）に足すと、長さ 0 の行になる。そのときは、終わりの手前に置く
    const start = tidy(wanted >= max ? Math.max(0, max - NEW_LENGTH) : wanted);
    let number = cues.length + 1;
    while (cues.some((cue) => cue.id === `c${String(number)}`)) number += 1;
    const cue: CaptionCue = { id: `c${String(number)}`, start, end: tidy(Math.min(max, start + NEW_LENGTH)), text: '' };
    asked.current = { kind: 'add', id: cue.id, focus: cue.id, message: labels.captionAdded(index + 1) };
    onCuesChange([...cues.slice(0, index), cue, ...cues.slice(index)], { id: cue.id, kind: 'add' });
  };

  const remove = (id: string, index: number): void => {
    asked.current = { kind: 'remove', id, focus: (cues[index + 1] ?? cues[index - 1])?.id ?? null, message: labels.captionRemoved(index + 1) };
    onCuesChange(
      cues.filter((cue) => cue.id !== id),
      { id, kind: 'remove' },
    );
  };

  return (
    <div {...domPassthrough(rest, 'CaptionEditor')} className={className ? `g-captions ${className}` : 'g-captions'} role="group" aria-label={label}>
      {cues.length === 0 ? (
        <p className="g-help">{labels.captionEmpty}</p>
      ) : (
        <ol className="g-captions-list">
          {cues.map((cue, index) => {
            const id = `${base}-${String(index)}`;
            const backwards = cue.end <= cue.start;
            const previous = cues[index - 1];
            const overlaps = previous !== undefined && cue.start < previous.end;
            const noteId = backwards || overlaps ? `${id}-note` : undefined;
            return (
              <li key={cue.id}>
                <div
                  className="g-caption"
                  role="group"
                  aria-label={labels.captionRow(index + 1)}
                  aria-current={currentTime !== undefined && cue.start <= currentTime && currentTime < cue.end ? 'true' : undefined}
                >
                  <span className="g-caption-index" aria-hidden="true">
                    {index + 1}
                  </span>
                  <div className="g-caption-field">
                    <label className="g-caption-label" htmlFor={`${id}-start`}>
                      {labels.captionStart}
                    </label>
                    <TimeField
                      id={`${id}-start`}
                      value={cue.start}
                      digits={digits}
                      withHours={withHours}
                      step={step}
                      max={max}
                      invalid={backwards}
                      describedBy={noteId}
                      onCommit={(start) => patch(cue.id, 'start', { start })}
                    />
                  </div>
                  <div className="g-caption-field">
                    <label className="g-caption-label" htmlFor={`${id}-end`}>
                      {labels.captionEnd}
                    </label>
                    <TimeField
                      id={`${id}-end`}
                      value={cue.end}
                      digits={digits}
                      withHours={withHours}
                      step={step}
                      max={max}
                      invalid={backwards}
                      describedBy={noteId}
                      onCommit={(end) => patch(cue.id, 'end', { end })}
                    />
                  </div>
                  <div className="g-caption-field g-caption-body">
                    <label className="g-caption-label" htmlFor={`${id}-text`}>
                      {labels.captionText}
                    </label>
                    <ModalTextarea
                      id={`${id}-text`}
                      ref={(node) => {
                        if (node) bodies.current.set(cue.id, node);
                        else bodies.current.delete(cue.id);
                      }}
                      rows={2}
                      value={cue.text}
                      onChange={(event) => patch(cue.id, 'text', { text: event.target.value })}
                    />
                  </div>
                  <div className="g-caption-actions">
                    {onSeek ? (
                      <Button size="sm" variant="tertiary" onClick={() => onSeek(cue.start)}>
                        {labels.captionSeek}
                      </Button>
                    ) : null}
                    <Button size="sm" variant="tertiary" onClick={() => remove(cue.id, index)}>
                      {labels.captionRemove}
                    </Button>
                  </div>
                  {noteId === undefined ? null : (
                    <p id={noteId} className={backwards ? 'g-error g-caption-note' : 'g-help g-caption-note'}>
                      {backwards ? labels.captionEndBeforeStart : labels.captionOverlap}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <div>
        <Button ref={addButton} iconStart={<Icon name="plus" />} onClick={add}>
          {labels.captionAdd}
        </Button>
      </div>
      {status}
    </div>
  );
}
