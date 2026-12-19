/*
 * 掴んで引いている間、ポインタが端に寄った器を送る。並べ替え（U-40・U-41）と予定表（U-42）が共有する。
 */

/** 引き始めるまでに動かす距離（px）。これより小さい動きは、押しただけ。 */
export const DRAG_START = 4;
/** 送れる器の端からこの幅（px）に入ると、引いている間は器を送る。 */
const SCROLL_EDGE = 48;
/** 1 フレームに送る量の上限（px）。端に近いほど速い。 */
const SCROLL_STEP = 16;

/** 端からの近さで、送る量を決める。 */
const scrollStep = (at: number, low: number, high: number): number => {
  const edge = Math.min(SCROLL_EDGE, (high - low) / 3);
  if (at < low + edge) return -Math.ceil((Math.min(edge, low + edge - at) / edge) * SCROLL_STEP);
  if (at > high - edge) return Math.ceil((Math.min(edge, at - (high - edge)) / edge) * SCROLL_STEP);
  return 0;
};

/** ポインタが端に寄っている、送れる器（from から上へたどる。文書も）を送る。送ったら true。 */
export function scrollNear(from: HTMLElement, x: number, y: number): boolean {
  const page = from.ownerDocument.scrollingElement;
  let moved = false;
  for (let el: HTMLElement | null = from; el; el = el.parentElement) {
    const isPage = el === page;
    const style = getComputedStyle(el);
    const box = isPage ? { top: 0, left: 0, bottom: el.clientHeight, right: el.clientWidth } : el.getBoundingClientRect();
    const scrolls = (overflow: string): boolean => isPage || overflow === 'auto' || overflow === 'scroll';
    if (scrolls(style.overflowY) && el.scrollHeight > el.clientHeight) {
      const before = el.scrollTop;
      el.scrollTop += scrollStep(y, box.top, box.bottom);
      moved = moved || el.scrollTop !== before;
    }
    if (scrolls(style.overflowX) && el.scrollWidth > el.clientWidth) {
      const before = el.scrollLeft;
      el.scrollLeft += scrollStep(x, box.left, box.right);
      moved = moved || el.scrollLeft !== before;
    }
  }
  return moved;
}
