import { useState, type ReactNode } from 'react';

import { Button, Phrase, ScrollArea, SplitPane } from '@genelab/gassan';
import { fmt, useDemoText } from '../i18n';

export default function SplitWorkspace(): ReactNode {
  const t = useDemoText('splitWorkspace');
  const folders = t.folders;
  const [size, setSize] = useState(180);
  const [collapsed, setCollapsed] = useState(false);
  const [folder, setFolder] = useState(0);

  return (
    <div className="s-split-demo">
      <div className="s-demo-row">
        <Button variant="secondary" size="sm" onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? t.show : t.hide}
        </Button>
        <span className="s-demo-note" role="status">
          <Phrase>{collapsed ? t.collapsed : fmt(t.width, String(size))}</Phrase>
        </span>
      </div>
      <ScrollArea orientation="horizontal" visibility="always" className="s-split-scroll">
        {/* t:height */}
        <div className="s-split-frame">
          <SplitPane
            label={t.sidebar}
            size={size}
            onSizeChange={setSize}
            min={120}
            max={280}
            collapsible
            collapsed={collapsed}
            onCollapsedChange={setCollapsed}
            start={
              <ScrollArea label={t.sidebar}>
                <ul className="s-split-folders">
                  {folders.map((name, index) => (
                    <li key={name}>
                      <button type="button" aria-current={index === folder ? 'true' : undefined} onClick={() => setFolder(index)}>
                        {name}
                      </button>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            }
            end={
              // t:nested
              <SplitPane
                label={t.details}
                orientation="vertical"
                primary="end"
                defaultSize={96}
                min={64}
                max={160}
                start={
                  <div className="s-split-body">
                    <strong>{folders[folder]}</strong>
                    <p>
                      <Phrase>{t.body}</Phrase>
                    </p>
                  </div>
                }
                end={
                  <div className="s-split-body">
                    <strong>{t.details}</strong>
                    <p>
                      <Phrase>{t.detailsBody}</Phrase>
                    </p>
                  </div>
                }
              />
            }
          />
        </div>
      </ScrollArea>
    </div>
  );
}
