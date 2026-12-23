import type { ReactNode } from 'react';

import { ArticleFeedback, toast } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function ArticleFeedbackBasic(): ReactNode {
  const t = useDemoText('articleFeedbackBasic');

  return (
    <div className="s-demo-wide">
      <ArticleFeedback
        // t:vote
        onVote={() => {
          toast(t.voted);
        }}
        // t:comment
        onComment={() => {
          toast(t.commented);
        }}
      >
        {/* t:children */}
        <a href="#/preview/contact">{t.contact}</a>
      </ArticleFeedback>
    </div>
  );
}
