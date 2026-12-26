import { useState, type ReactNode } from 'react';

import { Button, FileBrowser, Phrase, Segmented, type FileBrowserView, type FileEntry } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

const NOW = Date.now();

/** 見本の項目（フォルダかどうか・大きさ・何時間前に変えたか）。名前と種類は言語ごと。 */
const SEEDS: readonly (readonly [boolean, number | undefined, number])[] = [
  [true, undefined, 30],
  [true, undefined, 200],
  [false, 1_240_000, 2],
  [false, 86_000, 26],
  [false, 4_800_000, 72],
  [false, 12_400, 500],
];

type Event = 'opened' | 'moved' | 'renamed' | 'deleted';

export default function FileBrowserBasic(): ReactNode {
  const t = useDemoText('fileBrowserBasic');
  const [view, setView] = useState<FileBrowserView>('list');
  const [selected, setSelected] = useState<string[]>([]);
  const [last, setLast] = useState<readonly [Event, string] | null>(null);
  // t:items
  const items: FileEntry[] = SEEDS.map(([folder, size, hours], index) => ({
    id: String(index),
    name: t.names[index] ?? '',
    kind: folder ? 'folder' : 'file',
    type: t.types[index],
    size,
    modified: new Date(NOW - hours * 3_600_000),
  }));

  return (
    <div className="s-demo-wide">
      <Segmented
        aria-label={t.view}
        options={[
          { value: 'list', label: t.list },
          { value: 'grid', label: t.grid },
        ]}
        value={view}
        onValueChange={(next) => setView(next === 'grid' ? 'grid' : 'list')}
      />
      <FileBrowser
        label={t.label}
        items={items}
        view={view}
        // t:open
        onOpen={(item) => setLast(['opened', item.name])}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        bulkActions={(ids) => (
          <Button size="sm" onClick={() => setLast(['moved', String(ids.length)])}>
            {t.move}
          </Button>
        )}
        // t:actions
        itemActions={(item) => [
          { value: 'rename', label: t.rename, onSelect: () => setLast(['renamed', item.name]) },
          { value: 'delete', label: t.delete, tone: 'danger', onSelect: () => setLast(['deleted', item.name]) },
        ]}
        // t:drop
        onDropFiles={(files) => setLast(['moved', String(files.length)])}
      />
      <p className="s-demo-note">
        <Phrase>{last ? fmt(t[last[0]], last[1]) : t.hint}</Phrase>
      </p>
    </div>
  );
}
