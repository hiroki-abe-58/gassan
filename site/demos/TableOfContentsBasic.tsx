import type { ReactNode } from 'react';

import { Phrase, ScrollArea, TableOfContents } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function TableOfContentsBasic(): ReactNode {
  const t = useDemoText('tableOfContentsBasic');
  // t:items
  const items = [
    { id: 'toc-demo-install', title: t.install },
    // t:level
    { id: 'toc-demo-npm', title: t.npm, level: 3 as const },
    { id: 'toc-demo-cdn', title: t.cdn, level: 3 as const },
    { id: 'toc-demo-usage', title: t.usage },
    { id: 'toc-demo-faq', title: t.faq },
  ];

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 24, inlineSize: '100%', maxInlineSize: '46rem' }}>
      <div style={{ flex: '0 1 13rem' }}>
        <TableOfContents items={items} headingLevel={4} />
      </div>
      {/* t:scroller */}
      <ScrollArea label={t.bodyLabel} style={{ flex: '1 1 16rem', maxBlockSize: '15rem' }}>
        <h4 id="toc-demo-install">
          <Phrase>{t.install}</Phrase>
        </h4>
        <p>
          <Phrase>{t.installText}</Phrase>
        </p>
        <h5 id="toc-demo-npm">
          <Phrase>{t.npm}</Phrase>
        </h5>
        <p>
          <Phrase>{t.npmText}</Phrase>
        </p>
        <h5 id="toc-demo-cdn">
          <Phrase>{t.cdn}</Phrase>
        </h5>
        <p>
          <Phrase>{t.cdnText}</Phrase>
        </p>
        <h4 id="toc-demo-usage">
          <Phrase>{t.usage}</Phrase>
        </h4>
        <p>
          <Phrase>{t.usageText}</Phrase>
        </p>
        <h4 id="toc-demo-faq">
          <Phrase>{t.faq}</Phrase>
        </h4>
        <p>
          <Phrase>{t.faqText}</Phrase>
        </p>
      </ScrollArea>
    </div>
  );
}
