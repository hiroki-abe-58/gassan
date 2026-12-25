import type { ReactNode } from 'react';

import { PhotoEditorPage, toast } from '@genelab/gassan';

import { useT } from '../i18n';
import { preview, wait } from './shared';

/** 写真の編集。切り抜き・調整・フィルターを試せる。保存しても、どこにも送らない。 */
export function PhotoEditorContent(): ReactNode {
  const s = useT().creative.samples;
  return (
    <PhotoEditorPage
      title={s.title}
      description={s.description}
      breadcrumbs={[{ label: s.crumb, href: preview('app-photo-editor') }, { label: s.title }]}
      src="media/photo-1.jpg"
      alt={s.alt}
      output={{ type: 'image/jpeg', quality: 0.9, maxSize: 1280 }}
      onSave={async () => {
        await wait(600);
        toast.success(s.saved);
      }}
    />
  );
}
