import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

import { domPassthrough, type DataAttributes } from './internal/passthrough';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface ToolbarProps extends DataAttributes {
  /** ツールバーの名前（読み上げ）。「書式」「表示」のように、まとめている操作を言う。 */
  label: string;
  /** 中の操作（Button・IconButton・Menu・Select・ToolbarGroup など）。 */
  children: ReactNode;
  /** 並べる向き。既定 'horizontal'。'vertical' は道具の列（↑↓ で移る）。 */
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export interface ToolbarGroupProps {
  /** まとまりの名前（読み上げ）。 */
  label: string;
  children: ReactNode;
  /** 'end' にすると、このまとまりから後ろを終わりの側へ寄せる。 */
  align?: 'end';
  className?: string;
}

/** ツールバーの中で、Tab の止まり先になれる操作。 */
const ITEMS = 'button, a[href], input:not([type="hidden"]), select, textarea, [role="combobox"], [role="slider"]';
/** 矢印キーを自分では使わない input（ほかの input は、入力位置や選択を矢印で動かす）。 */
const PLAIN_INPUTS: readonly string[] = ['button', 'checkbox', 'color', 'file', 'image', 'reset', 'submit'];

/** 同じ名前のラジオは 1 つの止まり先（選んでいる 1 つ。無ければ最初の 1 つ）にまとめる。 */
function standsForGroup(radio: HTMLInputElement, root: HTMLElement): boolean {
  if (radio.checked || !radio.name) return true;
  const group = [...root.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter((other) => other.name === radio.name);
  return !group.some((other) => other.checked) && group[0] === radio;
}

/** いま止まり先になれる操作を、文書の順に並べる。使えない操作と、中に開いたポップアップの中身は数えない。 */
function itemsOf(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(ITEMS)].filter((element) => {
    if (element.matches(':disabled') || element.closest('[hidden], [inert]')) return false;
    const popup = element.closest('[popover]');
    if (popup && root.contains(popup)) return false;
    return !(element instanceof HTMLInputElement && element.type === 'radio') || standsForGroup(element, root);
  });
}

/** その操作が、ツールバーの向きの矢印キー（と Home / End）を自分で使うか。 */
function ownsArrows(element: HTMLElement, vertical: boolean): boolean {
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement || element.isContentEditable) return true;
  if (element instanceof HTMLInputElement) return !PLAIN_INPUTS.includes(element.type);
  const role = element.getAttribute('role');
  // 一覧を開く起点は ↑↓ で開くので、縦のツールバーでは矢印を渡す
  return role === 'slider' || (role === 'combobox' && vertical);
}

interface Stops {
  /** いまの止まり先。 */
  current: HTMLElement | null;
  /** tabindex を書いた操作。止まり先から外れたら、書いたものだけを消す（中の部品が自分で書いた tabindex には触らない）。 */
  written: WeakSet<HTMLElement>;
}

/**
 * Tab の止まり先を 1 つにする。フォーカスのある操作、無ければ前の止まり先、それも無ければ最初の操作。
 * 止まり先の操作が無くなった・使えなくなったときも、止まり先を残す（残さないと、キーボードでツールバーへ入れなくなる）。
 */
function syncStop(root: HTMLElement, stops: Stops): void {
  const items = itemsOf(root);
  const focused = root.ownerDocument.activeElement;
  const previous = stops.current;
  const stop = items.find((element) => element === focused) ?? (previous && items.includes(previous) ? previous : items[0]) ?? null;
  stops.current = stop;
  for (const element of root.querySelectorAll<HTMLElement>(ITEMS)) {
    if (items.includes(element)) {
      element.tabIndex = element === stop ? 0 : -1;
      stops.written.add(element);
    } else if (stops.written.delete(element)) {
      // 止まり先から外れた操作（選んでいないラジオ・使えなくなったボタン）に、前に書いた tabindex を残さない
      element.removeAttribute('tabindex');
    }
  }
}

/**
 * ツールバー。U-36（WAI-ARIA APG の toolbar）。
 *
 * 中の操作をまとめて 1 つの Tab の止まり先にし、←→（縦なら ↑↓）と Home / End で操作の間を移る。
 * 止まり先は前にフォーカスのあった操作を覚える。中の操作は何でもよく（専用の部品で包まない）、
 * 描いた後の DOM から拾う。文字の欄・ラジオ・スライダーのように矢印キーを自分で使う操作の上では、矢印を奪わない
 * （入れるなら 1 つだけ、最後に置く）。使えない理由を伝える `aria-disabled` の操作には止まる。
 */
export function Toolbar({ label, children, orientation = 'horizontal', className, ...rest }: ToolbarProps): ReactNode {
  const rootRef = useRef<HTMLDivElement>(null);
  const [stops] = useState<Stops>(() => ({ current: null, written: new WeakSet() }));
  const vertical = orientation === 'vertical';

  const sync = (): void => {
    if (rootRef.current) syncStop(rootRef.current, stops);
  };

  // 描くたびに拾い直す（操作が足された・使えなくなったとき）
  useLayoutEffect(sync);

  // 中の部品が自分の状態で変わる（取り消すものが無くなって「取り消す」が使えなくなる、など）と、ツールバーは描き直されない
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof MutationObserver !== 'function') return undefined;
    const observer = new MutationObserver(() => syncStop(root, stops));
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'inert'] });
    return () => observer.disconnect();
  }, [stops]);

  // 中の部品（メニューの起点など）が同じキーを使う前に受ける。受けたキーは中へ渡さない
  const onKeyDownCapture = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const root = rootRef.current;
    if (!root || event.altKey || event.ctrlKey || event.metaKey) return;
    const items = itemsOf(root);
    const index = items.indexOf(event.target as HTMLElement);
    const current = items[index];
    if (!current) return;
    const rtl = !vertical && getComputedStyle(root).direction === 'rtl';
    const forward = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    let target: HTMLElement | undefined;
    if (event.key === forward) target = items[(index + 1) % items.length];
    else if (event.key === backward) target = items[(index - 1 + items.length) % items.length];
    else if (event.key === 'Home') target = items[0];
    else if (event.key === 'End') target = items[items.length - 1];
    else return;
    if (ownsArrows(current, vertical)) return;
    event.preventDefault();
    event.stopPropagation();
    target?.focus();
  };

  return (
    <div
      {...domPassthrough(rest, 'Toolbar')}
      ref={rootRef}
      role="toolbar"
      aria-label={label}
      aria-orientation={vertical ? 'vertical' : undefined}
      className={cx('g-toolbar', className)}
      data-orientation={orientation}
      // フォーカスが入った操作と、選び直したラジオを、次の止まり先にする
      onFocusCapture={sync}
      onChangeCapture={sync}
      onKeyDownCapture={onKeyDownCapture}
    >
      {children}
    </div>
  );
}

/** ツールバーの中のまとまり（名前のある group）。まとまりの間は 1px の線で区切る。U-36。 */
export function ToolbarGroup({ label, children, align, className }: ToolbarGroupProps): ReactNode {
  return (
    <div role="group" aria-label={label} className={cx('g-toolbar-group', className)} data-align={align}>
      {children}
    </div>
  );
}
