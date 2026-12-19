import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import { motionStill, readCssDurationMs } from './internal/dom';
import { PathIcon } from './internal/icons';
import { useEvent } from './internal/use-event';
import { useLabels } from './labels';
import { Menu, type MenuEntry } from './overlay';

/**
 * 並べ替えの仕組み。並べ替えられる一覧（U-40）とかんばん（U-41）が共有する。
 *
 * 項目は「束」（一覧なら 1 つ、かんばんなら列）の中に並ぶ。動かし方は 3 つで、どれも同じ onMove に行き着く。
 *   - つまみを掴んで引く。引いている間は、項目の写しを top layer に出してポインタに付け、元の項目は置く先へ
 *     先に動かして見せる（離すまで onMove は呼ばない。Esc でやめる）
 *   - つまみを押す（Enter・Space）と開くメニューから選ぶ。引く動きのできない人の道（WCAG 2.5.7）
 *   - つまみの上で Alt + 矢印キー
 * 動かしたら、読み上げの領域で名前と新しい位置を伝える。項目が動いた先へは、前の位置から滑らせる（FLIP）。
 *
 * DOM の印: 束の当たり（列の全体）に data-reorder-zone、項目を直に並べる要素に data-reorder-list、
 * 項目に data-reorder-item。位置はこの印から読むので、項目ごとの ref は要らない。
 */

export interface ReorderGroup {
  id: string;
  /** 束の名前（かんばんの列の名前）。読み上げとメニューに使う。 */
  label: string;
  ids: readonly string[];
}

export interface ReorderPlace {
  group: string;
  index: number;
}

export interface ReorderMove {
  id: string;
  from: ReorderPlace;
  to: ReorderPlace;
}

/** 項目のいまの位置。 */
export function placeOf(groups: readonly ReorderGroup[], id: string): ReorderPlace | null {
  for (const group of groups) {
    const index = group.ids.indexOf(id);
    if (index >= 0) return { group: group.id, index };
  }
  return null;
}

/** 項目を to へ移した並び。to.index は、移す項目を抜いた後の位置。変わらない束は同じ物を返す。 */
export function applyMove(groups: readonly ReorderGroup[], id: string, to: ReorderPlace): ReorderGroup[] {
  return groups.map((group) => {
    if (group.id !== to.group && !group.ids.includes(id)) return group;
    const ids = group.ids.filter((other) => other !== id);
    if (group.id === to.group) ids.splice(Math.min(to.index, ids.length), 0, id);
    return { ...group, ids };
  });
}

const samePlace = (a: ReorderPlace | null, b: ReorderPlace | null): boolean => a?.group === b?.group && a?.index === b?.index;

/** 引き始めるまでに動かす距離（px）。これより小さい動きは、つまみを押しただけ。 */
const DRAG_START = 4;
/** 送れる器の端からこの幅（px）に入ると、引いている間は器を送る。 */
const SCROLL_EDGE = 48;
/** 1 フレームに送る量の上限（px）。端に近いほど速い。 */
const SCROLL_STEP = 16;

const GRIP = 'M7.5 5.5h.01M12.5 5.5h.01M7.5 10h.01M12.5 10h.01M7.5 14.5h.01M12.5 14.5h.01';

interface Drag {
  id: string;
  /** 引き始めたときの並び。やめたら、ここへ戻る。 */
  origin: readonly ReorderGroup[];
  /** 置こうとしている並び。 */
  draft: readonly ReorderGroup[];
  width: number;
  height: number;
}

interface Pointer {
  id: string;
  pointerId: number;
  x: number;
  y: number;
  /** 掴んだ位置の、項目の左上からのずれ。 */
  dx: number;
  dy: number;
  started: boolean;
}

interface ReorderOptions {
  groups: readonly ReorderGroup[];
  /** 項目が束の中で並ぶ向き。 */
  orientation: 'vertical' | 'horizontal';
  nameOf: (id: string) => string;
  onMove: (move: ReorderMove, next: ReorderGroup[]) => void;
  /** 引いている間、ポインタに付ける写しの中身。index は、いま置こうとしている位置（束の中で 0 から）。 */
  renderGhost: (id: string, index: number) => ReactNode;
  disabled?: boolean;
}

export interface Reorder {
  rootRef: RefObject<HTMLDivElement | null>;
  /** 描く並び。引いている間は、置こうとしている並び。 */
  groups: readonly ReorderGroup[];
  /** 引いている項目。 */
  draggingId: string | null;
  /** 項目のつまみ（メニューの起点を兼ねる）。 */
  handle: (id: string) => ReactNode;
  /** 写しと読み上げの領域。根の最後に置く。 */
  overlay: ReactNode;
}

/** 写しの中に描く、つまみの見た目（押せない）。 */
export function ReorderGripMark(): ReactNode {
  return (
    <span className="g-reorder-grip">
      <span className="g-reorder-handle">
        <PathIcon d={GRIP} />
      </span>
    </span>
  );
}

const itemsOf = (list: Element): HTMLElement[] =>
  [...list.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el.dataset.reorderItem !== undefined);

const listOf = (zone: HTMLElement): HTMLElement | null =>
  zone.dataset.reorderList !== undefined ? zone : zone.querySelector<HTMLElement>('[data-reorder-list]');

/** 端からの近さで、送る量を決める。 */
const scrollStep = (at: number, low: number, high: number): number => {
  const edge = Math.min(SCROLL_EDGE, (high - low) / 3);
  if (at < low + edge) return -Math.ceil((Math.min(edge, low + edge - at) / edge) * SCROLL_STEP);
  if (at > high - edge) return Math.ceil((Math.min(edge, at - (high - edge)) / edge) * SCROLL_STEP);
  return 0;
};

/** ポインタが端に寄っている、送れる器（一覧から上へたどる）を送る。送ったら true。 */
function scrollNear(from: HTMLElement, x: number, y: number): boolean {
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

export function useReorder({ groups, orientation, nameOf, onMove, renderGhost, disabled = false }: ReorderOptions): Reorder {
  const labels = useLabels();
  const rootRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [status, setStatus] = useState('');
  const pointer = useRef<Pointer | null>(null);
  /** つまみを押している間（引き始める前も含む）。 */
  const [pressed, setPressed] = useState(false);
  /** 動かす前の項目の位置。次に描いた後、ここから滑らせる。 */
  const before = useRef<Map<string, { x: number; y: number }> | null>(null);
  const playing = useRef(new WeakMap<Element, Animation>());
  /** 動かした後にフォーカスを戻すつまみ（DOM の中を動いた要素は、フォーカスを失う）。 */
  const refocus = useRef<string | null>(null);
  const vertical = orientation === 'vertical';
  const shown = drag ? drag.draft : groups;

  const find = (selector: string): HTMLElement[] => [...(rootRef.current?.querySelectorAll<HTMLElement>(selector) ?? [])];
  const itemEl = (id: string): HTMLElement | undefined => find('[data-reorder-item]').find((el) => el.dataset.reorderItem === id);

  /** いまの見えている位置を覚える。写しから滑らせる項目は、写しの位置で上書きする。 */
  const remember = (ghostFor?: string): void => {
    const map = new Map<string, { x: number; y: number }>();
    for (const el of find('[data-reorder-item]')) {
      const box = el.getBoundingClientRect();
      map.set(el.dataset.reorderItem ?? '', { x: box.left, y: box.top });
    }
    const ghost = ghostRef.current?.getBoundingClientRect();
    if (ghostFor !== undefined && ghost) map.set(ghostFor, { x: ghost.left, y: ghost.top });
    before.current = map;
  };

  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    const root = rootRef.current;
    if (root && refocus.current !== null) {
      const handle = itemEl(refocus.current)?.querySelector<HTMLElement>('.g-reorder-handle');
      refocus.current = null;
      if (handle && root.ownerDocument.activeElement !== handle) handle.focus();
    }
    if (!from || !root || motionStill(root)) return;
    const duration = readCssDurationMs(root, '--g-dur-slow', 260);
    const easing = getComputedStyle(root).getPropertyValue('--g-ease-move').trim() || 'ease';
    for (const el of find('[data-reorder-item]')) {
      const was = from.get(el.dataset.reorderItem ?? '');
      // 途中の動きは止めてから測る（止めないと、動いている途中の位置を置く先と読んでしまう）
      playing.current.get(el)?.cancel();
      if (!was || typeof (el.animate as unknown) !== 'function') continue;
      const box = el.getBoundingClientRect();
      const dx = was.x - box.left;
      const dy = was.y - box.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      playing.current.set(el, el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { duration, easing }));
    }
  });

  const announce = (id: string, next: readonly ReorderGroup[]): void => {
    const place = placeOf(next, id);
    const group = next.find((candidate) => candidate.id === place?.group);
    if (!place || !group) return;
    const position = place.index + 1;
    setStatus(
      next.length > 1
        ? labels.itemMovedToGroup(nameOf(id), group.label, position, group.ids.length)
        : labels.itemMoved(nameOf(id), position, group.ids.length),
    );
  };

  /** メニューとキーからの移動。すぐに確定する。 */
  const move = (id: string, to: ReorderPlace): void => {
    const from = placeOf(groups, id);
    if (!from || samePlace(from, to)) return;
    const next = applyMove(groups, id, to);
    remember();
    refocus.current = id;
    onMove({ id, from, to }, next);
    announce(id, next);
  };

  /** 画面の点を、置く先（束と、引いている項目を抜いた後の位置）に直す。 */
  const placeAt = (x: number, y: number, id: string): { place: ReorderPlace; list: HTMLElement } | null => {
    let zone: HTMLElement | null = null;
    let nearest = Number.POSITIVE_INFINITY;
    for (const el of find('[data-reorder-zone]')) {
      const box = el.getBoundingClientRect();
      const distance = Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
      if (distance < nearest) {
        nearest = distance;
        zone = el;
      }
    }
    const list = zone ? listOf(zone) : null;
    if (!zone || !list) return null;
    const box = list.getBoundingClientRect();
    const rtl = !vertical && getComputedStyle(list).direction === 'rtl';
    // 並ぶ向きの位置を、一覧の中の座標に直す。項目の位置は変形（滑っている途中）に左右されないレイアウトの値で比べる
    const at = vertical ? y - box.top - list.clientTop + list.scrollTop : x - box.left - list.clientLeft + list.scrollLeft;
    let index = 0;
    for (const el of itemsOf(list)) {
      if (el.dataset.reorderItem === id) continue;
      const middle = vertical ? el.offsetTop + el.offsetHeight / 2 : el.offsetLeft + el.offsetWidth / 2;
      if (rtl ? middle > at : middle < at) index += 1;
    }
    return { place: { group: zone.dataset.reorderZone ?? '', index }, list };
  };

  /** ポインタの位置へ写しを動かし、置く先が変わったら並びを描き直す。送れる器を返す（端で送るため）。 */
  const track = useEvent((x: number, y: number): HTMLElement | null => {
    const current = pointer.current;
    if (!current || !drag) return null;
    current.x = x;
    current.y = y;
    if (ghostRef.current) ghostRef.current.style.translate = `${x - current.dx}px ${y - current.dy}px`;
    const target = placeAt(x, y, drag.id);
    if (!target) return null;
    if (!samePlace(placeOf(drag.draft, drag.id), target.place)) {
      remember();
      setDrag({ ...drag, draft: applyMove(drag.draft, drag.id, target.place) });
    }
    return target.list;
  });

  const finish = useEvent((commit: boolean): void => {
    pointer.current = null;
    setPressed(false);
    if (!drag) return;
    // 列をまたぐと項目は作り直され、掴んでいたつまみはフォーカスを失う。どこにも無ければ、置いた項目のつまみへ戻す
    // （ほかの所にフォーカスがあるなら奪わない）
    const doc = rootRef.current?.ownerDocument;
    if (doc && (doc.activeElement === null || doc.activeElement === doc.body)) refocus.current = drag.id;
    remember(commit ? drag.id : undefined);
    setDrag(null);
    const from = placeOf(drag.origin, drag.id);
    const to = placeOf(drag.draft, drag.id);
    if (!commit || !from || !to || samePlace(from, to)) return;
    onMove({ id: drag.id, from, to }, [...drag.draft]);
    announce(drag.id, drag.draft);
  });

  const dragId = drag?.id ?? null;

  // 写しを top layer に出す（重なりの順を z-index で決めない）。出した直後に、ポインタの位置へ置く
  useLayoutEffect(() => {
    const ghost = ghostRef.current;
    const current = pointer.current;
    if (dragId === null || !ghost) return;
    ghost.inert = true;
    if (typeof (ghost.showPopover as unknown) === 'function') ghost.showPopover();
    if (current) ghost.style.translate = `${current.x - current.dx}px ${current.y - current.dy}px`;
  }, [dragId]);

  // 引いている間: 端に寄ったら器を送り、Esc でやめる
  useEffect(() => {
    if (dragId === null) return undefined;
    const view = rootRef.current?.ownerDocument.defaultView;
    if (!view) return undefined;
    let frame = 0;
    const tick = (): void => {
      const current = pointer.current;
      const list = current ? track(current.x, current.y) : null;
      if (current && list && scrollNear(list, current.x, current.y)) track(current.x, current.y);
      frame = view.requestAnimationFrame(tick);
    };
    frame = view.requestAnimationFrame(tick);
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      // 外のモーダルまで閉じない
      event.preventDefault();
      event.stopPropagation();
      finish(false);
    };
    view.addEventListener('keydown', onKey, true);
    return () => {
      view.cancelAnimationFrame(frame);
      view.removeEventListener('keydown', onKey, true);
    };
  }, [dragId, track, finish]);

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>, id: string): void => {
    if (event.button !== 0 || disabled) return;
    pointer.current = { id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0, started: false };
    setPressed(true);
  };

  const onPointerMove = useEvent((event: PointerEvent): void => {
    const current = pointer.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (current.started) {
      track(event.clientX, event.clientY);
      return;
    }
    if (Math.hypot(event.clientX - current.x, event.clientY - current.y) < DRAG_START) return;
    const box = itemEl(current.id)?.getBoundingClientRect();
    if (!box) return;
    // 掴んだ位置（動き出す前の点）と項目のずれを保つ
    current.dx = current.x - box.left;
    current.dy = current.y - box.top;
    current.x = event.clientX;
    current.y = event.clientY;
    current.started = true;
    setDrag({ id: current.id, origin: groups, draft: groups, width: box.width, height: box.height });
  });

  const onPointerUp = useEvent((event: PointerEvent): void => {
    const current = pointer.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (current.started) {
      track(event.clientX, event.clientY);
      // 引いた後に届く click（つまみと離した所の共通の祖先に届く）で、メニューや利用側の操作を動かさない
      const view = rootRef.current?.ownerDocument.defaultView;
      const swallow = (click: MouseEvent): void => {
        click.preventDefault();
        click.stopPropagation();
      };
      view?.addEventListener('click', swallow, true);
      setTimeout(() => view?.removeEventListener('click', swallow, true), 0);
    }
    finish(true);
  });

  // 押している間の動きと離す合図は、つまみではなく window で受ける。並べ替えると項目の DOM が動き（列をまたぐと
  // 作り直され）、つまみに付けたポインタのキャプチャは外れるので、つまみで待っていると離す合図を取りこぼす
  useEffect(() => {
    if (!pressed) return undefined;
    const view = rootRef.current?.ownerDocument.defaultView;
    if (!view) return undefined;
    const cancel = (event: PointerEvent): void => {
      if (pointer.current?.pointerId === event.pointerId) finish(false);
    };
    const leave = (): void => finish(false);
    view.addEventListener('pointermove', onPointerMove, true);
    view.addEventListener('pointerup', onPointerUp, true);
    view.addEventListener('pointercancel', cancel, true);
    // 窓を離れると、離す合図がここへ届かないことがある
    view.addEventListener('blur', leave);
    return () => {
      view.removeEventListener('pointermove', onPointerMove, true);
      view.removeEventListener('pointerup', onPointerUp, true);
      view.removeEventListener('pointercancel', cancel, true);
      view.removeEventListener('blur', leave);
    };
  }, [pressed, onPointerMove, onPointerUp, finish]);

  /** つまみの上の Alt + 矢印。並ぶ向きの矢印で前後へ、交わる向きの矢印で隣の束へ。 */
  const onKeyDownCapture = (event: ReactKeyboardEvent<HTMLElement>, id: string): void => {
    if (!event.altKey || !(event.target instanceof HTMLElement) || !event.target.classList.contains('g-reorder-handle')) return;
    const place = placeOf(groups, id);
    const at = groups.findIndex((group) => group.id === place?.group);
    const group = groups[at];
    if (!place || !group) return;
    const rtl = rootRef.current !== null && getComputedStyle(rootRef.current).direction === 'rtl';
    const inline = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    const block = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    const along = vertical ? block : rtl ? -inline : inline;
    const across = vertical ? (rtl ? -inline : inline) : block;
    if (along === 0 && across === 0) return;
    // メニューを開く矢印として読ませない
    event.preventDefault();
    event.stopPropagation();
    const index = place.index + along;
    const other = groups[at + across];
    if (along !== 0 && index >= 0 && index < group.ids.length) move(id, { group: group.id, index });
    else if (across !== 0 && other) move(id, { group: other.id, index: Math.min(place.index, other.ids.length) });
  };

  const handle = (id: string): ReactNode => {
    const place = placeOf(groups, id);
    const group = groups.find((candidate) => candidate.id === place?.group);
    if (!place || !group) return null;
    const last = group.ids.length - 1;
    const within = (value: string, label: string, index: number, shortcut?: string): MenuEntry => ({
      value,
      label,
      shortcut,
      disabled: index === place.index,
      onSelect: () => move(id, { group: group.id, index }),
    });
    const others = groups.filter((candidate) => candidate.id !== group.id);
    const items: MenuEntry[] = [
      within('backward', labels.moveBackward, Math.max(0, place.index - 1), vertical ? 'Alt+↑' : undefined),
      within('forward', labels.moveForward, Math.min(last, place.index + 1), vertical ? 'Alt+↓' : undefined),
      within('start', labels.moveToStart, 0),
      within('end', labels.moveToEnd, last),
      ...(others.length > 0 ? [{ type: 'separator' } as const] : []),
      // ほかの束へは先頭に置く（送らなくても見える所）
      ...others.map((other) => ({ value: `group:${other.id}`, label: labels.moveToGroup(other.label), onSelect: () => move(id, { group: other.id, index: 0 }) })),
    ];
    return (
      <span className="g-reorder-grip" onKeyDownCapture={(event) => onKeyDownCapture(event, id)}>
        <Menu
          items={items}
          trigger={
            <button
              type="button"
              className="g-reorder-handle"
              aria-label={labels.reorderItem(nameOf(id))}
              disabled={disabled}
              onPointerDown={(event) => onPointerDown(event, id)}
            >
              <PathIcon d={GRIP} />
            </button>
          }
        />
      </span>
    );
  };

  const overlay = (
    <>
      {drag ? (
        <div ref={ghostRef} className="g-reorder-ghost" popover="manual" aria-hidden="true" style={{ inlineSize: drag.width, blockSize: drag.height }}>
          {renderGhost(drag.id, placeOf(drag.draft, drag.id)?.index ?? 0)}
        </div>
      ) : null}
      <span className="g-sr-only" role="status">
        {status}
      </span>
    </>
  );

  return { rootRef, groups: shown, draggingId: dragId, handle, overlay };
}
