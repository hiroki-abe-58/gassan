import type { ReactNode } from 'react';

import { DiffView } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function DiffBasic(): ReactNode {
  const t = useDemoText('diffBasic');
  return (
    <div className="s-demo-wide">
      {/* t:label */}
      <DiffView before={t.before} after={t.after} label={t.label} context={1} />
    </div>
  );
}
