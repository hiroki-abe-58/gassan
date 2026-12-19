import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { IconButton } from './button';
import { ModalInput, ModalTextarea } from './inputs';
import { useControllable } from './internal/controllable';
import { isComposing } from './internal/dom';
import { Icon, PathIcon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { usePhrase } from './phrase';
import { runAction, type SubmitResult } from './templates/form';

/** 編集の印（鉛筆）。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const EDIT_ICON = 'M4 16l.9-3.7 8.4-8.4a1.5 1.5 0 0 1 2.1 0l.7.7a1.5 1.5 0 0 1 0 2.1L7.7 15.1 4 16ZM11.9 5.3l2.8 2.8';

export interface InlineEditProps extends DataAttributes {
  /** 何の値か（「タイトル」）。表示のボタンと、編集の欄の名前になる。 */
  label: string;
  /** いまの値。渡すと制御になる（保存できたら、利用側が onSave の中で変える）。 */
  value?: string;
  defaultValue?: string;
  /**
   * 保存する（「保存」のボタン・Enter）。失敗の文（{ error }）を返すと、欄の下に出して編集を続ける。
   * 値が変わっていなければ呼ばない。
   */
  onSave?: (value: string) => SubmitResult | Promise<SubmitResult>;
  /** 値が空のときに、表示に出す文。既定 labels.notSet（「未設定」）。 */
  placeholder?: string;
  /** 何行も書ける欄にする。Enter は改行で、保存は Ctrl / ⌘ + Enter。 */
  multiline?: boolean;
  /** 編集させず、値だけを見せる。 */
  readOnly?: boolean;
  className?: string;
}

/**
 * その場で書き換える値（題・名前・説明）。I-40。
 *
 * ふだんは文として見せ、押すと同じ場所が入力欄に変わる。表示は「〜 を編集」という名前のボタンで、Tab で止まり、
 * Enter / Space でも入れる。欄では Enter で保存し（何行もの欄は Ctrl / ⌘ + Enter）、Esc でやめる。同じことを
 * 「保存」と「キャンセル」のボタンでもできる（キーに頼らせない）。欄を離れただけでは、保存もやめもしない。
 * 編集に入ったら欄へ（中身を全部選ぶ）、出たら表示のボタンへフォーカスを移す。保存に失敗したら、文を欄の説明と
 * role="alert" で伝え、打った文字は残す。IME の変換中の Enter と Esc は、変換に使わせる。
 */
export function InlineEdit({ label, value, defaultValue = '', onSave, placeholder, multiline = false, readOnly = false, className, ...rest }: InlineEditProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const [current, setCurrent] = useControllable<string>(value, defaultValue, undefined);
  /** 編集している間の文字。null は表示。 */
  const [draft, setDraft] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ReactNode>(null);
  const viewRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const errorId = `${useId()}-error`;
  const editing = draft !== null;

  // 編集に入ったら欄へ（中身を全部選ぶ）、出たら表示のボタンへ。最初の描画では何もしない
  const wasEditing = useRef(false);
  useEffect(() => {
    if (wasEditing.current === editing) return;
    wasEditing.current = editing;
    if (!editing) {
      viewRef.current?.focus();
      return;
    }
    const field = multiline ? areaRef.current : inputRef.current;
    field?.focus();
    field?.select();
  }, [editing, multiline]);

  const save = async (): Promise<void> => {
    if (draft === null || pending) return;
    if (draft === current) {
      setDraft(null);
      return;
    }
    setError(null);
    setPending(true);
    const failure = onSave ? await runAction(() => onSave(draft), labels.saveFailed) : null;
    setPending(false);
    if (failure) {
      setError(failure);
      (multiline ? areaRef.current : inputRef.current)?.focus();
      return;
    }
    setCurrent(draft);
    setDraft(null);
  };

  const cancel = (): void => {
    if (pending) return;
    setError(null);
    setDraft(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    if (isComposing(event)) return;
    if (event.key === 'Escape') {
      // 外のモーダルを閉じさせない（やめるのは、この編集だけ）
      event.preventDefault();
      cancel();
    } else if (event.key === 'Enter' && (!multiline || event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void save();
    }
  };

  const field = {
    'aria-label': label,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
    'aria-busy': pending ? true : undefined,
    readOnly: pending,
    value: draft ?? '',
    onKeyDown: handleKeyDown,
  } as const;

  const shown = current === '' ? (placeholder ?? labels.notSet) : current;
  // 値も文節で折る（改行は CSS の pre-wrap がそのまま見せる）
  const text = (
    <span className="g-inline-edit-text" data-placeholder={current === '' ? '' : undefined}>
      {phrase(shown)}
    </span>
  );

  return (
    <div {...domPassthrough(rest, 'InlineEdit')} className={className ? `g-inline-edit ${className}` : 'g-inline-edit'}>
      {editing ? (
        <>
          <div className="g-inline-edit-row">
            {multiline ? (
              <ModalTextarea {...field} ref={areaRef} rows={3} onChange={(event) => setDraft(event.target.value)} />
            ) : (
              <ModalInput {...field} ref={inputRef} onChange={(event) => setDraft(event.target.value)} />
            )}
            <div className="g-inline-edit-actions">
              <IconButton label={labels.save} variant="tonal" size="sm" aria-disabled={pending ? true : undefined} onClick={() => void save()}>
                <Icon name="check" />
              </IconButton>
              <IconButton label={labels.cancel} size="sm" aria-disabled={pending ? true : undefined} onClick={cancel}>
                <Icon name="close" />
              </IconButton>
            </div>
          </div>
          {error ? (
            <p className="g-error" id={errorId} role="alert">
              {phrase(error)}
            </p>
          ) : null}
        </>
      ) : readOnly ? (
        // 読むだけの値も、表示のボタンと同じ箱に入れる（編集できる値と並べたとき、左がそろう）
        <span className="g-inline-edit-static">{text}</span>
      ) : (
        <button
          ref={viewRef}
          type="button"
          className="g-inline-edit-view"
          aria-label={labels.editValue(label, shown)}
          onClick={() => {
            setError(null);
            setDraft(current);
          }}
        >
          {text}
          <PathIcon d={EDIT_ICON} />
        </button>
      )}
    </div>
  );
}
