import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button, UploadList, type UploadItem } from '@genelab/gassan';
import { useDemoText } from '../i18n';

/** 見本のファイル（大きさと、途中で失敗するかどうか）。名前は言語ごと。 */
const SEEDS: readonly (readonly [number, boolean])[] = [
  [4_800_000, false],
  [26_400_000, true],
  [860_000, false],
];

export default function UploadListBasic(): ReactNode {
  const t = useDemoText('uploadListBasic');
  const [items, setItems] = useState<UploadItem[]>([]);
  const count = useRef(0);
  /** もう一度送ったファイル（2 度目は通す）。 */
  const retried = useRef(new Set<string>());

  // t:progress
  useEffect(() => {
    if (!items.some((item) => item.status === 'uploading' || item.status === 'queued')) return;
    const timer = setTimeout(() => {
      setItems((current) => {
        const active = current.find((item) => item.status === 'uploading') ?? current.find((item) => item.status === 'queued');
        if (!active) return current;
        const progress = (active.progress ?? 0) + 0.2;
        const fails = (SEEDS[Number(active.id.split('-')[0])]?.[1] ?? false) && !retried.current.has(active.id);
        const next: UploadItem =
          fails && progress > 0.5
            ? { ...active, status: 'error', progress: undefined, error: t.tooLarge }
            : progress >= 1
              ? { ...active, status: 'done', progress: undefined }
              : { ...active, status: 'uploading', progress };
        return current.map((item) => (item.id === active.id ? next : item));
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [items, t.tooLarge]);

  const add = (): void => {
    const batch = count.current++;
    setItems((current) => [
      ...current,
      ...SEEDS.map(([size], index): UploadItem => ({ id: `${String(index)}-${String(batch)}`, name: t.names[index] ?? '', size, status: 'queued' })),
    ]);
  };
  const drop = (id: string): void => setItems((current) => current.filter((item) => item.id !== id));

  return (
    <div className="s-demo-wide">
      <div className="s-demo-row">
        <Button onClick={add}>{t.add}</Button>
      </div>
      <UploadList
        items={items}
        // t:cancel
        onCancel={drop}
        onRemove={drop}
        // t:retry
        onRetry={(id) => {
          retried.current.add(id);
          setItems((current) => current.map((item) => (item.id === id ? { ...item, status: 'queued', error: undefined } : item)));
        }}
      />
    </div>
  );
}
