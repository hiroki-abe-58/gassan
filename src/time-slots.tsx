import type { ReactNode } from 'react';

import { RadioCards, type GroupAria } from './choices';
import type { DataAttributes } from './internal/passthrough';
import { hourCycleOf, parseTime, timeAsDate, timeFormatter } from './internal/times';
import { useLabels } from './labels';

export interface TimeSlot {
  /** 始まる時刻。'HH:mm'（24 時間）。 */
  time: string;
  /** 埋まっている枠。見せるが、選べない。 */
  disabled?: boolean;
  /** 時刻の下の補足（「残り 1」）。説明として読み上げる。 */
  note?: ReactNode;
}

export interface TimeSlotsProps extends GroupAria, DataAttributes {
  /** 枠。渡した順に並べる。 */
  slots: readonly TimeSlot[];
  /** 選んでいる枠の time。 */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (time: string) => void;
  /** 12 時間制か 24 時間制か。省略すると labels.locale の慣習。値はどちらでも 24 時間の 'HH:mm'。 */
  hourCycle?: 'h12' | 'h23';
  /** 省略すると自動で付く。フォームで送るなら渡す。 */
  name?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

/**
 * 時刻の枠から 1 つ選ぶ。I-45。予約の空き・配達の時間帯・面談の候補に使う。
 *
 * 中身は chip の形の RadioCards（I-44）で、キー操作・フォームでの送信・選んでいることの示し方は同じ。
 * 枠は同じ幅の列に並べ、時刻の書き方は Intl に任せる（「09:00」「午前9:00」「9:00 AM」）。
 * 埋まっている枠は disabled にして残す（消すと、空いていた枠が埋まったのか、初めから無い時刻なのかが分からない）。
 * 束の名前は Modal.Fieldset の legend か、aria-label で付ける。
 */
export function TimeSlots({ slots, hourCycle, className, ...group }: TimeSlotsProps): ReactNode {
  const { locale } = useLabels();
  const cycle = hourCycle ?? hourCycleOf(locale);
  const format = timeFormatter(locale, cycle);
  const classes = cycle === 'h12' ? 'g-slots g-slots-h12' : 'g-slots';
  return (
    <RadioCards
      {...group}
      variant="chip"
      className={className ? `${classes} ${className}` : classes}
      options={slots.map((slot) => {
        const total = parseTime(slot.time);
        return { value: slot.time, label: total === null ? slot.time : format.format(timeAsDate(total)), description: slot.note, disabled: slot.disabled };
      })}
    />
  );
}
