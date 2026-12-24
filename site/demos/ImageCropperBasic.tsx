import { useState, type ReactNode } from 'react';

import { Button, ImageCropper, Segmented, renderImage, type ImageCrop } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const PHOTO = 'media/photo-1.jpg';

export default function ImageCropperBasic(): ReactNode {
  const t = useDemoText('imageCropperBasic');
  const [aspect, setAspect] = useState('free');
  const [crop, setCrop] = useState<ImageCrop>();
  const [result, setResult] = useState<string>();

  return (
    <div className="s-demo-wide">
      <Segmented
        aria-label={t.aspect}
        options={[
          { value: 'free', label: t.free },
          { value: 'square', label: '1:1' },
          { value: 'wide', label: '16:9' },
        ]}
        value={aspect}
        onValueChange={setAspect}
      />
      <ImageCropper
        label={t.label}
        src={PHOTO}
        alt={t.alt}
        // t:aspect
        aspect={aspect === 'square' ? 1 : aspect === 'wide' ? 16 / 9 : undefined}
        // t:value
        onValueChange={setCrop}
      />
      <Button
        variant="primary"
        // t:render
        onAction={async () => {
          const blob = await renderImage(PHOTO, { crop, type: 'image/jpeg', quality: 0.9, maxSize: 640 });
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
