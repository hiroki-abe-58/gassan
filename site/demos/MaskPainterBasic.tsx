import { useState, type ReactNode } from 'react';

import { Button, MaskPainter, renderMask, type MaskStroke } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const PHOTO = 'media/photo-1.jpg';

export default function MaskPainterBasic(): ReactNode {
  const t = useDemoText('maskPainterBasic');
  // t:value
  const [strokes, setStrokes] = useState<MaskStroke[]>([
    {
      tool: 'brush',
      size: 0.1,
      points: [
        [0.32, 0.42],
        [0.45, 0.5],
        [0.6, 0.46],
        [0.7, 0.36],
      ],
    },
  ]);
  const [result, setResult] = useState<string>();

  return (
    <div className="s-demo-wide">
      <MaskPainter src={PHOTO} alt={t.alt} label={t.label} value={strokes} onValueChange={setStrokes} />
      <Button
        variant="primary"
        // t:render
        onAction={async () => {
          const blob = await renderMask(strokes, { width: 1280, height: 960 });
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
