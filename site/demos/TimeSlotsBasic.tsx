import { useState, type ReactNode } from 'react';

import { Modal, Phrase, TimeSlots } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

export default function TimeSlotsBasic(): ReactNode {
  const t = useDemoText('timeSlotsBasic');
  // t:value
  const [time, setTime] = useState<string | null>(null);

  return (
    <div className="s-demo-wide">
      <Modal.Fieldset label={t.label} required requiredBadge={false}>
        <TimeSlots
          value={time}
          onValueChange={setTime}
          slots={[
            { time: '10:00' },
            { time: '10:30' },
            // t:taken
            { time: '11:00', disabled: true },
            { time: '13:00' },
            // t:note
            { time: '14:00', note: t.fewLeft },
            { time: '15:30' },
            { time: '17:00', disabled: true },
            { time: '18:00' },
          ]}
        />
      </Modal.Fieldset>
      <p className="s-demo-note">
        <Phrase>{time ? fmt(t.selected, time) : t.empty}</Phrase>
      </p>
    </div>
  );
}
