import type { ReactNode } from 'react';

import { ImageZoom } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function ImageZoomPhoto(): ReactNode {
  const t = useDemoText('imageZoomPhoto');
  return (
    <div className="s-demo-wide">
      {/* t:size */}
      <ImageZoom src="media/photo-2.jpg" alt={t.alt} width={1280} height={960} />
    </div>
  );
}
