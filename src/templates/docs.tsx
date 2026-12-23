import { useId, useRef, useState, type ReactNode } from 'react';

import { ModalBody } from '../body';
import { Button } from '../button';
import { ModalClose, ModalControls, ModalHeader, ModalTitle } from '../header';
import { domPassthrough } from '../internal/passthrough';
import { ScrollPane } from '../internal/scrollbars';
import { Breadcrumbs, type BreadcrumbItem } from '../navigation';
import { usePhrase } from '../phrase';
import { ModalRoot } from '../root';
import { TableOfContents, type TocItem } from '../table-of-contents';
import { formatDate } from './form';
import { docsLabels } from './labels';
import { useCloseWhenWide } from './page-parts';
import { Pager, type PagerLink } from './reading-parts';
import { WithSiteLayout, type PublicPage } from './site-layout';
import { SiteLink, useTemplateLabels, useTimeZone } from './site';

/** 横の案内を出す器の幅。templates.css の T30 の @container と同じ値にする。 */
const WIDE = 800;

export interface DocsNavItem {
  label: string;
  href: string;
  /** 下のページ。 */
  items?: readonly DocsNavItem[];
}

export interface DocsNavSection {
  /** まとまりの名前（「はじめに」）。無ければ見出しを出さない。 */
  title?: string;
  items: readonly DocsNavItem[];
}

export interface DocsPageProps extends Omit<PublicPage, 'title'> {
  title: ReactNode;
  /** ページの一覧（横の案内と、狭い器で開く面の中身）。前後のページとパンくずも、ここから作る。 */
  nav: readonly DocsNavSection[];
  /** このページの行き先。案内の同じ行き先に aria-current="page" を付ける。 */
  href: string;
  /** 目次（本文の見出し）。2 つ以上あるときに出す。 */
  toc?: readonly TocItem[];
  /** 本文。見出しは h2 から。 */
  children: ReactNode;
  /** 最終更新日（Date か 'YYYY-MM-DD'）。 */
  updated?: Date | string;
  /** このページの元の文書を直す所（リポジトリのファイルなど）。 */
  editHref?: string;
  /** 前後のページ。省くと案内の並びの前後、null なら出さない。 */
  previous?: PagerLink | null;
  next?: PagerLink | null;
  /** SiteLayout の案内で、いまのページとして示す行き先。 */
  current?: string;
}

interface FlatPage {
  title: string;
  href: string;
  /** まとまりの名前から、このページまでの道筋。 */
  trail: BreadcrumbItem[];
}

/** 案内を、読む順の 1 列にする。 */
function flatten(nav: readonly DocsNavSection[]): FlatPage[] {
  const pages: FlatPage[] = [];
  const walk = (items: readonly DocsNavItem[], trail: readonly BreadcrumbItem[]): void => {
    for (const item of items) {
      pages.push({ title: item.label, href: item.href, trail: [...trail, { label: item.label }] });
      if (item.items) walk(item.items, [...trail, { label: item.label, href: item.href }]);
    }
  };
  for (const section of nav) walk(section.items, section.title ? [{ label: section.title }] : []);
  return pages;
}

/** ページの一覧。横の帯と、狭い器で開く面の両方が使う。 */
function DocsNav({ nav, href, label, onNavigate }: { nav: readonly DocsNavSection[]; href: string; label: string; onNavigate?: () => void }): ReactNode {
  const phrase = usePhrase();
  const base = useId();
  const list = (items: readonly DocsNavItem[], labelledBy?: string): ReactNode => (
    <ul className="g-docs-nav-list" role="list" aria-labelledby={labelledBy}>
      {items.map((item) => (
        <li key={item.href}>
          {/* 押したら、狭い器で開いている面を閉じる（行き先へ移ったのに面が残らないように） */}
          <SiteLink href={item.href} className="g-docs-nav-link" aria-current={item.href === href ? 'page' : undefined} onClick={onNavigate}>
            {phrase(item.label)}
          </SiteLink>
          {item.items && item.items.length > 0 ? list(item.items) : null}
        </li>
      ))}
    </ul>
  );
  return (
    <nav className="g-docs-nav" aria-label={label}>
      {nav.map((section, index) => {
        const titleId = `${base}-${String(index)}`;
        return (
          <div key={section.title ?? `g-section-${String(index)}`} className="g-docs-nav-section">
            {section.title ? (
              <p id={titleId} className="g-docs-nav-title">
                {phrase(section.title)}
              </p>
            ) : null}
            {list(section.items, section.title ? titleId : undefined)}
          </div>
        );
      })}
    </nav>
  );
}

const DOCS_LABELS = { docs: docsLabels } as const;

/**
 * ドキュメント（製品の説明書・ヘルプの記事）。P-56。
 *
 * 横の案内（まとまりごとのページの一覧。いまのページに aria-current="page"）・本文（パンくず → 題（h1）→ 説明 →
 * 目次（U-54）→ 本文 → 最終更新日と「このページを編集する」→ 前後のページ）。
 * 器が狭いときは横の案内を畳み、「ページの一覧」のボタンから横の面（C-13）で開く。面の中のリンクを押すと閉じる。
 * 器が広ければ、目次を本文の横に置いて付いてこさせる。前後のページとパンくずは、案内の並びから作る。
 */
export function DocsPage({
  title,
  description,
  nav,
  href,
  toc,
  children,
  updated,
  editHref,
  previous,
  next,
  current,
  layout = true,
  className,
  ...rest
}: DocsPageProps): ReactNode {
  const labels = useTemplateLabels(DOCS_LABELS);
  const timeZone = useTimeZone();
  const phrase = usePhrase();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // 開いたまま器が広くなったら閉じる（横の帯と面に、同じ案内が 2 つ出ないように）
  useCloseWhenWide(rootRef, open, setOpen, WIDE);
  const { docs: d } = labels;
  const pages = flatten(nav);
  const index = pages.findIndex((page) => page.href === href);
  const trail = pages[index]?.trail ?? [];
  const before = previous === undefined ? pages[index - 1] : previous;
  const after = next === undefined ? (index === -1 ? undefined : pages[index + 1]) : next;
  const showToc = toc !== undefined && toc.length >= 2;
  const updatedAt = updated ? formatDate(updated, labels.locale, timeZone) : null;

  return (
    <WithSiteLayout layout={layout} current={current} className={className} data={domPassthrough(rest, 'DocsPage')}>
      <div ref={rootRef} className="g-docs">
        <div className="g-docs-bar">
          <Button aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
            {d.menu}
          </Button>
        </div>
        <div className="g-docs-frame">
          <ScrollPane className="g-docs-sidebar" viewportClassName="g-docs-sidebar-scroll">
            <DocsNav nav={nav} href={href} label={d.nav} />
          </ScrollPane>
          <article className="g-docs-main" data-toc={showToc ? '' : undefined}>
            <header className="g-docs-header">
              {trail.length > 1 ? <Breadcrumbs items={trail} /> : null}
              <h1 className="g-docs-title">{phrase(title)}</h1>
              {description ? <p className="g-docs-description">{phrase(description)}</p> : null}
            </header>
            {showToc ? <TableOfContents className="g-docs-toc" items={toc} /> : null}
            <div className="g-docs-body g-prose">{phrase(children)}</div>
            {updatedAt || editHref ? (
              <footer className="g-docs-footer">
                {updatedAt ? (
                  <p className="g-docs-updated">
                    {phrase(d.updated)} <time dateTime={updatedAt.iso}>{updatedAt.text}</time>
                  </p>
                ) : null}
                {editHref ? (
                  <SiteLink href={editHref} className="g-auth-link">
                    {phrase(d.edit)}
                  </SiteLink>
                ) : null}
              </footer>
            ) : null}
            <Pager previous={before} next={after} label={d.pager} previousLabel={d.previous} nextLabel={d.next} />
          </article>
        </div>
        <ModalRoot open={open} onOpenChange={setOpen} kind="view" placement="start" size="sm" label={d.menu}>
          <ModalHeader>
            <ModalControls end={<ModalClose />} />
            <ModalTitle>{d.menu}</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <DocsNav nav={nav} href={href} label={d.nav} onNavigate={() => setOpen(false)} />
          </ModalBody>
        </ModalRoot>
      </div>
    </WithSiteLayout>
  );
}
