import { useRef, useState, type ReactNode } from 'react';

import { Button, Input, Phrase, Tour, type CloseReason } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function TourStart(): ReactNode {
  const t = useDemoText('tourStart');
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<CloseReason | null>(null);
  // t:targets
  const createRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const settingsRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="s-tour-demo">
      <div className="s-tour-app">
        <Button ref={createRef} variant="primary" size="sm">
          {t.create}
        </Button>
        <Input ref={searchRef} aria-label={t.search} type="search" placeholder={t.searchPlaceholder} />
        <Button ref={settingsRef} size="sm">
          {t.settings}
        </Button>
      </div>
      <p className="s-demo-row">
        <Button onClick={() => setOpen(true)}>{t.start}</Button>
        {reason ? (
          <span className="s-demo-note" role="status">
            <Phrase>{reason === 'submit' ? t.finished : t.closed}</Phrase>
          </span>
        ) : null}
      </p>
      <Tour
        open={open}
        // t:close
        onOpenChange={(next, why) => {
          setOpen(next);
          setReason(why);
        }}
        steps={[
          // t:centre
          { id: 'welcome', title: t.welcomeTitle, content: t.welcome },
          { id: 'create', target: createRef, title: t.createTitle, content: t.createBody },
          { id: 'search', target: searchRef, title: t.searchTitle, content: t.searchBody },
          { id: 'settings', target: settingsRef, title: t.settingsTitle, content: t.settingsBody },
        ]}
      />
    </div>
  );
}
