import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

import type { ControlAria } from './fields';
import { cascadeColumns, cascadeIsLeaf, cascadeStart, cascadeTrail } from './internal/cascade';
import { useControllable } from './internal/controllable';
import { warnDuplicateKeys } from './internal/dom';
import { Icon } from './internal/icons';
import { firstEnabled, navigate } from './internal/listbox';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { Popup } from './internal/popup';
import { useTypeahead } from './internal/typeahead';
import { useLabels } from './labels';
import { usePhrase } from './phrase';

export interface CascaderOption {
  value: string;
  /** 表示と文字送りに使う。文字列に限るのは、打った文字と突き合わせ、選んだ道筋を 1 行の字にするため。 */
  label: string;
  /** 下の階層。無い（か、空の）選択肢が、選べる末端。 */
  children?: readonly CascaderOption[];
  disabled?: boolean;
}

export interface CascaderProps extends ControlAria, DataAttributes {
  /** 根の階層の選択肢。value は、同じ親の中で重ならないこと（別の親の下なら、同じでよい）。 */
  options: readonly CascaderOption[];
  /** 選んでいる末端までの value の並び（根から順）。空の並びは未選択。渡すと制御になる。 */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** 未選択のときの表示。既定は labels.choose。 */
  placeholder?: string;
  disabled?: boolean;
  /** 渡すと、同じ名前の hidden input を階層ごとに置く（FormData.getAll(name) が、根から順の value になる）。 */
  name?: string;
  className?: string;
}

/** 選んだ道筋を 1 行にするときの区切り。 */
const SEPARATOR = ' / ';
const NONE: readonly string[] = [];

/**
 * 階層のセレクト。I-47。
 *
 * 大分類 → 中分類 → 小分類のように、階層を順にたどって末端を 1 つ選ぶ。階層は列で並べ、指している選択肢の下の階層を、
 * 隣の列に出す。Select（I-11）と同じく、フォーカスはボタンに置いたまま、aria-activedescendant で指している選択肢を伝える。
 * 一覧は木（role="tree"）で、列はまとまり（role="group"）。DOM の入れ子では階層を表せないので、階層・順番・数を
 * aria-level・aria-posinset・aria-setsize で伝える。
 *
 * ↑↓ Home End で同じ列の中を動き、→ で下の階層へ入り、← で戻る。Enter / Space は、下の階層があれば入り、末端なら決める。
 * 文字を打つと、列の中の、その文字で始まる選択肢へ飛ぶ。Esc は一覧だけを閉じる。
 */
export function Cascader({
  options,
  value,
  defaultValue = NONE,
  onValueChange,
  placeholder,
  disabled = false,
  name,
  id,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  ...rest
}: CascaderProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const [selected, setSelected] = useControllable<readonly string[]>(value, defaultValue, (next) => onValueChange?.([...next]));
  const [open, setOpen] = useState(false);
  const [wanted, setActive] = useState<readonly string[]>(NONE);
  const [labelId, setLabelId] = useState<string>();
  const anchorRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const typeahead = useTypeahead();
  const treeId = `${useId()}-tree`;

  // 選んでいる道筋。末端までたどれなければ（選択肢が変わった・途中までの値を渡された）、未選択として見せる
  const chosen = cascadeTrail(options, selected);
  const leaf = chosen[chosen.length - 1];
  const complete = leaf !== undefined && chosen.length === selected.length && cascadeIsLeaf(leaf);

  // 指している道筋。開いている間に選択肢が変わって、たどれなくなったら、たどれる所まで（無ければ、開いたときの所）に戻す
  const reachable = cascadeTrail(options, wanted);
  const active = reachable.length > 0 ? reachable.map((option) => option.value) : cascadeStart(options, selected);
  const trail = cascadeTrail(options, active);
  const columns = cascadeColumns(options, active);
  const depth = active.length - 1;
  const column = columns[depth] ?? [];
  const index = column.findIndex((option) => option.value === active[depth]);
  const current = column[index];
  if (open) for (const siblings of columns) warnDuplicateKeys('Cascader', 'options の同じ階層の value', siblings.map((option) => option.value));

  // 指している選択肢と、その下の階層の列を、見える所へ送る（列が多いと、一覧は横に送れる）
  const activeKey = active.join('\u0000');
  useEffect(() => {
    if (!open) return;
    treeRef.current?.lastElementChild?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    treeRef.current?.querySelector('[data-active]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [open, activeKey]);

  const show = (): void => {
    setActive(cascadeStart(options, selected));
    // 木の名前は、ボタンに結ばれた label（Field のラベル）から取る。ボタンそのものを名前にすると、
    // コンボボックスは「いまの値」を名前として返すので、木が「家電 / 炊飯器」のように読まれてしまう
    setLabelId(triggerRef.current?.labels?.[0]?.id || undefined);
    setOpen(true);
  };
  const pick = (path: readonly string[]): void => {
    if (path.length !== selected.length || path.some((step, at) => step !== selected[at])) setSelected(path);
    setOpen(false);
  };
  /** 下の階層へ入る。使える選択肢が無ければ、入らない。 */
  const enter = (): void => {
    const below = current && !current.disabled ? (current.children ?? []) : [];
    const first = below[firstEnabled(below)];
    if (first && !first.disabled) setActive([...active, first.value]);
  };
  /** 末端なら決め、下の階層があれば入る。 */
  const commit = (): void => {
    if (!current || current.disabled) return;
    if (cascadeIsLeaf(current)) pick(active);
    else enter();
  };
  const press = (level: number, option: CascaderOption): void => {
    if (option.disabled) return;
    const path = [...active.slice(0, level), option.value];
    if (cascadeIsLeaf(option)) pick(path);
    else setActive(path);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    const { key } = event;
    if (!open) {
      if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) return;
      show();
      event.preventDefault();
      return;
    }
    if (key === 'Tab') {
      // 次の欄へ進む。末端を指していれば、それに決める（Select と同じ）。途中の階層なら、変えずに閉じる
      if (current && !current.disabled && cascadeIsLeaf(current)) pick(active);
      else setOpen(false);
      return;
    }
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const printable = key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (key === 'Escape') setOpen(false);
    else if (key === 'Enter' || (key === ' ' && !typeahead.typing())) {
      // 押しっぱなしでは進めない（開く → 下の階層へ → 末端に決まる、と一気に走ってしまう）
      if (!event.repeat) commit();
    } else if (event.altKey || event.ctrlKey || event.metaKey) return;
    else if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) enter();
    else if (key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (depth > 0) setActive(active.slice(0, depth));
    } else if (printable) {
      const found = typeahead.find(
        key,
        index,
        column.map((option) => option.label),
        (at) => Boolean(column[at]?.disabled),
      );
      const next = column[found];
      if (next) setActive([...active.slice(0, depth), next.value]);
    } else {
      const moved = navigate(key, column, index);
      if (moved === null) return;
      const next = column[moved];
      if (next) setActive([...active.slice(0, depth), next.value]);
    }
    event.preventDefault();
  };

  const itemId = (level: number, at: number): string => `${treeId}-${String(level)}-${String(at)}`;

  return (
    <div {...domPassthrough(rest, 'Cascader')} ref={anchorRef} className={className ? `g-select g-cascader ${className}` : 'g-select g-cascader'}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        className="g-select-trigger"
        role="combobox"
        aria-haspopup="tree"
        aria-expanded={open}
        aria-controls={open ? treeId : undefined}
        aria-activedescendant={open && index >= 0 ? itemId(depth, index) : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-required={ariaRequired}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={handleKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span className="g-select-value" data-placeholder={complete ? undefined : ''}>
          {complete ? chosen.map((option) => option.label).join(SEPARATOR) : (placeholder ?? labels.choose)}
        </span>
        <Icon name="chevronDown" className="g-select-icon" />
      </button>
      <Popup open={open} anchorRef={anchorRef} onDismiss={() => setOpen(false)} matchWidth={false} className="g-cascader-popup" onMouseDown={(event) => event.preventDefault()}>
        <div ref={treeRef} className="g-cascader-tree" role="tree" id={treeId} aria-labelledby={ariaLabelledBy ?? labelId ?? id} aria-label={ariaLabel}>
          {columns.map((siblings, level) => (
            <ul key={active.slice(0, level).join('\u0000')} className="g-listbox g-cascader-column" role="group" aria-label={level > 0 ? trail[level - 1]?.label : undefined}>
              {siblings.map((option, at) => {
                const onPath = active[level] === option.value;
                const end = cascadeIsLeaf(option);
                const picked = end && complete && level === selected.length - 1 && option.value === selected[level] && selected.slice(0, level).every((step, n) => step === active[n]);
                return (
                  <li
                    key={option.value}
                    id={itemId(level, at)}
                    className="g-option"
                    role="treeitem"
                    aria-level={level + 1}
                    aria-posinset={at + 1}
                    aria-setsize={siblings.length}
                    aria-expanded={end ? undefined : onPath}
                    aria-selected={end ? picked : undefined}
                    aria-disabled={option.disabled ? true : undefined}
                    data-active={onPath && level === depth ? '' : undefined}
                    onClick={() => {
                      press(level, option);
                      triggerRef.current?.focus();
                    }}
                  >
                    <Icon name="check" className="g-option-check" />
                    <span className="g-option-label">{phrase(option.label)}</span>
                    {end ? null : <Icon name="chevronRight" className="g-cascader-more" />}
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </Popup>
      {name ? selected.map((step, level) => <input key={`${String(level)}-${step}`} type="hidden" name={name} value={step} />) : null}
    </div>
  );
}
