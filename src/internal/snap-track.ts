import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { hasResizeObserver, motionStill } from './dom';

/** 位置を変えたのは誰か。指で送った位置（scroll）へは scrollTo を返さない。init は、動かさずに置く位置。 */
export type IndexSource = 'init' | 'command' | 'scroll';

export function clampIndex(value: number, last: number): number {
  if (last <= 0 || value < 0) return 0;
  return value > last ? last : value;
}

const isRtl = (el: HTMLElement): boolean => typeof getComputedStyle === 'function' && getComputedStyle(el).direction === 'rtl';

/**
 * 器の始めの端から、項目の始めの端までの距離（px）。右から左の文書では右端から測る。
 * 項目の間の gap も含むので、1 度に何枚見せていても同じ式で動く。
 */
function startOffset(item: HTMLElement, first: HTMLElement, rtl: boolean): number {
  return rtl ? first.offsetLeft + first.offsetWidth - (item.offsetLeft + item.offsetWidth) : item.offsetLeft - first.offsetLeft;
}

/**
 * scroll-snap で横に送る器の、いまの位置と、位置への移動（B-12・U-28）。
 *
 * scroll-snap で実体を作り、ボタン・キー・自動再生は「位置を指示するだけ」にする（JS でトランスフォームを積むと、
 * 慣性スクロールと二重に管理することになって必ずずれる）。指示による移動だけを animate し、指で送った位置は読み取るだけにする。
 * 読み取った位置へこちらから scrollTo を返すと、スクロールが自分と綱引きして震えるため。
 * last は先頭に置ける最後の位置（1 度に複数枚見せるなら、項目の数より少ない）。
 */
export function useSnapTrack(
  last: number,
  initial: number,
): {
  trackRef: RefObject<HTMLDivElement | null>;
  index: number;
  source: IndexSource;
  go: (index: number) => void;
  onScroll: () => void;
} {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number | null>(null);
  /**
   * 指示で滑らかに送っている間の行き先と、そこまでの残りの距離。
   * 着くまでの途中の位置を「いまの位置」として読むと、位置が出発点へ戻ってから進み、数と onIndexChange が行き戻りする。
   */
  const headingRef = useRef<{ index: number; distance: number } | null>(null);
  const [state, setState] = useState<{ index: number; source: IndexSource }>(() => ({
    index: clampIndex(initial, last),
    source: 'init',
  }));
  const index = clampIndex(state.index, last);

  /** 項目の始めの端へ、器を送る。 */
  const place = useCallback((target: number, smooth: boolean): void => {
    const track = trackRef.current;
    const first = track?.children.item(0) as HTMLElement | null | undefined;
    const item = track?.children.item(target) as HTMLElement | null | undefined;
    if (!track || !first || !item) return;
    const rtl = isRtl(track);
    const offset = startOffset(item, first, rtl);
    const left = rtl ? -offset : offset;
    if (typeof track.scrollTo !== 'function') {
      headingRef.current = null;
      track.scrollLeft = left;
      return;
    }
    const animate = smooth && !motionStill(track);
    headingRef.current = animate ? { index: target, distance: Number.POSITIVE_INFINITY } : null;
    track.scrollTo({ left, behavior: animate ? 'smooth' : 'auto' });
  }, []);

  useEffect(() => {
    if (state.source === 'scroll') return;
    place(index, state.source === 'command');
  }, [index, state.source, place]);

  // 閉じた dialog の中など、測れない（幅 0）間に送った位置は効いていない（数だけが進み、見えるのは 1 枚目のままになる）。
  // 測れるようになったときに、いまの位置へ置き直す。
  const latest = useRef(index);
  latest.current = index;
  useEffect(() => {
    const track = trackRef.current;
    if (!track || !hasResizeObserver()) return undefined;
    let measurable = track.clientWidth > 0;
    const observer = new ResizeObserver(() => {
      const now = track.clientWidth > 0;
      if (now && !measurable) place(latest.current, false);
      measurable = now;
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, [place]);

  const onScroll = useCallback(() => {
    if (frameRef.current !== null) return;
    const raf =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : (cb: FrameRequestCallback) => setTimeout(() => cb(0), 16) as unknown as number;
    frameRef.current = raf(() => {
      frameRef.current = null;
      const track = trackRef.current;
      // 幅 0 は「0 だった」ではなく「測れない」（閉じた dialog の中など）。
      // ここで測ると位置が 0 に化け、ボタンやキーで進めた位置を巻き戻す。§10-1 と同じ穴。
      if (!track?.clientWidth) return;
      const items = [...track.children] as HTMLElement[];
      const first = items[0];
      if (!first) return;
      const rtl = isRtl(track);
      const position = Math.abs(track.scrollLeft);
      let nearest = 0;
      let best = Infinity;
      items.forEach((item, i) => {
        const distance = Math.abs(startOffset(item, first, rtl) - position);
        if (distance < best) {
          best = distance;
          nearest = i;
        }
      });
      const heading = headingRef.current;
      if (heading) {
        const target = items[heading.index];
        const distance = target ? Math.abs(startOffset(target, first, rtl) - position) : 0;
        // 行き先から遠ざかったら、指が割り込んでいる（滑らかな送りは、行き先へ近づくだけ）。そこからは、また位置を読む
        const interrupted = distance > heading.distance + 1;
        heading.distance = Math.min(heading.distance, distance);
        if (nearest !== heading.index && !interrupted) return;
        headingRef.current = null;
      }
      const next = clampIndex(nearest, last);
      setState((previous) => (previous.index === next ? previous : { index: next, source: 'scroll' }));
    });
  }, [last]);

  useEffect(
    () => () => {
      if (frameRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frameRef.current);
      }
    },
    [],
  );

  const go = useCallback(
    (next: number) => {
      const target = clampIndex(next, last);
      latest.current = target;
      // 測れない間（閉じた dialog の中など）の指示は、動かさずに置く。見えていないものを滑らせても伝わらず、開いた瞬間に途中から滑って見える
      setState({ index: target, source: trackRef.current?.clientWidth ? 'command' : 'init' });
    },
    [last],
  );

  return { trackRef, index, source: state.source, go, onScroll };
}
