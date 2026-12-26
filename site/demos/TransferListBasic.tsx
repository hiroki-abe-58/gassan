import { useState, type ReactNode } from 'react';

import { TransferList } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const VALUES = ['read', 'comment', 'edit', 'publish', 'members', 'billing', 'export'];

export default function TransferListBasic(): ReactNode {
  const t = useDemoText('transferListBasic');
  const [roles, setRoles] = useState<string[]>(['read', 'billing']);
  // t:items
  const items = VALUES.map((value, index) => ({ value, label: t.labels[index] ?? value, description: t.descriptions[index], disabled: value === 'billing' }));

  return (
    <div className="s-demo-wide">
      <TransferList label={t.label} items={items} sourceLabel={t.source} targetLabel={t.target} value={roles} onValueChange={setRoles} />
      {/* t:summary */}
      <p className="s-demo-note">
        {t.granted} {roles.join(' ')} ({roles.length} / {items.length})
      </p>
    </div>
  );
}
