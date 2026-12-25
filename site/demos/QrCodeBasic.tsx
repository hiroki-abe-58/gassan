import { useState, type ReactNode } from 'react';

import { CopyButton, Field, Input, QrCode, Segmented, type QrLevel } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const LEVELS: readonly QrLevel[] = ['L', 'M', 'Q', 'H'];

export default function QrCodeBasic(): ReactNode {
  const t = useDemoText('qrCodeBasic');
  const [value, setValue] = useState('https://example.com/tickets/2026-1226-A12');
  const [level, setLevel] = useState<QrLevel>('M');

  return (
    <div className="s-demo-wide">
      <Field label={t.value} help={t.valueHelp}>
        {(control) => <Input {...control} type="url" name="ticket" autoComplete="off" value={value} onChange={(event) => setValue(event.target.value)} />}
      </Field>
      {/* t:level */}
      <Segmented
        aria-label={t.level}
        value={level}
        onValueChange={(next) => setLevel(LEVELS.find((candidate) => candidate === next) ?? 'M')}
        options={LEVELS.map((value) => ({ value, label: value }))}
      />
      {/* t:label */}
      <QrCode value={value} level={level} label={t.label} />
      {/* t:text */}
      <p className="s-demo-note">
        <code>{value}</code> <CopyButton value={value} label={t.copy} />
      </p>
    </div>
  );
}
