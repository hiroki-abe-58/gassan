import { createElement, useMemo, type ReactNode } from 'react';

import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { usePhrase } from './phrase';
import { decodeRichText, parseRichText, type RichTextNode, type RichTextTool } from './rich-text';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface RichTextContentProps extends DataAttributes {
  /** 表示する HTML。決まった要素だけを描き、ほかは落とすので、利用者が書いた HTML をそのまま渡してよい。 */
  html: string;
  /** 使ってよい書式。省くと全部（RichTextEditor の tools と同じ指定）。 */
  tools?: readonly RichTextTool[];
  className?: string;
}

/** 読んだ木を React の要素にする。HTML の文字列は挟まない（dangerouslySetInnerHTML を使わない）。 */
function render(nodes: readonly RichTextNode[]): ReactNode[] {
  return nodes.map((node, index) => {
    if (typeof node === 'string') return decodeRichText(node);
    if (node.tag === 'br') return <br key={index} />;
    const props = node.href === undefined ? { key: index } : { key: index, href: decodeRichText(node.href) };
    // 子は配列のまま渡す（引数に広げると、子が十数万ある HTML で呼び出しの積み重ねがあふれる）
    return createElement(node.tag, props, render(node.children));
  });
}

/**
 * リッチテキストの表示。I-43。
 *
 * RichTextEditor が渡す HTML（や、外から来た HTML）を、決まった要素だけの React の要素として描く。
 * 読むのは parseRichText で、script・style・イベントの属性・javascript: のリンク先は描かれない。
 * サーバーでもそのまま描ける。文字は、ほかの部品と同じく文節で折れる（コードの中はそのまま）。
 */
export function RichTextContent({ html, tools, className, ...rest }: RichTextContentProps): ReactNode {
  const phrase = usePhrase();
  const nodes = useMemo(() => parseRichText(html, { tools }), [html, tools]);
  return (
    <div {...domPassthrough(rest, 'RichTextContent')} className={cx('g-rich-text', className)}>
      {phrase(render(nodes))}
    </div>
  );
}
