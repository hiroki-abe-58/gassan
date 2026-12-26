import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { jumpTo } from './internal/dom';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { usePhrase } from './phrase';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

type HeadingLevel = 2 | 3 | 4 | 5 | 6;

export interface TocItem {
  /** 見出しの id（リンクの行き先）。 */
  id: string;
  title: ReactNode;
  /** 見出しの段。3 は、前の段 2 の項目の下に入れる。既定 2。 */
  level?: 2 | 3;
}

export interface TableOfContentsProps extends DataAttributes {
  /** 本文の見出し。本文に出てくる順に渡す。空なら何も描かない。 */
  items: readonly TocItem[];
  /** 目次の見出しで、nav の名前。既定 labels.tableOfContents（「このページの内容」）。 */
  label?: string;
  /** 目次の見出しの段。既定 2。 */
  headingLevel?: HeadingLevel;
  className?: string;
}

/** 見出しを送っている器。見出しから上へたどって最初の、縦に送れる要素。無ければ null（窓）。 */
function scrollerOf(heading: Element): Element | null {
  const page = heading.ownerDocument.scrollingElement;
  for (let el = heading.parentElement; el && el !== page && el !== heading.ownerDocument.body; el = el.parentElement) {
    const overflow = getComputedStyle(el).overflowY;
    if (overflow === 'auto' || overflow === 'scroll') return el;
  }
  return null;
}

/**
 * 上の線（px。画面の上からの位置）。見出しの上の端がこの線を越えたら、その節を読んでいるとみなす。
 * 器（無ければ窓）の上の端から、高さの 3 分の 1（200px まで）。固定のヘッダに隠れる分を見込む。
 */
const readingLine = (scroller: Element | null): number =>
  scroller ? scroller.getBoundingClientRect().top + Math.min(scroller.clientHeight / 3, 200) : Math.min(window.innerHeight / 3, 200);

/** 利用者が自分で送り始めたことが分かる合図。目次から移った節を示したままにするのを、ここでやめる。 */
const USER_SCROLL_EVENTS = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;

/**
 * 目次。U-54。
 *
 * ページの中の見出しへのリンクを並べた nav（名前は見出し）。段 3 の見出しは、前の段 2 の項目の中の一覧に入れる。
 * リンクを押すと、見出しへ送ってフォーカスを渡す。いま読んでいる節（上の線を越えた最後の見出し。末尾まで送ったら
 * 最後の見出し）のリンクには aria-current="location" を付け、地の色と太さで示す。
 * 置く場所（横に付いてこさせる・本文の上に置く）は、利用側の器が決める。
 */
export function TableOfContents({ items, label, headingLevel = 2, className, ...rest }: TableOfContentsProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const titleId = `${useId()}-title`;
  const [current, setCurrent] = useState<string | null>(null);
  /** 目次から移った直後。その移動で起きるスクロールでは、示す節を読み直さない（短い節は、上の線まで上がれないことがある）。 */
  const jumped = useRef(false);
  const ids = items.map((item) => item.id).join('\n');

  useEffect(() => {
    const list = ids === '' ? [] : ids.split('\n');
    if (list.length === 0) return undefined;
    let frame = 0;
    /** 見出しを送っている器（null は窓）。見出しが見つかるまでと、大きさが変わった後は、調べ直す。 */
    let scroller: Element | null | undefined;
    const read = (): void => {
      frame = 0;
      if (jumped.current) return;
      const headings = list.map((id) => document.getElementById(id)).filter((heading) => heading !== null);
      const last = headings[headings.length - 1];
      if (!last) {
        setCurrent(null);
        return;
      }
      if (scroller === undefined) scroller = scrollerOf(last);
      const line = readingLine(scroller);
      let found: string | null = null;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) found = heading.id;
      }
      // 末尾まで送ったら、最後の見出し
      const box = scroller ?? document.scrollingElement;
      if (box && box.scrollHeight > box.clientHeight && box.scrollTop + box.clientHeight >= box.scrollHeight - 2) found = last.id;
      setCurrent(found);
    };
    const schedule = (): void => {
      if (frame === 0) frame = requestAnimationFrame(read);
    };
    const resized = (): void => {
      scroller = undefined;
      schedule();
    };
    const release = (): void => {
      jumped.current = false;
    };
    read();
    // scroll は上へ伝わらないので、capture で受ける（アプリの枠の中の、スクロールする器でも動く）
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', resized);
    for (const type of USER_SCROLL_EVENTS) window.addEventListener(type, release, { capture: true, passive: true });
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', resized);
      for (const type of USER_SCROLL_EVENTS) window.removeEventListener(type, release, { capture: true });
    };
  }, [ids]);

  if (items.length === 0) return null;

  const entries: { item: TocItem; children: TocItem[] }[] = [];
  for (const item of items) {
    const parent = entries[entries.length - 1];
    if (item.level === 3 && parent) parent.children.push(item);
    else entries.push({ item, children: [] });
  }
  const link = (item: TocItem): ReactNode => (
    <a
      href={`#${item.id}`}
      className="g-toc-link"
      aria-current={current === item.id ? 'location' : undefined}
      onClick={(event) => {
        jumpTo(event, item.id);
        // 見出しが無ければ、ブラウザのページ内リンクに任せる
        if (!event.defaultPrevented) return;
        jumped.current = true;
        setCurrent(item.id);
      }}
    >
      {phrase(item.title)}
    </a>
  );
  const Heading = `h${String(headingLevel)}` as 'h2';

  return (
    <nav {...domPassthrough(rest, 'TableOfContents')} className={cx('g-toc', className)} aria-labelledby={titleId}>
      <Heading id={titleId} className="g-toc-title">
        {phrase(label ?? labels.tableOfContents)}
      </Heading>
      <ol className="g-toc-list">
        {entries.map(({ item, children }) => (
          <li key={item.id}>
            {link(item)}
            {children.length > 0 ? (
              <ol className="g-toc-list">
                {children.map((child) => (
                  <li key={child.id}>{link(child)}</li>
                ))}
              </ol>
            ) : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}
