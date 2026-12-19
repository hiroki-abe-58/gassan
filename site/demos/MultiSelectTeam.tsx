import { useState, type ReactNode } from 'react';

import { Modal, Phrase } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

const IDS = ['sato', 'suzuki', 'takahashi', 'tanaka', 'ito', 'watanabe'];

export default function MultiSelectTeam(): ReactNode {
  const t = useDemoText('multiSelectTeam');
  const [assignees, setAssignees] = useState<string[]>(['sato']);
  const names = t.names;
  const readings = t.readings;
  const teams = t.teams;

  // t:keywords
  const members = IDS.map((value, index) => ({
    value,
    label: names[index] ?? value,
    keywords: [readings[index] ?? '', teams[index] ?? ''],
    disabled: value === 'watanabe',
  }));

  return (
    <div className="s-demo-wide">
      {/* t:value */}
      <Modal.Field label={t.label} help={t.help}>
        {(control) => (
          <Modal.MultiSelect {...control} name="assignees" options={members} value={assignees} onValueChange={setAssignees} placeholder={t.placeholder} />
        )}
      </Modal.Field>
      <p className="s-demo-note" role="status">
        <Phrase>{assignees.length === 0 ? t.none : fmt(t.count, String(assignees.length))}</Phrase>
      </p>
    </div>
  );
}
