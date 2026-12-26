import { useState, type ReactNode } from 'react';

import { Phrase, Scheduler, type SchedulerEvent } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

/** 今日から offset 日後の日付（YYYY-MM-DD）。 */
function dayFrom(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('sv-SE');
}

/** 埋まっている枠（今日からの日数と、始まりの時）。 */
const TAKEN: readonly (readonly [number, number])[] = [
  [0, 10],
  [0, 14],
  [1, 11],
  [1, 15],
  [2, 13],
  [3, 10],
  [3, 16],
];
const hour = (value: number): string => `${String(value).padStart(2, '0')}:00`;
/** 週の始まりを今日にして、今日からの 7 日を出す。 */
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

export default function SchedulerBooking(): ReactNode {
  const t = useDemoText('schedulerBooking');
  const [picked, setPicked] = useState<{ start: string; end: string } | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const taken: SchedulerEvent[] = TAKEN.map(([offset, at]) => ({
    id: `taken-${String(offset)}-${String(at)}`,
    title: t.taken,
    start: `${dayFrom(offset)}T${hour(at)}`,
    end: `${dayFrom(offset)}T${hour(at + 1)}`,
  }));
  const events: SchedulerEvent[] = [
    ...taken,
    { id: 'closed', title: t.closed, start: dayFrom(4) },
    ...(picked ? [{ id: 'yours', title: t.yours, start: picked.start, end: picked.end, color: '#0a7755' }] : []),
  ];

  return (
    <div className="s-sched-demo">
      <Scheduler
        label={t.label}
        events={events}
        views={['week', 'day']}
        firstDayOfWeek={WEEKDAYS[new Date().getDay()]}
        // t:hours
        dayStart="09:00"
        dayEnd="19:00"
        slotMinutes={60}
        scrollTime="09:00"
        // t:slot
        onSlotSelect={(slot) => {
          if (slot.allDay) return;
          if (taken.some((event) => event.start === slot.start) || slot.start.startsWith(dayFrom(4))) {
            setNote(t.full);
            return;
          }
          setPicked({ start: slot.start, end: slot.end });
          setNote(fmt(t.picked, slot.start.replace('T', ' ')));
        }}
      />
      <p className="s-demo-note">
        <Phrase>{note ?? t.hint}</Phrase>
      </p>
    </div>
  );
}
