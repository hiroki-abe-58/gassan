import type { ReactNode } from 'react';

import { ImageCompare } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function ImageCompareGrade(): ReactNode {
  const t = useDemoText('imageCompareGrade');
  return (
    <div className="s-demo-wide">
      <ImageCompare
        label={t.label}
        // t:tags
        before={{ src: 'media/edit-before.jpg', alt: t.beforeAlt, label: t.beforeTag }}
        after={{ src: 'media/edit-after.jpg', alt: t.afterAlt, label: t.afterTag }}
        // t:start
        defaultValue={40}
      />
    </div>
  );
}
