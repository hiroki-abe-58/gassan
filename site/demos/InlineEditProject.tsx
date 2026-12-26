import { useState, type ReactNode } from 'react';

import { InlineEdit } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export default function InlineEditProject(): ReactNode {
  const t = useDemoText('inlineEditProject');
  const [title, setTitle] = useState(t.titleValue);
  const [summary, setSummary] = useState('');

  return (
    <div className="s-demo-wide">
      <h3 className="s-inline-title">
        {/* t:save */}
        <InlineEdit
          label={t.title}
          value={title}
          onSave={async (next) => {
            await wait(600);
            if (next.trim() === '') return { error: t.titleEmpty };
            setTitle(next.trim());
            return undefined;
          }}
        />
      </h3>
      {/* t:multiline */}
      <InlineEdit label={t.summary} value={summary} placeholder={t.summaryPlaceholder} multiline onSave={setSummary} />
      <dl className="s-inline-meta">
        <dt>{t.owner}</dt>
        <dd>
          {/* t:readOnly */}
          <InlineEdit label={t.owner} value={t.ownerValue} readOnly />
        </dd>
      </dl>
    </div>
  );
}
