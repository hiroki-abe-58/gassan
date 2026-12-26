import { useState, type ReactNode } from 'react';

import { BottomNav, Phrase, type BottomNavItem } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const ICONS = {
  home: 'M4 9.5 10 4.5l6 5V15a1 1 0 0 1-1 1h-3v-4H8v4H5a1 1 0 0 1-1-1V9.5Z',
  search: 'M9 14A5 5 0 1 0 9 4a5 5 0 0 0 0 10ZM16 16l-3.5-3.5',
  inbox: 'M6 8.5a4 4 0 0 1 8 0c0 3.5 1.5 4.5 1.5 4.5h-11S6 12 6 8.5ZM8.5 15.5a1.6 1.6 0 0 0 3 0',
  account: 'M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM4.5 16a5.5 5.5 0 0 1 11 0',
};

function Mark({ d }: { d: string }): ReactNode {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function BottomNavApp(): ReactNode {
  const t = useDemoText('bottomNavApp');
  const [current, setCurrent] = useState('home');
  const [unread, setUnread] = useState(3);
  const items: BottomNavItem[] = [
    { id: 'home', label: t.home, icon: <Mark d={ICONS.home} /> },
    { id: 'search', label: t.search, icon: <Mark d={ICONS.search} /> },
    // t:badge
    { id: 'inbox', label: t.inbox, icon: <Mark d={ICONS.inbox} />, badge: unread, badgeLabel: t.unread },
    { id: 'account', label: t.account, icon: <Mark d={ICONS.account} /> },
  ];
  const screens: Record<string, string> = { home: t.homeBody, search: t.searchBody, inbox: t.inboxBody, account: t.accountBody };

  return (
    <div className="s-phone">
      <div className="s-phone-screen">
        <strong>{items.find((item) => item.id === current)?.label}</strong>
        <p>
          <Phrase>{screens[current]}</Phrase>
        </p>
      </div>
      {/* t:place */}
      <BottomNav
        label={t.label}
        items={items}
        current={current}
        onSelect={(id) => {
          setCurrent(id);
          if (id === 'inbox') setUnread(0);
        }}
      />
    </div>
  );
}
