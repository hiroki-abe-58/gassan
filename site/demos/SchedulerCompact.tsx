import { useState, type ReactNode } from 'react';

import { Phrase, Scheduler, type SchedulerEvent } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

/** 今日から offset 日後の日付（YYYY-MM-DD）。 */
function dayFrom(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('sv-SE');
}

/** 予定の日（今日からの日数）と、時刻（無ければ終日）。 */
const PLAN: readonly (readonly [number, string | null])[] = [
  [0, '10:00'],
  [0, '17:00'],
  [3, null],
  [6, '08:00'],
  [9, null],
];

export default function SchedulerCompact(): ReactNode {
  const t = useDemoText('schedulerCompact');
  const titles = t.titles;
  const [opened, setOpened] = useState<string | null>(null);
  const events: SchedulerEvent[] = PLAN.map(([offset, time], index) => ({
    id: String(index),
    title: titles[index] ?? '',
    start: time ? `${dayFrom(offset)}T${time}` : dayFrom(offset),
  }));

  return (
    <div className="s-sched-narrow">
      {/* t:views */}
      <Scheduler label={t.label} events={events} views={['month', 'agenda']} onEventSelect={(event) => setOpened(event.title)} />
      <p className="s-demo-note">
        <Phrase>{opened ? fmt(t.opened, opened) : t.hint}</Phrase>
      </p>
    </div>
  );
}
