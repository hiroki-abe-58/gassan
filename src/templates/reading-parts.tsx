import type { ReactNode } from 'react';

import { usePhrase } from '../phrase';
import { SiteLink } from './site';

/*
 * 読むページ（記事・ドキュメント）が共有する部品。公開はしない。
 */

/** 前後のページへのリンク。 */
export interface PagerLink {
  title: string;
  href: string;
}

export interface PagerProps {
  previous?: PagerLink | null;
  next?: PagerLink | null;
  /** nav の名前（「前後の記事」）。 */
  label: string;
  /** 向きの語（「前の記事」「次の記事」）。題の上に小さく出す。 */
  previousLabel: string;
  nextLabel: string;
}

/**
 * 前後のページへの案内。向きの語と題を 1 つのリンクにする（読み上げは「前の記事 題」）。
 * 前は始めの側、次は終わりの側に置く（片方だけでも、同じ側に出す）。どちらも無ければ描かない。
 */
export function Pager({ previous, next, label, previousLabel, nextLabel }: PagerProps): ReactNode {
  const phrase = usePhrase();
  if (!previous && !next) return null;
  const link = (target: PagerLink, direction: 'previous' | 'next', text: string): ReactNode => (
    <SiteLink href={target.href} className={`g-pager-link g-pager-${direction}`}>
      <span className="g-pager-direction">{phrase(text)}</span>
      <span className="g-pager-title">{phrase(target.title)}</span>
    </SiteLink>
  );
  return (
    <nav className="g-pager" aria-label={label}>
      {previous ? link(previous, 'previous', previousLabel) : null}
      {next ? link(next, 'next', nextLabel) : null}
    </nav>
  );
}
