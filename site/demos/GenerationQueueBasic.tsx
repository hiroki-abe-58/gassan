import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button, GenerationQueue, type GenerationJob } from '@genelab/gassan';
import { useDemoText } from '../i18n';

/** 見本の生成（途中で失敗するかどうか）。名前と補足は言語ごと。 */
const SEEDS: readonly boolean[] = [false, true, false];

export default function GenerationQueueBasic(): ReactNode {
  const t = useDemoText('generationQueueBasic');
  const [items, setItems] = useState<GenerationJob[]>([]);
  const count = useRef(0);
  /** もう一度頼んだ生成（2 度目は通す）。 */
  const retried = useRef(new Set<string>());

  // t:progress
  useEffect(() => {
    if (!items.some((item) => item.status === 'running' || item.status === 'queued')) return;
    const timer = setTimeout(() => {
      setItems((current) => {
        const active = current.find((item) => item.status === 'running') ?? current.find((item) => item.status === 'queued');
        if (!active) return current;
        const progress = (active.progress ?? 0) + 0.2;
        const fails = (SEEDS[Number(active.id.split('-')[0])] ?? false) && !retried.current.has(active.id);
        const next: GenerationJob =
          fails && progress > 0.5
            ? { ...active, status: 'error', progress: undefined, error: t.busy }
            : progress >= 1
              ? { ...active, status: 'done', progress: undefined }
              : { ...active, status: 'running', progress };
        return current.map((item) => (item.id === active.id ? next : item));
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [items, t.busy]);

  const add = (): void => {
    const batch = count.current++;
    setItems((current) => [
      ...current,
      ...SEEDS.map((_, index): GenerationJob => ({ id: `${String(index)}-${String(batch)}`, name: t.names[index] ?? '', detail: t.details[index], status: 'queued' })),
    ]);
  };
  const drop = (id: string): void => setItems((current) => current.filter((item) => item.id !== id));

  return (
    <div className="s-demo-wide">
      <div className="s-demo-row">
        <Button onClick={add}>{t.add}</Button>
      </div>
      <GenerationQueue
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
