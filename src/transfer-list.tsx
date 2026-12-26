import { useEffect, useId, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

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
  const [selected, setSelected] = useControllable<readonly string[]>(value, defaultValue, (next) => onValueChange?.([...next]));
  const [marked, setMarked] = useState<readonly string[]>([]);
  const [active, setActive] = useState<Record<Side, number>>({ source: 0, target: 0 });
  const [focused, setFocused] = useState<Side | null>(null);
  const [status, tell] = useLiveStatus();
  const keys = items.map((item) => item.value).join('\u0000');
  useEffect(() => {
    warnDuplicateKeys('TransferList', 'items[].value', keys.split('\u0000'));
  }, [keys]);

  const lists: Record<Side, TransferItem[]> = {
    source: items.filter((item) => !selected.includes(item.value)),
    target: items.filter((item) => selected.includes(item.value)),
  };
  const movable = (side: Side): string[] => lists[side].filter((item) => !item.disabled).map((item) => item.value);
  const markedIn = (side: Side): string[] => movable(side).filter((entry) => marked.includes(entry));

  const move = (side: Side, moving: readonly string[]): void => {
    const next = transferMove(items, selected, moving, side === 'source');
    const count = Math.abs(next.length - selected.length);
    if (count === 0) return;
    setSelected(next);
    setMarked(marked.filter((entry) => !moving.includes(entry)));
    tell(labels.transferMoved(count, side === 'source'));
  };
  const toggle = (item: TransferItem | undefined): void => {
    if (!item || item.disabled) return;
    setMarked(marked.includes(item.value) ? marked.filter((entry) => entry !== item.value) : [...marked, item.value]);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLUListElement>, side: Side): void => {
    const list = lists[side];
    const at = Math.min(active[side], list.length - 1);
    const point = (index: number): void => {
      setActive({ ...active, [side]: index });
      event.currentTarget.children[index]?.scrollIntoView?.({ block: 'nearest' });
    };
    if (event.key === ' ' && !typeahead.typing()) {
      event.preventDefault();
      toggle(list[at]);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const own = markedIn(side);
      const current = list[at];
      move(side, own.length > 0 ? own : current ? [current.value] : []);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      const all = movable(side);
      const rest = marked.filter((entry) => !all.includes(entry));
      setMarked(all.every((entry) => marked.includes(entry)) ? rest : [...rest, ...all]);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const next = navigate(event.key, list, at);
    if (next !== null) {
      event.preventDefault();
      if (next >= 0) point(next);
      return;
    }
    if (event.key.length === 1) {
      const found = typeahead.find(event.key, at, list.map((item) => item.label), (index) => Boolean(list[index]?.disabled));
      if (found >= 0) point(found);
    }
  };

  const pane = (side: Side): ReactNode => {
    const list = lists[side];
    const at = Math.min(active[side], list.length - 1);
    const listId = `${id}-${side}`;
    return (
      <div className="g-transfer-pane">
        <div className="g-transfer-head">
          <span id={`${listId}-label`} className="g-transfer-title">
            {phrase(side === 'source' ? (sourceLabel ?? labels.transferAvailable) : (targetLabel ?? labels.transferChosen))}
          </span>
          <span id={`${listId}-count`} className="g-transfer-count">
            {labels.transferCount(markedIn(side).length, list.length)}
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
              aria-selected={marked.includes(item.value)}
              aria-disabled={item.disabled ? true : undefined}
              data-active={focused === side && index === at ? '' : undefined}
              onClick={() => {
                setActive({ ...active, [side]: index });
                toggle(item);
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
    <div {...domPassthrough(rest, 'TransferList')} className={cx('g-transfer', className)} role="group" aria-label={label}>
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
