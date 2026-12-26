import { useState, type CSSProperties, type ReactNode } from 'react';

import { Button, IconButton, Phrase, Toolbar, ToolbarGroup } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const ICONS = {
  undo: 'M7.5 4.5 4 8l3.5 3.5M4 8h7.5a4 4 0 0 1 0 8H9',
  redo: 'M12.5 4.5 16 8l-3.5 3.5M16 8H8.5a4 4 0 0 0 0 8H11',
  bold: 'M6.5 4.5h4a2.75 2.75 0 0 1 0 5.5h-4zM6.5 10h4.75a2.75 2.75 0 0 1 0 5.5H6.5z',
  italic: 'M8.5 4.5h5M6.5 15.5h5M11.5 4.5l-3 11',
  underline: 'M6.5 4.5v5a3.5 3.5 0 0 0 7 0v-5M5.5 16h9',
  left: 'M4 5.5h12M4 10h8M4 14.5h10',
  center: 'M4 5.5h12M6 10h8M5 14.5h10',
  right: 'M4 5.5h12M8 10h8M6 14.5h10',
};

function Mark({ d }: { d: string }): ReactNode {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface Format {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
}

export default function ToolbarEditor(): ReactNode {
  const t = useDemoText('toolbarEditor');
  const [history, setHistory] = useState<Format[]>([{ bold: true, italic: false, underline: false, align: 'left' }]);
  const [at, setAt] = useState(0);
  const format = history[at] as Format;
  const change = (patch: Partial<Format>): void => {
    setHistory([...history.slice(0, at + 1), { ...format, ...patch }]);
    setAt(at + 1);
  };
  const style: CSSProperties = {
    fontWeight: format.bold ? 700 : undefined,
    fontStyle: format.italic ? 'italic' : undefined,
    textDecoration: format.underline ? 'underline' : undefined,
    textAlign: format.align,
  };

  return (
    <div className="s-editor-demo">
      <Toolbar label={t.label}>
        {/* t:disabled */}
        <ToolbarGroup label={t.history}>
          <IconButton label={t.undo} disabled={at === 0} onClick={() => setAt(at - 1)}>
            <Mark d={ICONS.undo} />
          </IconButton>
          <IconButton label={t.redo} disabled={at === history.length - 1} onClick={() => setAt(at + 1)}>
            <Mark d={ICONS.redo} />
          </IconButton>
        </ToolbarGroup>
        {/* t:pressed */}
        <ToolbarGroup label={t.text}>
          <IconButton label={t.bold} aria-pressed={format.bold} onClick={() => change({ bold: !format.bold })}>
            <Mark d={ICONS.bold} />
          </IconButton>
          <IconButton label={t.italic} aria-pressed={format.italic} onClick={() => change({ italic: !format.italic })}>
            <Mark d={ICONS.italic} />
          </IconButton>
          <IconButton label={t.underline} aria-pressed={format.underline} onClick={() => change({ underline: !format.underline })}>
            <Mark d={ICONS.underline} />
          </IconButton>
        </ToolbarGroup>
        <ToolbarGroup label={t.align}>
          <IconButton label={t.alignLeft} aria-pressed={format.align === 'left'} onClick={() => change({ align: 'left' })}>
            <Mark d={ICONS.left} />
          </IconButton>
          <IconButton label={t.alignCenter} aria-pressed={format.align === 'center'} onClick={() => change({ align: 'center' })}>
            <Mark d={ICONS.center} />
          </IconButton>
          <IconButton label={t.alignRight} aria-pressed={format.align === 'right'} onClick={() => change({ align: 'right' })}>
            <Mark d={ICONS.right} />
          </IconButton>
        </ToolbarGroup>
        {/* t:end */}
        <ToolbarGroup label={t.share} align="end">
          <Button variant="secondary" size="sm">
            {t.share}
          </Button>
        </ToolbarGroup>
      </Toolbar>
      <p className="s-editor-sheet" style={style}>
        <Phrase>{t.sample}</Phrase>
      </p>
    </div>
  );
}
