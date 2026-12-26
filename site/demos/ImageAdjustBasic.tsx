import { useState, type ReactNode } from 'react';

import { Button, ImageAdjustPanel, ImagePreview, NO_ADJUSTMENTS, renderImage, type ImageAdjustments } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const PHOTO = 'media/photo-2.jpg';

export default function ImageAdjustBasic(): ReactNode {
  const t = useDemoText('imageAdjustBasic');
  const [adjustments, setAdjustments] = useState<ImageAdjustments>(NO_ADJUSTMENTS);
  const [result, setResult] = useState<string>();

  return (
    <div className="s-demo-wide">
      <ImagePreview
        src={PHOTO}
        alt={t.alt}
        // t:preview
        adjustments={adjustments}
      />
      <ImageAdjustPanel
        label={t.label}
        // t:value
        value={adjustments}
        onValueChange={setAdjustments}
      />
      <Button
        variant="primary"
        // t:render
        onAction={async () => {
          const blob = await renderImage(PHOTO, { adjustments, type: 'image/jpeg', quality: 0.9, maxSize: 640 });
          setResult((old) => {
            if (old) URL.revokeObjectURL(old);
            return URL.createObjectURL(blob);
          });
        }}
      >
        {t.render}
      </Button>
      {result ? <img src={result} alt={t.resultAlt} /> : null}
    </div>
  );
}
