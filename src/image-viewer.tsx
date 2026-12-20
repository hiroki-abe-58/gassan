import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react';

import { IconButton } from './button';
import { ModalClose, ModalControls, ModalHeader, ModalTitle } from './header';
import { ImageZoom } from './image-zoom';
import { mergeRefs } from './internal/controllable';
import { Icon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { clampIndex, useSnapTrack } from './internal/snap-track';
import { useLabels } from './labels';
import { usePhrase } from './phrase';
import { ModalRoot } from './root';
import type { CloseReason } from './types';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** ビューアに出す絵。 */
export interface ViewerImage {
  src: string;
  /** 代替テキスト。B-08。 */
  alt: string;
  /** 絵の下に出す説明。 */
  caption?: string;
  /** 絵の大きさ（px）。渡すと、読み込む前から場所を確保する。 */
  width?: number;
  height?: number;
}

export interface ImageViewerProps extends DataAttributes {
  /** 開いているか。常時マウントし、この prop で開閉する。 */
  open: boolean;
  onOpenChange: (open: boolean, reason: CloseReason) => void;
  /** ビューアの名前（題に出す。「商品の写真」など）。 */
  label: string;
  images: readonly ViewerImage[];
  /** 見せる絵（0 始まり）。既定 0。開く前に決めておけば、その絵から始まる。開いている間に変えると、その絵へ送る。 */
  index?: number;
  /** 見ている人が絵を送ったとき（index を渡して変えた分は、呼ばない）。 */
  onIndexChange?: (index: number) => void;
  /** 拡大の上限。既定 4。 */
  maxScale?: number;
  className?: string;
}

interface StageProps {
  open: boolean;
  label: string;
  images: readonly ViewerImage[];
  index: number;
  onIndexChange?: (index: number) => void;
  maxScale?: number;
  focusRef: RefObject<HTMLDivElement | null>;
}

/**
 * 絵の列と「前へ・次へ」。窓を閉じ切ると作り直されるので、位置と拡大は、開くたびに初めからになる（絵も、また置かない所から）。
 * 列は scroll-snap の横の列（useSnapTrack。カルーセル・ギャラリーと共有）で、指ではそのまま送れる。
 */
function ViewerStage({ open, label, images, index, onIndexChange, maxScale, focusRef }: StageProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const total = images.length;
  // 開くまで、絵を置かない（閉じた窓の中の <img> も、ブラウザは読み込む）。閉じている途中は、置いたままにする
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  const { trackRef, index: current, go, onScroll } = useSnapTrack(total - 1, index);
  const track = useMemo(() => mergeRefs(trackRef, focusRef), [trackRef, focusRef]);
  const [scale, setScale] = useState(1);

  // 利用側が index を変えたら、その絵へ送る（閉じている間に変えた分は、開いたときに効く）
  const asked = useRef(index);
  /** 利用側が知っている位置（渡された値か、知らせた値）。同じ値を知らせ直さない。 */
  const known = useRef(clampIndex(index, total - 1));
  const notify = useRef(onIndexChange);
  notify.current = onIndexChange;
  const scaled = useRef(current);
  useEffect(() => {
    // 絵が変わったら、拡大を解く
    if (scaled.current !== current) {
      scaled.current = current;
      setScale(1);
    }
    if (asked.current !== index) {
      asked.current = index;
      const next = clampIndex(index, total - 1);
      known.current = next;
      // 知らせた位置をそのまま渡し返された分は、送らない（指で送った位置へ scrollTo を返すと、スクロールと綱引きになる）
      if (next !== current) go(next);
      // いまの位置は、頼まれる前の位置なので知らせない。絵の数が減って位置が詰まるのと重なったときに、詰まった位置を
      // 知らせると、利用側がその位置を渡し返し、こちらは頼まれた位置へ送り…と、知らせ合いが止まらなくなる
      return;
    }
    // 利用側が知らない位置（見ている人が送った・絵の数が減って詰まった）なら、知らせる
    if (known.current !== current) {
      known.current = current;
      notify.current?.(current);
    }
  }, [index, total, current, go]);

  // 拡大している間の矢印は、絵を送るのに使う（ImageZoom が、ここまで上げない）
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'ArrowRight') go(current + 1);
    else if (event.key === 'ArrowLeft') go(current - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(total - 1);
    else return;
    event.preventDefault();
  };

  return (
    <div className="g-viewer-stage" onKeyDown={handleKeyDown}>
      <div className="g-viewer-track" ref={track} tabIndex={0} role="group" aria-label={label} onScroll={onScroll}>
        {images.map((image, at) => (
          <figure
            key={at}
            className="g-viewer-slide"
            role="group"
            aria-label={labels.galleryPosition(at + 1, total)}
            // 見えていない絵の中へは、Tab でも読み上げでも入れない（入ると、列がそこへ送られる）
            ref={(element) => {
              if (element) element.inert = at !== current;
            }}
          >
            {/* 絵を読み込むのは、いまの 1 枚と両隣だけ */}
            {shown && Math.abs(at - current) <= 1 ? (
              <>
                <ImageZoom
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  maxScale={maxScale}
                  scale={at === current ? scale : 1}
                  onScaleChange={at === current ? setScale : undefined}
                />
                {image.caption ? <figcaption className="g-viewer-caption">{phrase(image.caption)}</figcaption> : null}
              </>
            ) : null}
          </figure>
        ))}
      </div>
      {total > 1 ? (
        <div className="g-viewer-nav">
          <IconButton label={labels.previous} aria-disabled={current === 0 ? true : undefined} onClick={() => go(current - 1)}>
            <Icon name="chevronLeft" />
          </IconButton>
          <p className="g-viewer-count">
            <span aria-hidden="true">
              {current + 1} / {total}
            </span>
            <span className="g-sr-only" aria-live="polite">
              {labels.galleryPosition(current + 1, total)}
            </span>
          </p>
          <IconButton label={labels.next} aria-disabled={current === total - 1 ? true : undefined} onClick={() => go(current + 1)}>
            <Icon name="chevronRight" />
          </IconButton>
        </div>
      ) : null}
    </div>
  );
}

/**
 * 画像のビューア。U-49。
 *
 * 窓いっぱいのモーダル（kind="view"）に、絵を 1 枚ずつ見せる。絵は拡大でき（U-48）、何枚もあれば、
 * 「前へ・次へ」・矢印・Home / End・指で送れる。開いたときのフォーカスは絵の列に置く（開いてすぐ矢印が効く）。
 * 閉じ方・フォーカスの戻り先・スクリムは、モーダルのまま（Esc・閉じるボタン・スクリム）。
 */
export function ImageViewer({ open, onOpenChange, label, images, index = 0, onIndexChange, maxScale, className, ...rest }: ImageViewerProps): ReactNode {
  const focusRef = useRef<HTMLDivElement | null>(null);
  return (
    <ModalRoot
      {...domPassthrough(rest, 'ImageViewer')}
      kind="view"
      size="full"
      placement="center"
      open={open}
      onOpenChange={onOpenChange}
      initialFocus={focusRef}
      className={cx('g-viewer', className)}
    >
      <ModalHeader>
        <ModalControls end={<ModalClose />} />
        <ModalTitle>{label}</ModalTitle>
      </ModalHeader>
      {images.length > 0 ? <ViewerStage open={open} label={label} images={images} index={index} onIndexChange={onIndexChange} maxScale={maxScale} focusRef={focusRef} /> : null}
    </ModalRoot>
  );
}
