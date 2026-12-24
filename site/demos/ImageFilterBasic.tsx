import { useState, type ReactNode } from 'react';

import { IMAGE_FILTERS, ImageFilterPicker, ImagePreview, type ImageFilter } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const PHOTO = 'media/photo-4.jpg';

export default function ImageFilterBasic(): ReactNode {
  const t = useDemoText('imageFilterBasic');
  const [filter, setFilter] = useState<ImageFilter>();
  // t:filters
  const filters: ImageFilter[] = [...IMAGE_FILTERS, { id: 'dusk', label: t.dusk, adjustments: { warmth: 30, tint: 25, contrast: 10, fade: 25 } }];

  return (
    <div className="s-demo-wide">
      <ImagePreview src={PHOTO} alt={t.alt} filter={filter} />
      <ImageFilterPicker
        label={t.label}
        src={PHOTO}
        filters={filters}
        // t:value
        onValueChange={(_id, next) => setFilter(next)}
      />
    </div>
  );
}
