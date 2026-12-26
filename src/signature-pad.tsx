import { useId, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

import { Button } from './button';
import { useControllable } from './internal/controllable';
import { useUndoHistory } from './internal/history';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { SIGNATURE_UNIT, SIGNATURE_WEIGHT, signaturePath, signaturePoint, signatureWidth, type SignatureStroke } from './internal/signature';
import { useLabels } from './labels';

export interface SignaturePadProps extends DataAttributes {
  /** 部品の名前（読み上げ。「署名」「受け取りのサイン」など）。 */
  label: string;
  /** 署名の線。渡すと制御になる。 */
  value?: readonly SignatureStroke[];
  defaultValue?: readonly SignatureStroke[];
  /** 線を足した・戻した・消したとき。空の並びは、署名が無いこと。 */
  onValueChange?: (strokes: SignatureStroke[]) => void;
  /** 枠の横と縦の比（横 ÷ 縦）。既定 3。値は枠に対する割合なので、描き出すとき（signatureSvg）も同じ比を渡す。 */
  aspectRatio?: number;
  disabled?: boolean;
  className?: string;
}

const NO_STROKES: readonly SignatureStroke[] = [];

/** キーの 1 回で動く量（枠の高さに対する割合）。Shift で大きく動かす。 */
const STEP = 0.02;
const BIG_STEP = 0.1;

/** 前の点から、これより近い点は足さない（値を軽くする）。 */
const MIN_GAP = 0.003;

type Point = readonly [number, number];

interface Draft {
  points: readonly Point[];
  /** 引いているポインタ。キーで書いている間は null。 */
  pointerId: number | null;
}

const percent = (value: number): string => `${String(value * 100)}%`;

/**
 * 署名の欄。U-80。
 *
 * 枠の中を、指・ペン・マウスでなぞって署名する（電子契約・受け取りのサイン・同意）。値（SignatureStroke の並び）は、
 * 枠に対する割合で持つ線なので、画面の大きさに依らない。絵にするのは signatureSvg。
 * 書く面はボタンで、矢印キーで動かし、Space / Enter で書き始める・書き終える（引かずに書く手段）。
 * 手で書けない人のために、名前を打つ欄など、別の手段も並べること（利用側の責任）。
 */
export function SignaturePad({ label, value, defaultValue, onValueChange, aspectRatio = 3, disabled = false, className, ...rest }: SignaturePadProps): ReactNode {
  const labels = useLabels();
  const hintId = useId();
  const [strokes, setStrokes] = useControllable<readonly SignatureStroke[]>(value, defaultValue ?? NO_STROKES, (next) => onValueChange?.([...next]));
  const history = useUndoHistory<readonly SignatureStroke[]>();
  const [keyAt, setKeyAt] = useState<Point>([0.5, 0.5]);
  const [status, setStatus] = useState('');
  // 書きかけの線。合図の中ですぐ読むので ref にも持ち、描くために state にも持つ
  const [draft, setDraftState] = useState<Draft | null>(null);
  const draftRef = useRef<Draft | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const setDraft = (next: Draft | null): void => {
    draftRef.current = next;
    setDraftState(next);
  };

  /** 値を変えて、戻せるように前の値を取っておく。 */
  const commit = (next: readonly SignatureStroke[]): void => {
    history.record(strokes);
    setStrokes(next);
    setStatus(labels.signatureStatus(next.length));
  };
  const undo = (): void => {
    const target = history.undo(strokes);
    if (target === undefined) return;
    setStrokes(target);
    setStatus(labels.signatureStatus(target.length));
  };

  const extend = (points: readonly Point[]): void => {
    const current = draftRef.current;
    if (!current) return;
    const next = [...current.points];
    for (const at of points) {
      const last = next.at(-1);
      if (last && Math.abs(at[0] - last[0]) < MIN_GAP / aspectRatio && Math.abs(at[1] - last[1]) < MIN_GAP) continue;
      next.push(at);
    }
    if (next.length !== current.points.length) setDraft({ ...current, points: next });
  };
  /** 書きかけの線を終える。keep が false なら、捨てる。 */
  const finish = (keep: boolean): void => {
    const current = draftRef.current;
    if (!current) return;
    setDraft(null);
    if (keep) commit([...strokes, current.points]);
  };

  const pointAt = (clientX: number, clientY: number): Point | null => {
    const box = stageRef.current?.getBoundingClientRect();
    return box && box.width > 0 && box.height > 0 ? signaturePoint((clientX - box.left) / box.width, (clientY - box.top) / box.height) : null;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    const at = pointAt(event.clientX, event.clientY);
    // disabled の属性だけでは止まらない（ブラウザは、押せないボタンにも pointerdown を届ける。止まるのは click と mouse の合図だけ）
    if (disabled || event.button !== 0 || !at || draftRef.current) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDraft({ points: [at], pointerId: event.pointerId });
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (draftRef.current?.pointerId !== event.pointerId) return;
    // 速く引いたときは、1 回の合図に、間の点がまとめて入っている（使えるブラウザでは、線がなめらかになる）
    const between = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const events = between.length > 0 ? between : [event.nativeEvent];
    extend(events.map((each) => pointAt(each.clientX, each.clientY)).filter((at): at is Point => at !== null));
  };
  const endPointer = (keep: boolean) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (draftRef.current?.pointerId === event.pointerId) finish(keep);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && draftRef.current?.pointerId === null) {
      // やめるのは、書きかけの線だけ（外のモーダルは閉じさせない）
      event.preventDefault();
      event.stopPropagation();
      finish(false);
      return;
    }
    const distance = event.shiftKey ? BIG_STEP : STEP;
    // 横は、縦と同じ長さだけ動かす（枠は横に長い）
    const dx = (event.key === 'ArrowLeft' ? -distance : event.key === 'ArrowRight' ? distance : 0) / aspectRatio;
    const dy = event.key === 'ArrowUp' ? -distance : event.key === 'ArrowDown' ? distance : 0;
    if (dx === 0 && dy === 0) return;
    // ページを送らせない
    event.preventDefault();
    const at = signaturePoint(keyAt[0] + dx, keyAt[1] + dy);
    setKeyAt(at);
    if (draftRef.current?.pointerId === null) extend([at]);
  };
  /** キーで押したとき（Space / Enter）だけ、書き始める・書き終える。ポインタの click は、引く操作の方で扱っている。 */
  const onClick = (event: ReactMouseEvent<HTMLButtonElement>): void => {
    if (event.detail !== 0) return;
    if (draftRef.current?.pointerId === null) finish(true);
    else if (!draftRef.current) setDraft({ points: [keyAt], pointerId: null });
  };

  const width = signatureWidth(aspectRatio);
  const lines = draft ? [...strokes, draft.points] : strokes;
  const empty = lines.length === 0;
  const off = (enabled: boolean): true | undefined => (enabled ? undefined : true);

  return (
    <div {...domPassthrough(rest, 'SignaturePad')} className={className ? `g-sign ${className}` : 'g-sign'} role="group" aria-label={label}>
      <div ref={stageRef} className="g-sign-stage" style={{ '--g-sign-ratio': String(aspectRatio) } as CSSProperties} data-empty={empty ? '' : undefined} data-dragging={draft ? '' : undefined}>
        <svg className="g-sign-ink" viewBox={`0 0 ${String(width)} ${String(SIGNATURE_UNIT)}`} strokeWidth={SIGNATURE_WEIGHT} aria-hidden="true" focusable="false">
          {lines.map((stroke, index) => (
            <path key={index} d={signaturePath(stroke, aspectRatio)} />
          ))}
        </svg>
        {empty ? (
          <span className="g-sign-placeholder" aria-hidden="true">
            {labels.signaturePlaceholder}
          </span>
        ) : null}
        <button
          type="button"
          className="g-sign-surface"
          aria-label={labels.signatureSurface}
          aria-describedby={hintId}
          aria-pressed={draft?.pointerId === null}
          disabled={disabled}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer(true)}
          onPointerCancel={endPointer(false)}
          onKeyDown={onKeyDown}
          onClick={onClick}
          // 書きかけの線は、黙って捨てない
          onBlur={() => finish(true)}
        />
        <span className="g-sign-cursor" style={{ left: percent(keyAt[0]), top: percent(keyAt[1]) }} />
      </div>
      <p id={hintId} hidden>
        {labels.signatureKeys}
      </p>
      <p className="g-sr-only" role="status">
        {status}
      </p>
      <div className="g-sign-tools">
        <Button size="sm" variant="tertiary" aria-disabled={off(!disabled && history.canUndo)} onClick={undo}>
          {labels.richTextUndo}
        </Button>
        <Button size="sm" variant="tertiary" aria-disabled={off(!disabled && strokes.length > 0)} onClick={() => commit([])}>
          {labels.signatureClear}
        </Button>
      </div>
    </div>
  );
}
