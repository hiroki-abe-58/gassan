import { useState, type ReactNode } from 'react';

import { Modal, Phrase, Scheduler, type SchedulerEvent } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

/** 今日から offset 日後の日付（YYYY-MM-DD）。見本の予定を、開いた日の前後に置く。 */
function dayFrom(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString('sv-SE');
}

/** 窓で変えている日時。 */
interface Draft {
  id: string;
  allDay: boolean;
  day: string;
  lastDay: string;
  from: string;
  to: string;
}

export default function SchedulerTeam(): ReactNode {
  const t = useDemoText('schedulerTeam');
  const titles = t.titles;
  // t:events
  const [events, setEvents] = useState<SchedulerEvent[]>(() => [
    { id: 'standup', title: titles[0] ?? '', start: `${dayFrom(0)}T09:30`, end: `${dayFrom(0)}T10:00` },
    { id: 'review', title: titles[1] ?? '', start: `${dayFrom(0)}T10:00`, end: `${dayFrom(0)}T11:30`, color: '#0a7755' },
    { id: 'lunch', title: titles[2] ?? '', start: `${dayFrom(1)}T12:00`, end: `${dayFrom(1)}T13:00` },
    { id: 'trip', title: titles[3] ?? '', start: dayFrom(2), end: dayFrom(4), color: '#b45309' },
    { id: 'release', title: titles[4] ?? '', start: dayFrom(4), locked: true },
    { id: 'retro', title: titles[5] ?? '', start: `${dayFrom(-2)}T15:00`, end: `${dayFrom(-2)}T16:00`, color: '#7c3aed' },
    { id: 'interview', title: titles[6] ?? '', start: `${dayFrom(0)}T13:30`, end: `${dayFrom(0)}T14:30`, color: '#7c3aed' },
  ]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const update = (id: string, start: string, end: string): void => {
    setEvents((current) => current.map((event) => (event.id === id ? { ...event, start, end } : event)));
    setNote(fmt(t.changed, events.find((event) => event.id === id)?.title ?? ''));
  };

  return (
    <div className="s-sched-demo">
      <Scheduler
        label={t.label}
        events={events}
        // t:change
        onEventChange={(change) => update(change.event.id, change.start, change.end)}
        // t:select
        onEventSelect={(event) => {
          if (event.locked) {
            setNote(fmt(t.locked, event.title));
            return;
          }
          const end = event.end ?? event.start;
          setDraft({
            id: event.id,
            allDay: !event.start.includes('T'),
            day: event.start.slice(0, 10),
            lastDay: end.slice(0, 10),
            from: event.start.slice(11),
            to: end.slice(11),
          });
          setOpen(true);
        }}
      />
      <p className="s-demo-note">
        <Phrase>{note ?? t.hint}</Phrase>
      </p>

      <Modal.Root kind="form" open={open} onOpenChange={setOpen}>
        <Modal.Header>
          <Modal.Controls end={<Modal.Close />} />
          <Modal.Title>{t.editTitle}</Modal.Title>
        </Modal.Header>
        {draft ? (
          <Modal.Body>
            <Modal.Field label={t.day} required>
              {(control) => <Modal.DatePicker {...control} value={draft.day} onValueChange={(day) => setDraft({ ...draft, day })} />}
            </Modal.Field>
            {draft.allDay ? (
              <Modal.Field label={t.lastDay} required>
                {(control) => (
                  <Modal.DatePicker {...control} value={draft.lastDay} min={draft.day} onValueChange={(lastDay) => setDraft({ ...draft, lastDay })} />
                )}
              </Modal.Field>
            ) : (
              <>
                <Modal.Field label={t.from} required>
                  {(control) => <Modal.TimePicker {...control} value={draft.from} step={15} onValueChange={(from) => setDraft({ ...draft, from })} />}
                </Modal.Field>
                <Modal.Field label={t.to} required>
                  {(control) => (
                    <Modal.TimePicker {...control} value={draft.to} step={15} min={draft.from} onValueChange={(to) => setDraft({ ...draft, to })} />
                  )}
                </Modal.Field>
              </>
            )}
          </Modal.Body>
        ) : null}
        <Modal.Footer>
          <Modal.Button variant="tertiary" closeOnClick="close-button">
            {t.cancel}
          </Modal.Button>
          <Modal.Button
            variant="primary"
            closeOnClick="submit"
            onClick={() => {
              if (!draft) return;
              if (draft.allDay) update(draft.id, draft.day, draft.lastDay < draft.day ? draft.day : draft.lastDay);
              else update(draft.id, `${draft.day}T${draft.from}`, `${draft.day}T${draft.to}`);
            }}
          >
            {t.save}
          </Modal.Button>
        </Modal.Footer>
      </Modal.Root>
    </div>
  );
}
