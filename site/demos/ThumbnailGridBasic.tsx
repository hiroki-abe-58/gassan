import { useState, type ReactNode } from 'react';

import { Button, ImageViewer, ThumbnailGrid } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const FILES = ['photo-1', 'photo-2', 'photo-3', 'photo-4'];

export default function ThumbnailGridBasic(): ReactNode {
  const t = useDemoText('thumbnailGridBasic');
  const [removed, setRemoved] = useState<string[]>([]);
  const [viewing, setViewing] = useState<number | null>(null);
  const items = FILES.map((name, at) => ({
    id: name,
    src: `media/${name}.thumb.jpg`,
    full: `media/${name}.jpg`,
    alt: t.alts[at] ?? '',
    caption: t.captions[at],
    removeName: t.removeNames[at],
  })).filter((item) => !removed.includes(item.id));

  return (
    <div className="s-demo-wide">
      <ThumbnailGrid
        label={t.label}
        items={items}
        ratio="4 / 3"
        // t:open
        onOpen={setViewing}
        // t:actions
        actions={(item) => (
          <Button size="sm" aria-label={item.removeName} onClick={() => setRemoved((current) => [...current, item.id])}>
            {t.remove}
          </Button>
        )}
      />
      <div className="s-demo-row">
        <Button onClick={() => setRemoved([])}>{t.restore}</Button>
      </div>
      <ImageViewer
        open={viewing !== null}
        onOpenChange={() => setViewing(null)}
        label={t.label}
        images={items.map((item) => ({ src: item.full, alt: item.alt, caption: item.caption }))}
        index={viewing ?? 0}
        onIndexChange={setViewing}
      />
    </div>
  );
}
