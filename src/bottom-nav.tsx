import { useEffect, type ReactNode } from 'react';

import { warnDuplicateKeys, warnOnce } from './internal/dom';
import { domPassthrough, type DataAttributes } from './internal/passthrough';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface BottomNavItem {
  id: string;
  /** 名前。印の下にいつも出す（印だけにしない）。 */
  label: string;
  /** 印（svg）。飾りなので aria-hidden にして渡す。 */
  icon: ReactNode;
  /** 行き先。渡すとリンク、省くとボタン。 */
  href?: string;
  /** 件数などの印（0 と空の文字は出さない）。 */
  badge?: number | string;
  /** 印の読み上げ（「未読 3件」）。省くと印の文字をそのまま読む。 */
  badgeLabel?: string;
}

export interface BottomNavProps extends DataAttributes {
  /** 案内の名前（読み上げ）。ほかの nav と見分けられる名前にする。 */
  label: string;
  /** 項目。3〜5 個にする。 */
  items: readonly BottomNavItem[];
  /** いまの画面（items[].id）。 */
  current?: string;
  /** 項目を押したとき（リンクの項目でも呼ぶ）。 */
  onSelect?: (id: string) => void;
  /** 画面の下の端に固定する。既定は置いた場所に描く（アプリの枠の下の段など）。 */
  fixed?: boolean;
  className?: string;
}

/** これより多いと、320px の画面で 1 項目の幅が当たりの大きさ（44px）と名前の幅を保てない。 */
const MAX_ITEMS = 5;

/**
 * 画面の下に置く案内。U-38。
 *
 * 狭い画面のアプリで、主な画面を 3〜5 個並べる。名前のある `nav` の中の一覧で、いまの画面に `aria-current="page"`。
 * 印の下に名前をいつも出し、件数の印は飾りにして読み上げ名に添える。いまの画面は印の後ろの地と太字でも示す（色だけにしない）。
 * `fixed` で画面の下の端に固定し、端末の下の余白（safe area）を空ける。
 */
export function BottomNav({ label, items, current, onSelect, fixed = false, className, ...rest }: BottomNavProps): ReactNode {
  const ids = items.map((item) => item.id).join('\u0000');
  useEffect(() => {
    const list = ids.split('\u0000');
    warnDuplicateKeys('BottomNav', 'items[].id', list);
    if (list.length > MAX_ITEMS) {
      warnOnce('bottom-nav:too-many', `BottomNav: 項目が ${String(list.length)} 個ある。${String(MAX_ITEMS)} 個までにすること（狭い画面で名前が入らず、押し間違える）。`);
    }
  }, [ids]);

  return (
    <nav {...domPassthrough(rest, 'BottomNav')} aria-label={label} className={cx('g-bottomnav', className)} data-position={fixed ? 'fixed' : undefined}>
      <ul className="g-bottomnav-list">
        {items.map((item) => {
          const badge = item.badge === undefined || item.badge === 0 || item.badge === '' ? null : String(item.badge);
          const common = {
            className: 'g-bottomnav-item',
            'aria-current': item.id === current ? ('page' as const) : undefined,
            onClick: () => onSelect?.(item.id),
          };
          const body = (
            <>
              <span className="g-bottomnav-icon" aria-hidden="true">
                {item.icon}
                {badge !== null ? <span className="g-bottomnav-badge">{badge}</span> : null}
              </span>
              <span className="g-bottomnav-label">{item.label}</span>
              {/* 名前と印の読みの間の空白は、span の外に置く（中の頭の空白は、名前の計算で落ちる） */}
              {badge !== null ? ' ' : null}
              {badge !== null ? <span className="g-sr-only">{item.badgeLabel ?? badge}</span> : null}
            </>
          );
          return (
            <li key={item.id}>
              {item.href === undefined ? (
                <button type="button" {...common}>
                  {body}
                </button>
              ) : (
                <a href={item.href} {...common}>
                  {body}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
