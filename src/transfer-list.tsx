import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

import { Button } from './button';
import { useControllable } from './internal/controllable';
import { warnDuplicateKeys } from './internal/dom';
import { Icon } from './internal/icons';
import { navigate } from './internal/listbox';
import { useLiveStatus } from './internal/live-status';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { transferMove } from './internal/transfer';
import { useTypeahead } from './internal/typeahead';
import { useLabels } from './labels';
import { usePhrase } from './phrase';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface TransferItem {
  /** 項目を見分ける値。 */
  value: string;
  /** 表示と、文字を打って移るときに使う。 */
  label: string;
  /** 名前の下に添える補足。 */
  description?: string;
  /** 動かせない項目。いまある側に残る。 */
  disabled?: boolean;
}

export interface TransferListProps extends DataAttributes {
  /** 全体の名前（「表示する列」など）。画面には出さず、読み上げに使う。 */
  label: string;
  /** すべての項目。選んだ値（value）に入っているものが「選んだ項目」の側に、残りが「選べる項目」の側に並ぶ。 */
  items: readonly TransferItem[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  /** 選んだ値の並び。並びは items の順（動かした順ではない）。 */
  onValueChange?: (value: string[]) => void;
  /** 選べる側の見出し。既定は「選べる項目」。 */
  sourceLabel?: string;
  /** 選んだ側の見出し。既定は「選んだ項目」。 */
  targetLabel?: string;
  /** フォームで送るなら渡す（選んだ値ごとに、同じ name で送られる）。 */
  name?: string;
  className?: string;
}

type Side = 'source' | 'target';

/** 指している項目。値で持つ（項目が増えても減っても、同じ項目を指す）。その項目が一覧から無くなったら、同じ位置（index）の項目を指す。 */
interface Pointer {
  value: string | undefined;
  index: number;
}

const FIRST: Pointer = { value: undefined, index: 0 };

/**
 * 振り分けの一覧（U-85）。たくさんの項目から、いくつかを選んだ側へ移す（権限の割り当て・表示する列・配信先）。
 *
 * 2 つの一覧（role="listbox"）と、その間のボタン。一覧は Tab で 1 回だけ止まり、上下のキーで項目を指す。
 * Space で印を付け、Enter か間のボタンで、印を付けた項目を向かいの側へ移す。押す操作では、押して印を付け、
 * ダブルクリックでその項目だけを移す。移したことは、読み上げで知らせる。
 */
export function TransferList({ label, items, value, defaultValue = [], onValueChange, sourceLabel, targetLabel, name, className, ...rest }: TransferListProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const id = useId();
  const typeahead = useTypeahead();
  const rootRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useControllable<readonly string[]>(value, defaultValue, (next) => onValueChange?.([...next]), rootRef);
  // 印は、付けた側ごとに持つ。描くときに「いまその側にあって動かせる項目」で絞る
  // （後から動かせなくなった項目や、利用側が向かいへ移した項目に、外せない印を残さない）
  const [marked, setMarked] = useState<Record<Side, readonly string[]>>({ source: [], target: [] });
  const [active, setActive] = useState<Record<Side, Pointer>>({ source: FIRST, target: FIRST });
  const [focused, setFocused] = useState<Side | null>(null);
  const [status, tell] = useLiveStatus();
  // 頼んだ移動。選んだ値が変わった後に、受け入れられていたぶんだけを読み上げて、印を片づける。
  // 受け入れられなかったら、何もしない（value を渡している間は、決めるのは利用側）
  const asked = useRef<{ side: Side; moving: readonly string[] } | undefined>(undefined);
  useEffect(() => {
    const request = asked.current;
    if (!request) return;
    asked.current = undefined;
    const add = request.side === 'source';
    const moved = request.moving.filter((entry) => selected.includes(entry) === add);
    if (moved.length === 0) return;
    setMarked((previous) => ({ ...previous, [request.side]: previous[request.side].filter((entry) => !moved.includes(entry)) }));
    tell(labels.transferMoved(moved.length, add));
  }, [selected, tell, labels]);
  const keys = items.map((item) => item.value).join('\u0000');
  useEffect(() => {
    warnDuplicateKeys('TransferList', 'items[].value', keys.split('\u0000'));
  }, [keys]);

  const lists: Record<Side, TransferItem[]> = {
    source: items.filter((item) => !selected.includes(item.value)),
    target: items.filter((item) => selected.includes(item.value)),
  };
  const movable = (side: Side): string[] => lists[side].filter((item) => !item.disabled).map((item) => item.value);
  const markedIn = (side: Side): string[] => movable(side).filter((entry) => marked[side].includes(entry));
  const activeIn = (side: Side): number => {
    const list = lists[side];
    const pointer = active[side];
    if (pointer.value !== undefined && list[pointer.index]?.value === pointer.value) return pointer.index;
    const found = list.findIndex((item) => item.value === pointer.value);
    return found >= 0 ? found : Math.min(pointer.index, list.length - 1);
  };
  const point = (side: Side, index: number): void => setActive({ ...active, [side]: { value: lists[side][index]?.value, index } });

  const move = (side: Side, moving: readonly string[]): void => {
    const next = transferMove(items, selected, moving, side === 'source');
    // 実際に動く項目。数は、ここから数える（value に同じ値が重なっていると、長さの差では数えられない）
    const moved = moving.filter((entry) => next.includes(entry) !== selected.includes(entry));
    if (moved.length === 0) return;
    asked.current = { side, moving: moved };
    setSelected(next);
  };
  const toggle = (side: Side, item: TransferItem | undefined): void => {
    if (!item || item.disabled) return;
    const own = markedIn(side);
    setMarked({ ...marked, [side]: own.includes(item.value) ? own.filter((entry) => entry !== item.value) : [...own, item.value] });
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLUListElement>, side: Side): void => {
    const list = lists[side];
    const at = activeIn(side);
    const go = (index: number): void => {
      point(side, index);
      event.currentTarget.children[index]?.scrollIntoView?.({ block: 'nearest' });
    };
    // 押しっぱなし（repeat）では、付け外しも移動も繰り返さない。既定の動きは止めたまま
    if (event.key === ' ' && !typeahead.typing()) {
      event.preventDefault();
      if (!event.repeat) toggle(side, list[at]);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.repeat) return;
      const own = markedIn(side);
      const current = list[at];
      // 指している項目が向かいへ移ったら、同じ位置の項目を指す（続けて Enter を押して、次の項目を移せる）
      if (current) point(side, at);
      move(side, own.length > 0 ? own : current ? [current.value] : []);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      const all = movable(side);
      setMarked({ ...marked, [side]: markedIn(side).length === all.length ? [] : all });
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const next = navigate(event.key, list, at);
    if (next !== null) {
      event.preventDefault();
      if (next >= 0) go(next);
      return;
    }
    if (event.key.length === 1) {
      // 語として読んだキーは、既定の動きを止める（途中の空白で、一覧が 1 画面ぶん送られる）
      event.preventDefault();
      const found = typeahead.find(event.key, at, list.map((item) => item.label), (index) => Boolean(list[index]?.disabled));
      if (found >= 0) go(found);
    }
  };

  const pane = (side: Side): ReactNode => {
    const list = lists[side];
    const at = activeIn(side);
    const own = markedIn(side);
    const listId = `${id}-${side}`;
    return (
      <div className="g-transfer-pane">
        <div className="g-transfer-head">
          <span id={`${listId}-label`} className="g-transfer-title">
            {phrase(side === 'source' ? (sourceLabel ?? labels.transferAvailable) : (targetLabel ?? labels.transferChosen))}
          </span>
          <span id={`${listId}-count`} className="g-transfer-count">
            {labels.transferCount(own.length, list.length)}
          </span>
        </div>
        <ul
          id={listId}
          className="g-listbox g-transfer-list"
          role="listbox"
          tabIndex={0}
          aria-multiselectable="true"
          aria-labelledby={`${listId}-label`}
          aria-describedby={`${listId}-count`}
          aria-activedescendant={at >= 0 ? `${listId}-${String(at)}` : undefined}
          onKeyDown={(event) => onKeyDown(event, side)}
          onFocus={() => setFocused(side)}
          onBlur={() => setFocused(null)}
        >
          {list.map((item, index) => (
            <li
              key={item.value}
              id={`${listId}-${String(index)}`}
              className="g-option"
              role="option"
              aria-selected={own.includes(item.value)}
              aria-disabled={item.disabled ? true : undefined}
              data-active={focused === side && index === at ? '' : undefined}
              onClick={() => {
                point(side, index);
                toggle(side, item);
              }}
              onDoubleClick={() => move(side, [item.value])}
            >
              <Icon name="check" className="g-option-check" />
              <span className="g-option-label">
                {phrase(item.label)}
                {item.description ? <span className="g-transfer-desc">{phrase(item.description)}</span> : null}
              </span>
            </li>
          ))}
        </ul>
        {list.length === 0 ? <p className="g-listbox-empty g-transfer-empty">{phrase(labels.transferEmpty)}</p> : null}
      </div>
    );
  };

  const action = (side: Side, all: boolean): ReactNode => {
    const moving = all ? movable(side) : markedIn(side);
    const add = side === 'source';
    const icon = <Icon name={add ? 'chevronRight' : 'chevronLeft'} className="g-transfer-arrow" />;
    return (
      <Button size="sm" aria-disabled={moving.length === 0 ? true : undefined} iconStart={add ? undefined : icon} iconEnd={add ? icon : undefined} onClick={() => move(side, moving)}>
        {all ? (add ? labels.transferAddAll : labels.transferRemoveAll) : add ? labels.transferAdd : labels.transferRemove}
      </Button>
    );
  };

  return (
    <div {...domPassthrough(rest, 'TransferList')} ref={rootRef} className={cx('g-transfer', className)} role="group" aria-label={label}>
      {/* 器の幅で並びを変える（@container は、器そのものには当たらないので、並びは 1 つ内側に持つ） */}
      <div className="g-transfer-body">
        {pane('source')}
        <div className="g-transfer-actions">
          {action('source', false)}
          {action('target', false)}
          {action('source', true)}
          {action('target', true)}
        </div>
        {pane('target')}
      </div>
      {name === undefined ? null : selected.map((entry) => <input key={entry} type="hidden" name={name} value={entry} />)}
      {status}
    </div>
  );
}
