import { useEffect, useState, type ReactNode } from 'react';

import { LayerPanel, flattenLayers, type ImageLayer } from '@genelab/gassan';
import { useDemoText } from '../i18n';

/** レイヤーに、重ねる絵を足した型。 */
interface PhotoLayer extends ImageLayer {
  source: string;
}

export default function LayerPanelBasic(): ReactNode {
  const t = useDemoText('layerPanelBasic');
  // t:layers
  const [layers, setLayers] = useState<PhotoLayer[]>([
    { id: 'waves', name: t.names.waves, opacity: 60, source: 'media/photo-4.jpg', thumbnail: 'media/photo-4.thumb.jpg' },
    { id: 'swirl', name: t.names.swirl, opacity: 80, visible: false, source: 'media/photo-2.jpg', thumbnail: 'media/photo-2.thumb.jpg' },
    { id: 'base', name: t.names.base, locked: true, source: 'media/photo-1.jpg', thumbnail: 'media/photo-1.thumb.jpg' },
  ]);
  const [flat, setFlat] = useState<string>();

  useEffect(() => {
    let stale = false;
    // t:flatten
    void flattenLayers(layers, { width: 640, height: 480, type: 'image/jpeg' }).then((blob) => {
      if (stale) return;
      setFlat((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(blob);
      });
    });
    return () => {
      stale = true;
    };
  }, [layers]);

  return (
    <div className="s-demo-wide">
      {flat ? <img src={flat} alt={t.flatAlt} /> : null}
      <LayerPanel
        label={t.label}
        layers={layers}
        // t:change
        onLayersChange={setLayers}
        defaultSelectedId="waves"
      />
    </div>
  );
}
