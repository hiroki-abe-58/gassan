import { useEffect, useState, type ReactNode } from 'react';

import {
  ImageAdjustPanel,
  ImageHistogram,
  ImagePreview,
  NO_ADJUSTMENTS,
  Segmented,
  readImageHistogram,
  type ImageAdjustments,
  type ImageHistogramData,
} from '@genelab/gassan';
import { useDemoText } from '../i18n';

const PHOTO = 'media/photo-4.jpg';

export default function ImageHistogramBasic(): ReactNode {
  const t = useDemoText('imageHistogramBasic');
  const [adjustments, setAdjustments] = useState<ImageAdjustments>(NO_ADJUSTMENTS);
  const [channels, setChannels] = useState('luma');
  const [data, setData] = useState<ImageHistogramData | null>(null);

  useEffect(() => {
    let stale = false;
    // t:read
    void readImageHistogram(PHOTO, { adjustments }).then((next) => {
      if (!stale) setData(next);
    });
    return () => {
      stale = true;
    };
  }, [adjustments]);

  return (
    <div className="s-demo-wide">
      <ImagePreview src={PHOTO} alt={t.alt} adjustments={adjustments} />
      <Segmented
        aria-label={t.channels}
        options={[
          { value: 'luma', label: t.luma },
          { value: 'rgb', label: t.rgb },
        ]}
        value={channels}
        onValueChange={setChannels}
      />
      <ImageHistogram
        label={t.histogram}
        // t:data
        data={data}
        channels={channels === 'rgb' ? 'rgb' : 'luma'}
      />
      <ImageAdjustPanel
        label={t.adjust}
        // t:controls
        controls={['brightness', 'contrast']}
        value={adjustments}
        onValueChange={setAdjustments}
      />
    </div>
  );
}
