import { useState, type ReactNode } from 'react';

import { Modal } from '@genelab/gassan';
import { useDemoText } from '../i18n';

/** 端末の時刻での今日から days 日後（YYYY-MM-DD）。 */
function localISO(days = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString('sv-SE');
}

export default function DateTimeEvent(): ReactNode {
  const t = useDemoText('dateTimeEvent');
  const [start, setStart] = useState<string | null>(`${localISO(1)}T10:00`);
  const [end, setEnd] = useState<string | null>(null);

  return (
    <div className="s-demo-wide">
      {/* t:value */}
      <Modal.Field label={t.start} required>
        {(control) => <Modal.DateTimePicker {...control} value={start} onValueChange={setStart} min={`${localISO()}T00:00`} step={15} />}
      </Modal.Field>
      {/* t:min */}
      <Modal.Field label={t.end} help={t.endHelp}>
        {(control) => (
          <Modal.DateTimePicker {...control} value={end} onValueChange={setEnd} min={start ?? undefined} defaultTime={start?.slice(11)} step={15} />
        )}
      </Modal.Field>
      <output className="s-demo-log">{JSON.stringify({ start, end })}</output>
    </div>
  );
}
