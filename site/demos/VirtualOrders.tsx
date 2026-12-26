import { useRef, useState, type ReactNode } from 'react';

import { Button, Phrase, VirtualList, type VirtualListHandle } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

const COUNT = 10000;

export default function VirtualOrders(): ReactNode {
  const t = useDemoText('virtualOrders');
  const events = t.events;
  const list = useRef<VirtualListHandle>(null);
  const [range, setRange] = useState<[number, number]>([0, 0]);

  return (
    <div className="s-vlist-demo">
      <div className="s-demo-row">
        <Button variant="secondary" size="sm" onClick={() => list.current?.scrollToIndex(0)}>
          {t.first}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => list.current?.scrollToIndex(4999, 'center')}>
          {t.middle}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => list.current?.scrollToIndex(COUNT - 1)}>
          {t.last}
        </Button>
      </div>
      {/* t:size */}
      <VirtualList
        ref={list}
        label={t.label}
        count={COUNT}
        itemSize={44}
        height={264}
        className="s-vlist-box"
        onRangeChange={(first, last) => setRange([first, last])}
        renderItem={(index) => (
          <div className="s-vlist-row">
            <span>{fmt(t.order, String(index + 1))}</span>
            <span>{events[index % events.length]}</span>
          </div>
        )}
      />
      <p className="s-demo-note" role="status">
        <Phrase>{fmt(t.range, String(COUNT), String(range[0] + 1), String(range[1] + 1))}</Phrase>
      </p>
    </div>
  );
}
