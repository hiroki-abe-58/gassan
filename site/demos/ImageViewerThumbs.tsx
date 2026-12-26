import { useState, type ReactNode } from 'react';

import { ImageViewer } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const FILES = [
  { name: 'photo-1', width: 1280, height: 960 },
  { name: 'photo-2', width: 1280, height: 960 },
  { name: 'photo-3', width: 960, height: 1280 },
  { name: 'photo-4', width: 1280, height: 960 },
];

export default function ImageViewerThumbs(): ReactNode {
  const t = useDemoText('imageViewerThumbs');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const images = FILES.map((file, at) => ({ src: `media/${file.name}.jpg`, width: file.width, height: file.height, alt: t.alts[at] ?? '', caption: t.captions[at] }));

  return (
    <div className="s-demo-wide">
      <ul className="s-thumbs" aria-label={t.label}>
        {FILES.map((file, at) => (
          <li key={file.name}>
            <button
              type="button"
              className="s-thumb"
              aria-label={t.open[at]}
              onClick={() => {
                // t:start
                setIndex(at);
                setOpen(true);
              }}
            >
              <img src={`media/${file.name}.thumb.jpg`} alt="" width={160} height={120} />
            </button>
          </li>
        ))}
      </ul>
      {/* t:index */}
      <ImageViewer open={open} onOpenChange={setOpen} label={t.label} images={images} index={index} onIndexChange={setIndex} />
    </div>
  );
}
