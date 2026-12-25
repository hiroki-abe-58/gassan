import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { usePhrase } from './phrase';

/** 一覧に並べる絵。 */
export interface ThumbnailItem {
  id: string;
  src: string;
  /** 代替テキスト。onOpen を渡したときは、絵のボタンの名前にもなる。B-08。 */
  alt: string;
  /** 絵の下に出す説明（「シード 1234」など）。 */
  caption?: ReactNode;
}

export interface ThumbnailGridProps<Item extends ThumbnailItem = ThumbnailItem> extends DataAttributes {
  /** 一覧の名前（読み上げ。「生成した絵」など）。 */
  label: string;
  items: readonly Item[];
  /** 絵を押したとき（その絵の番号。0 始まり）。渡すと、絵がボタンになる（ビューア U-49 を開く、など）。 */
  onOpen?: (index: number) => void;
  /** 絵ごとの操作（保存・削除など）。説明の下に並べる。ボタンの名前には、どの絵のことかを入れる。 */
  actions?: (item: Item, index: number) => ReactNode;
  /** 升の比率（"4 / 3" など）。既定 "1 / 1"。 */
  ratio?: string;
  /** 升と比率の違う絵の収め方。'cover'（既定）は升を埋めて端を切り、'contain' は全体を見せる。 */
  fit?: 'cover' | 'contain';
  className?: string;
}

/**
 * サムネイルの一覧。U-68。
 *
 * 絵を、器の幅に合わせた升目に並べる（名前のある list）。onOpen を渡すと、絵はボタンになる（名前は alt）。
 * 説明と操作は、絵の下に置く（絵の上には重ねない。指でも、キーボードでも、同じ所に見える）。
 * 操作を押した絵が一覧から消えたら（削除）、フォーカスを同じ位置の絵（無ければ一覧そのもの）へ移す。
 * 絵の中身（どれを並べるか・消すか）は、利用側が持つ。
 */
export function ThumbnailGrid<Item extends ThumbnailItem = ThumbnailItem>({
  label,
  items,
  onOpen,
  actions,
  ratio,
  fit = 'cover',
  className,
  ...rest
}: ThumbnailGridProps<Item>): ReactNode {
  const phrase = usePhrase();
  const rootRef = useRef<HTMLUListElement>(null);
  /** 最後に押した升。その升が消えた後に、フォーカスを戻す先を決める。 */
  const pressed = useRef<{ id: string; index: number } | null>(null);

  const ids = items.map((item) => item.id).join('\u0000');
  useEffect(() => {
    const last = pressed.current;
    pressed.current = null;
    const node = rootRef.current;
    // 押した升が消えて、フォーカスを失ったときだけ動かす（ほかへ移っていたら、奪わない）
    if (!last || !node || items.some((item) => item.id === last.id)) return;
    if (document.activeElement !== null && document.activeElement !== document.body) return;
    const tiles = node.querySelectorAll('.g-thumbnail');
    (tiles[Math.min(last.index, tiles.length - 1)]?.querySelector<HTMLElement>('button, a[href]') ?? node).focus();
  }, [ids]);

  return (
    <ul
      {...domPassthrough(rest, 'ThumbnailGrid')}
      ref={rootRef}
      className={className ? `g-thumbnails ${className}` : 'g-thumbnails'}
      aria-label={label}
      data-fit={fit}
      style={ratio ? ({ '--g-ratio': ratio } as CSSProperties) : undefined}
      tabIndex={-1}
    >
      {items.map((item, index) => {
        const image = <img src={item.src} alt={item.alt} loading="lazy" decoding="async" />;
        return (
          <li
            key={item.id}
            className="g-thumbnail"
            onClickCapture={() => {
              pressed.current = { id: item.id, index };
            }}
            onBlurCapture={(event) => {
              // フォーカスがほかへ移った（升が消えたのではない）
              if (event.relatedTarget) pressed.current = null;
            }}
          >
            {onOpen ? (
              <button type="button" className="g-thumbnail-media" onClick={() => onOpen(index)}>
                {image}
              </button>
            ) : (
              <span className="g-thumbnail-media">{image}</span>
            )}
            {item.caption ? <p className="g-thumbnail-caption">{phrase(item.caption)}</p> : null}
            {actions ? <div className="g-thumbnail-actions">{actions(item, index)}</div> : null}
          </li>
        );
      })}
    </ul>
  );
}
