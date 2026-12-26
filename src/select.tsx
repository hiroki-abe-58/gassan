import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';

import type { ControlAria } from './fields';
import { useChangeStatus } from './internal/change-status';
import { useControllable, useFormReset } from './internal/controllable';
import { focusInputOnFrame, isComposing, warnDuplicateKeys } from './internal/dom';
import { Icon } from './internal/icons';
import { labelIdOf } from './internal/label-of';
import { firstEnabled, navigate } from './internal/listbox';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { Popup } from './internal/popup';
import { useTypeahead } from './internal/typeahead';
import { toHiragana } from './japanese';
import { useLabels } from './labels';
import { usePhrase } from './phrase';

export interface SelectOption {
  value: string;
  /** 表示と文字送り・絞り込みに使う。文字列に限るのは、打った文字と突き合わせるため。 */
  label: string;
  /** 絞り込みで label のほかに当てる語（読みがな・略称・コード）。Combobox が使う。 */
  keywords?: readonly string[];
  disabled?: boolean;
}

/* -------------------------------------------------------------------------- */
/* 共通: 候補の一覧                                                            */
/* -------------------------------------------------------------------------- */

function useWarnDuplicates(component: string, options: readonly SelectOption[]): void {
  const values = options.map((option) => option.value).join('\u0000');
  useEffect(() => {
    warnDuplicateKeys(component, 'options[].value', values.split('\u0000'));
  }, [component, values]);
}

interface ListboxProps {
  open: boolean;
  id: string;
  labelledBy: string | undefined;
  /** 起点の aria-label。指せる要素（labelledBy）が無いときの、一覧の名前。 */
  label: string | undefined;
  options: readonly SelectOption[];
  active: number;
  /** その value を選んでいるか。 */
  isSelected: (value: string) => boolean;
  /** いくつも選べる一覧（aria-multiselectable）。 */
  multiple?: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onActive: (index: number) => void;
  onPick: (index: number) => void;
  onDismiss: () => void;
}

/**
 * 候補の一覧。I-02 / I-11 / I-12 / I-38。
 *
 * フォーカスは起点（ボタンや入力欄）に置いたまま、aria-activedescendant で
 * 「いまどれを指しているか」だけを伝える。押下で起点からフォーカスを奪わないよう、
 * mousedown の既定動作を止める。
 */
function Listbox({ open, id, labelledBy, label, options, active, isSelected, multiple, anchorRef, onActive, onPick, onDismiss }: ListboxProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listRef.current?.querySelector('[data-active]')?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);

  return (
    <Popup open={open} anchorRef={anchorRef} onDismiss={onDismiss} scrollbars onMouseDown={(event) => event.preventDefault()}>
      <ul ref={listRef} className="g-listbox" role="listbox" id={id} aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : label} aria-multiselectable={multiple ? true : undefined}>
        {options.map((option, index) => (
          <li
            key={option.value}
            id={`${id}-${String(index)}`}
            className="g-option"
            role="option"
            aria-selected={isSelected(option.value)}
            aria-disabled={option.disabled ? true : undefined}
            data-active={index === active ? '' : undefined}
            onPointerMove={() => {
              if (!option.disabled && index !== active) onActive(index);
            }}
            onClick={() => onPick(index)}
          >
            <Icon name="check" className="g-option-check" />
            <span className="g-option-label">{phrase(option.label)}</span>
          </li>
        ))}
      </ul>
      {options.length === 0 ? (
        <p className="g-listbox-empty" role="status">
          {phrase(labels.noResults)}
        </p>
      ) : null}
    </Popup>
  );
}

/* -------------------------------------------------------------------------- */
/* Select                                                                     */
/* -------------------------------------------------------------------------- */

export interface ModalSelectProps extends ControlAria, DataAttributes {
  options: readonly SelectOption[];
  /** 選んでいる value。null は未選択。渡すと制御になる。 */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** 未選択のときの表示。既定は labels.choose。 */
  placeholder?: string;
  disabled?: boolean;
  /** 渡すと hidden input を置き、ネイティブの form 送信に値を載せる。 */
  name?: string;
  className?: string;
}

/**
 * 一覧まで自前で描くセレクト。I-11。
 *
 * WAI-ARIA APG の select-only combobox。フォーカスはボタンに置いたまま、
 * ↑↓ Home End PageUp PageDown で動き、Enter / Space / Tab で決め、Esc で閉じる。
 * 文字を打つと、その文字で始まる選択肢へ飛ぶ（続けて打てば語で、同じ文字なら次へ）。
 *
 * ボタンにしているのは、<label for> がそのまま名前になるため（div では付かない）。
 */
export function ModalSelect({
  options,
  value,
  defaultValue = null,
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
}: ModalSelectProps): ReactNode {
  const labels = useLabels();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useControllable<string | null>(value, defaultValue, (next) => next !== null && onValueChange?.(next), anchorRef);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [labelId, setLabelId] = useState<string>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const typeahead = useTypeahead();
  const listId = `${useId()}-listbox`;
  useWarnDuplicates('Modal.Select', options);

  const selectedIndex = options.findIndex((option) => option.value === selected);
  const current = options[selectedIndex];
  const start = selectedIndex >= 0 ? selectedIndex : firstEnabled(options);

  const show = (index: number): void => {
    setActive(index);
    // 一覧の名前は、ボタンに結ばれた label（Field のラベル）から取る（ボタンを指すと、いまの値が名前になる）
    setLabelId(labelIdOf(triggerRef.current));
    setOpen(true);
  };
  const pick = (index: number): void => {
    const option = options[index];
    if (!option || option.disabled) return;
    if (option.value !== selected) setSelected(option.value);
    setOpen(false);
  };

  /** 打った文字で始まる選択肢を探す。同じ文字の連打は「次の候補」。 */
  const findTyped = (key: string, from: number): number =>
    typeahead.find(
      key,
      from,
      options.map((option) => option.label),
      (index) => Boolean(options[index]?.disabled),
    );

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    const { key } = event;
    const printable = key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
    const typing = typeahead.typing();
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) show(start);
      else if (key === 'Home' || key === 'End') show(firstEnabled(options, key === 'End'));
      else if (printable) {
        const found = findTyped(key, selectedIndex);
        show(found >= 0 ? found : start);
      } else return;
      event.preventDefault();
      return;
    }
    if (key === 'Tab') {
      pick(active);
      return;
    }
    if (key === 'Escape') setOpen(false);
    else if (key === 'Enter' || (key === ' ' && !typing) || (key === 'ArrowUp' && event.altKey)) pick(active);
    else if (printable) {
      const found = findTyped(key, active);
      if (found >= 0) setActive(found);
    } else {
      const moved = navigate(key, options, active);
      if (moved === null) return;
      setActive(moved);
    }
    event.preventDefault();
  };

  return (
    <div
      {...domPassthrough(rest, 'Modal.Select')}
      ref={anchorRef}
      className={className ? `g-select ${className}` : 'g-select'}
    >
      <button
        ref={triggerRef}
        type="button"
        id={id}
        className="g-select-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && options[active] ? `${listId}-${String(active)}` : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-required={ariaRequired}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show(start))}
        onKeyDown={handleKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span className="g-select-value" data-placeholder={current ? undefined : ''}>
          {current ? current.label : (placeholder ?? labels.choose)}
        </span>
        <Icon name="chevronDown" className="g-select-icon" />
      </button>
      <Listbox
        open={open}
        id={listId}
        labelledBy={ariaLabelledBy ?? labelId ?? id}
        label={ariaLabel}
        options={options}
        active={active}
        isSelected={(candidate) => candidate === selected}
        anchorRef={anchorRef}
        onActive={setActive}
        onPick={(index) => {
          pick(index);
          triggerRef.current?.focus();
        }}
        onDismiss={() => setOpen(false)}
      />
      {name ? <input type="hidden" name={name} value={selected ?? ''} /> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Combobox                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * 絞り込みの比較用に正規化する。全角・半角（NFKC）、大文字・小文字、
 * カタカナ・ひらがなの違いを無視する（「とうきょう」で「トウキョウ」に当たる）。
 */
export function normalizeForMatch(text: string): string {
  return toHiragana(text.normalize('NFKC').toLocaleLowerCase());
}

/** 打った文字列を label か keywords のどれかに含む候補。空なら全部。 */
function filterOptions(options: readonly SelectOption[], text: string): readonly SelectOption[] {
  const needle = normalizeForMatch(text.trim());
  if (!needle) return options;
  return options.filter((option) => [option.label, ...(option.keywords ?? [])].some((word) => normalizeForMatch(word).includes(needle)));
}

export interface ModalComboboxProps extends ControlAria, DataAttributes {
  options: readonly SelectOption[];
  /** 選んでいる value。null は未選択。渡すと制御になる。 */
  value?: string | null;
  defaultValue?: string | null;
  /** 入力を空にして離れると null で呼ばれる（選択の解除）。 */
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  name?: string;
  className?: string;
}

/**
 * 打ちながら候補を絞るセレクト。I-12。
 *
 * WAI-ARIA APG の combobox（list autocomplete）。打つと最初の候補を指し、Enter で決まる。
 * 一覧にない文字列は値にしない。離れたとき、ちょうど一致する候補があればそれを選び、
 * 無ければ選んでいた候補の名前に戻す（打ちかけの文字列を値と取り違えさせない）。
 * IME の変換中の Enter は確定に使わせる（候補を決めない）。
 */
export function ModalCombobox({
  options,
  value,
  defaultValue = null,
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
}: ModalComboboxProps): ReactNode {
  const anchorRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useControllable<string | null>(value, defaultValue, onValueChange, anchorRef);
  /** 打ちかけの文字列。null なら「選んでいる候補の名前」を出している。 */
  const [query, setQuery] = useState<string | null>(null);
  // form の reset では、打ちかけの文字も捨てる（欄は、戻った値の名前を出す）
  useFormReset(anchorRef, () => setQuery(null));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = `${useId()}-listbox`;
  useWarnDuplicates('Modal.Combobox', options);

  const current = options.find((option) => option.value === selected);
  const shown = filterOptions(options, query ?? '');

  const choose = (option: SelectOption | undefined): void => {
    if (option && !option.disabled && option.value !== selected) setSelected(option.value);
    setQuery(null);
    setOpen(false);
  };

  const commit = (): void => {
    setOpen(false);
    if (query === null) return;
    if (query.trim() === '') {
      if (selected !== null) setSelected(null);
      setQuery(null);
      return;
    }
    const needle = normalizeForMatch(query.trim());
    choose(shown.find((option) => normalizeForMatch(option.label) === needle));
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (isComposing(event)) return;
    const { key } = event;
    if (!open) {
      // 閉じたまま Enter で送るときは、打ちかけを先に確定する（見えている名前と違う値を送らない）。送信は止めない
      if (key === 'Enter') commit();
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
      const index = shown.findIndex((option) => option.value === selected);
      setActive(event.altKey ? -1 : index >= 0 ? index : firstEnabled(shown, key === 'ArrowUp'));
      setOpen(true);
    } else if (key === 'Escape') setOpen(false);
    else if (key === 'Enter') {
      if (active < 0) return;
      choose(shown[active]);
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      setActive(navigate(key, shown, active) ?? active);
    } else return;
    event.preventDefault();
  };

  return (
    <div
      {...domPassthrough(rest, 'Modal.Combobox')}
      ref={anchorRef}
      className={className ? `g-input g-combobox ${className}` : 'g-input g-combobox'}
      data-disabled={disabled ? '' : undefined}
    >
      <input
        ref={inputRef}
        type="text"
        id={id}
        className="g-bare"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && shown[active] ? `${listId}-${String(active)}` : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-required={ariaRequired}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        disabled={disabled}
        value={query ?? current?.label ?? ''}
        onChange={(event) => {
          const text = event.target.value;
          setQuery(text);
          setActive(firstEnabled(filterOptions(options, text)));
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        onBlur={commit}
      />
      <button
        type="button"
        className="g-input-action"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          inputRef.current?.focus();
          if (open) {
            setOpen(false);
            return;
          }
          setActive(shown.findIndex((option) => option.value === selected));
          setOpen(true);
        }}
      >
        <Icon name="chevronDown" />
      </button>
      <Listbox
        open={open}
        id={listId}
        labelledBy={ariaLabelledBy ?? id}
        label={ariaLabel}
        options={shown}
        active={active}
        isSelected={(candidate) => candidate === selected}
        anchorRef={anchorRef}
        onActive={setActive}
        onPick={(index) => choose(shown[index])}
        onDismiss={() => setOpen(false)}
      />
      {name ? <input type="hidden" name={name} value={selected ?? ''} /> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MultiSelect                                                                */
/* -------------------------------------------------------------------------- */

export interface ModalMultiSelectProps extends ControlAria, DataAttributes {
  options: readonly SelectOption[];
  /** 選んでいる value（選んだ順）。渡すと制御になる。 */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** 何も選んでいないときの表示。 */
  placeholder?: string;
  disabled?: boolean;
  /** 渡すと、選んだ value ごとに hidden input を置き、ネイティブの form 送信に値を載せる。 */
  name?: string;
  className?: string;
}

const NO_VALUES: readonly string[] = [];

/**
 * いくつも選べるセレクト。I-38。
 *
 * 選んだものを入力欄の中にタグで並べ、打って候補を絞る（WAI-ARIA APG の combobox と、いくつも選べる listbox）。
 * 欄を押すか ↑↓ で候補を開く。候補を決めても一覧は開いたままで、続けて選べる。もう一度決めると外れる。フォーカスは入力欄に置いたまま、
 * ↑↓ で指し、Enter で決め、Esc で閉じる。何も打っていないときの Backspace は、最後に選んだものを外す。
 * タグの × は名前に選択肢の名前を持ち、選んだ・外したは role="status" で伝える。
 * 一覧にない文字列は値にしない（打ちかけの文字は、離れたときに消す）。IME の変換中の Enter は確定に使わせる。
 */
export function ModalMultiSelect({
  options,
  value,
  defaultValue = NO_VALUES,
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
}: ModalMultiSelectProps): ReactNode {
  const labels = useLabels();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useControllable<readonly string[]>(
    value,
    defaultValue,
    onValueChange ? (next) => onValueChange([...next]) : undefined,
    anchorRef,
  );
  const [query, setQuery] = useState('');
  useFormReset(anchorRef, () => setQuery(''));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = `${useId()}-listbox`;
  useWarnDuplicates('Modal.MultiSelect', options);

  const shown = filterOptions(options, query);
  const labelOf = (candidate: string): string => options.find((option) => option.value === candidate)?.label ?? candidate;
  // 読み上げは、値が実際に変わったときに（利用側が受け取らなければ読まない）
  const [status, changing] = useChangeStatus(
    selected,
    (item) => labels.tagAdded(labelOf(item)),
    (item) => labels.tagRemoved(labelOf(item)),
  );

  const remove = (candidate: string): void => {
    setSelected(selected.filter((item) => item !== candidate));
    changing();
  };

  /** 候補を決める。選んでいれば外し、選んでいなければ足す。一覧は開いたままにする。 */
  const toggle = (option: SelectOption | undefined): void => {
    if (!option || option.disabled) return;
    if (selected.includes(option.value)) remove(option.value);
    else {
      setSelected([...selected, option.value]);
      changing();
    }
    // 打って絞っていたら、次を探せるように欄を空に戻す。指す位置は、同じ候補に合わせ直す
    if (query !== '') {
      setQuery('');
      setActive(options.indexOf(option));
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (isComposing(event)) return;
    const { key } = event;
    if (key === 'Backspace') {
      const last = selected[selected.length - 1];
      // 押しっぱなし（打った文字を消し終えた後の繰り返し）では外さない
      if (query === '' && last !== undefined && !event.repeat) {
        event.preventDefault();
        remove(last);
      }
      return;
    }
    if (!open) {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
      setActive(event.altKey ? -1 : firstEnabled(shown, key === 'ArrowUp'));
      setOpen(true);
    } else if (key === 'Escape') setOpen(false);
    else if (key === 'Enter') {
      if (active < 0) return;
      toggle(shown[active]);
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      setActive(navigate(key, shown, active) ?? active);
    } else return;
    event.preventDefault();
  };

  return (
    <div
      {...domPassthrough(rest, 'Modal.MultiSelect')}
      ref={anchorRef}
      className={className ? `g-input g-tags g-multi ${className}` : 'g-input g-tags g-multi'}
      data-disabled={disabled ? '' : undefined}
      onMouseDown={focusInputOnFrame}
      onClick={(event) => {
        // 欄のどこを押しても候補を開く（選んだものしか見えない欄なので、押して何も起きないと選び方が分からない）。
        // タグの × と、開閉の印は自分で動く
        if (disabled || open || (event.target as Element).closest('button')) return;
        setActive(-1);
        setOpen(true);
      }}
    >
      {selected.length > 0 ? (
        <ul className="g-tags-list">
          {selected.map((item) => (
            <li key={item} className="g-tag">
              <span className="g-tag-label">{labelOf(item)}</span>
              <button
                type="button"
                className="g-tag-remove"
                aria-label={labels.removeTag(labelOf(item))}
                disabled={disabled}
                onClick={() => {
                  remove(item);
                  inputRef.current?.focus();
                }}
              >
                <Icon name="close" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        ref={inputRef}
        type="text"
        id={id}
        className="g-bare g-tags-input"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && shown[active] ? `${listId}-${String(active)}` : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-required={ariaRequired}
        autoComplete="off"
        spellCheck={false}
        placeholder={selected.length === 0 ? placeholder : undefined}
        disabled={disabled}
        value={query}
        onChange={(event) => {
          const text = event.target.value;
          setQuery(text);
          setActive(firstEnabled(filterOptions(options, text)));
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setOpen(false);
          setQuery('');
        }}
      />
      <button
        type="button"
        className="g-input-action"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          inputRef.current?.focus();
          if (open) {
            setOpen(false);
            return;
          }
          setActive(-1);
          setOpen(true);
        }}
      >
        <Icon name="chevronDown" />
      </button>
      <Listbox
        open={open}
        id={listId}
        labelledBy={ariaLabelledBy ?? id}
        label={ariaLabel}
        options={shown}
        active={active}
        isSelected={(candidate) => selected.includes(candidate)}
        multiple
        anchorRef={anchorRef}
        onActive={setActive}
        onPick={(index) => toggle(shown[index])}
        onDismiss={() => setOpen(false)}
      />
      {name ? selected.map((item) => <input key={item} type="hidden" name={name} value={item} />) : null}
      {status}
    </div>
  );
}
