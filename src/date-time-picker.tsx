import { useRef, useState, type ReactNode } from 'react';

import { ModalDatePicker, type CalendarOptions } from './date-picker';
import type { ControlAria } from './fields';
import { useControllable, useFormReset } from './internal/controllable';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { ModalTimePicker } from './time-picker';

export interface ModalDateTimePickerProps extends ControlAria, DataAttributes, Omit<CalendarOptions, 'min' | 'max'> {
  /** 'YYYY-MM-DDTHH:mm'（その土地の時計の日時。時間帯は持たない）。null は未選択。渡すと制御になる。 */
  value?: string | null;
  defaultValue?: string | null;
  /** 日付と時刻がそろったときに呼ぶ。 */
  onValueChange?: (value: string) => void;
  /** 選べる最初の日時（'YYYY-MM-DDTHH:mm'）。 */
  min?: string;
  /** 選べる最後の日時。 */
  max?: string;
  /** 分の刻み（1〜60 分）。既定 5。 */
  step?: number;
  /** 12 時間制か 24 時間制か。省略すると labels.locale の慣習。 */
  hourCycle?: 'h12' | 'h23';
  /** 日付を先に選んだときに入れておく時刻（'HH:mm'）。省くと、時刻を選ぶまで値にならない。 */
  defaultTime?: string;
  disabled?: boolean;
  /** 渡すと hidden input を置き、ネイティブの form 送信に 'YYYY-MM-DDTHH:mm' を載せる（そろうまでは空）。 */
  name?: string;
  className?: string;
}

interface Parts {
  date: string | null;
  time: string | null;
}

const EMPTY: Parts = { date: null, time: null };

const split = (value: string | null): Parts => {
  const match = value === null ? null : /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(value);
  return match ? { date: match[1] ?? null, time: match[2] ?? null } : EMPTY;
};

/**
 * 日付と時刻を 1 つの値で選ぶ。I-39。
 *
 * 日付の欄（I-13）と時刻の欄（I-20）を並べ、2 つがそろったときに 'YYYY-MM-DDTHH:mm' を渡す（input の
 * datetime-local と同じ形。時間帯は持たないので、利用側が決める）。Field の名前は日付の欄に付き、時刻の欄は
 * labels.time を名前にする（aria-label / aria-labelledby で名前を渡したときは、2 つを囲む group の名前にもなる）。
 * min / max は日時で受け、日付の欄にはその日を、時刻の欄には端の日を選んでいる間だけその時刻を渡す。
 * 日付を変えて時刻が外に出たら、端の日時へ寄せる。
 */
export function ModalDateTimePicker({
  value,
  defaultValue = null,
  onValueChange,
  min,
  max,
  step,
  hourCycle,
  defaultTime,
  disabled = false,
  name,
  firstDayOfWeek,
  isDateDisabled,
  holidays,
  marks,
  showToday,
  id,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  ...rest
}: ModalDateTimePickerProps): ReactNode {
  const labels = useLabels();
  const rootRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useControllable<string | null>(value, defaultValue, (next) => next !== null && onValueChange?.(next), rootRef);
  /** 片方だけを選んだ状態。そろうまでは値にしない。 */
  const [pending, setPending] = useState<Parts>(EMPTY);
  // form の reset では、片方だけ選んだ分も捨てる
  useFormReset(rootRef, () => setPending(EMPTY));
  const chosen = split(current);
  const date = chosen.date ?? pending.date;
  const time = chosen.time ?? pending.time;
  const lower = split(min ?? null);
  const upper = split(max ?? null);

  const change = (next: Parts): void => {
    if (next.date === null || next.time === null) {
      setPending(next);
      return;
    }
    const joined = `${next.date}T${next.time}`;
    setPending(EMPTY);
    // 形が同じ（桁をそろえた日時）なので、文字の順で前後を比べられる
    setCurrent(min !== undefined && joined < min ? min.slice(0, 16) : max !== undefined && joined > max ? max.slice(0, 16) : joined);
  };

  return (
    <div
      {...domPassthrough(rest, 'Modal.DateTimePicker')}
      ref={rootRef}
      className={className ? `g-datetime ${className}` : 'g-datetime'}
      role={ariaLabel || ariaLabelledBy ? 'group' : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    >
      <ModalDatePicker
        id={id}
        className="g-datetime-date"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-required={ariaRequired}
        value={date}
        onValueChange={(next) => change({ date: next, time: time ?? defaultTime ?? null })}
        min={lower.date ?? undefined}
        max={upper.date ?? undefined}
        firstDayOfWeek={firstDayOfWeek}
        isDateDisabled={isDateDisabled}
        holidays={holidays}
        marks={marks}
        showToday={showToday}
        disabled={disabled}
      />
      <ModalTimePicker
        className="g-datetime-time"
        aria-label={labels.time}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-required={ariaRequired}
        value={time}
        onValueChange={(next) => change({ date, time: next })}
        min={date !== null && date === lower.date ? (lower.time ?? undefined) : undefined}
        max={date !== null && date === upper.date ? (upper.time ?? undefined) : undefined}
        step={step}
        hourCycle={hourCycle}
        disabled={disabled}
      />
      {name ? <input type="hidden" name={name} value={current ?? ''} /> : null}
    </div>
  );
}
