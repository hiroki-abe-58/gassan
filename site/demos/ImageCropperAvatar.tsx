import type { ReactNode } from 'react';

import { ImageCropper } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function ImageCropperAvatar(): ReactNode {
  const t = useDemoText('imageCropperAvatar');

  return (
    <div className="s-demo-wide">
      <ImageCropper
        label={t.label}
        src="media/photo-3.jpg"
        alt={t.alt}
        // t:shape
        shape="round"
        // t:tools
        flip={false}
        fields={false}
      />
    </div>
  );
}
