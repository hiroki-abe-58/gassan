import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';

import { Button, IconButton } from './button';
import { ModalField, type ControlAria } from './fields';
import { ModalInput } from './inputs';
import { isComposing } from './internal/dom';
import { PathIcon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { Popup } from './internal/popup';
import { isCanonical, kindAt, leavesOnBackspace, leavesOnEnter, linkAt, readSelection, setBlock, unwrap, writeSelection, type Span } from './internal/rich-dom';
import { useEvent } from './internal/use-event';
import { useLabels } from './labels';
import { Tooltip } from './overlay';
import { linkHref, sanitizeRichText, type RichTextTool } from './rich-text';
import { Toolbar, ToolbarGroup } from './toolbar';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface RichTextEditorProps extends ControlAria, DataAttributes {
  /** いまの内容（HTML）。渡すと制御になる。決まった要素だけに整えてから欄に入れる。 */
  value?: string;
  defaultValue?: string;
  /** 内容が変わったとき。決まった要素だけに整えた HTML を渡す（sanitizeRichText と同じ形）。文字が無ければ空の文字列。 */
  onValueChange?: (html: string) => void;
  /** 出す道具。省くと全部。ここに無い書式は、貼り付けても、value で渡しても残らない。 */
  tools?: readonly RichTextTool[];
  /** 空のときに出す文。 */
  placeholder?: string;
  disabled?: boolean;
  /** フォームで送るときの名前。値は HTML。 */
  name?: string;
  /** 欄の高さの下限（行数）。既定 5。 */
  rows?: number;
  className?: string;
}

/** 道具の印。20×20 の線画。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const TOOL_ICONS: Record<RichTextTool, string> = {
  bold: 'M6.5 4.5h4a2.75 2.75 0 0 1 0 5.5h-4zM6.5 10h4.75a2.75 2.75 0 0 1 0 5.5H6.5z',
  italic: 'M9 4.5h5M6 15.5h5M11.75 4.5l-3.5 11',
  underline: 'M6.5 4.5v5a3.5 3.5 0 0 0 7 0v-5M5.5 16.5h9',
  strike: 'M4 10h12M13.25 7A2.6 2.6 0 0 0 10.6 4.5H9.5A2.5 2.5 0 0 0 7 7c0 .9.4 1.6 1 2.1M6.75 13a2.6 2.6 0 0 0 2.65 2.5h1.1A2.5 2.5 0 0 0 13 13c0-.4-.1-.8-.3-1.1',
  heading: 'M3.5 5.5v9M9 5.5v9M3.5 10H9M13 8l2-1.5v8',
  subheading: 'M3.5 5.5v9M9 5.5v9M3.5 10H9M12.5 8.25a1.9 1.9 0 0 1 3.75.4c0 2-3.75 3.1-3.75 5.85h3.75',
  bulletList: 'M8 5.5h8.5M8 10h8.5M8 14.5h8.5M4 5.5h.01M4 10h.01M4 14.5h.01',
  numberList: 'M8.5 5.5h8M8.5 10h8M8.5 14.5h8M3.5 4.75l1-.75v3.5M3.25 12h2l-2 2.75h2',
  quote: 'M4.5 14.5v-3.75c0-2.5 1.1-4.4 3.25-5.25M4.5 10.75h3.25v3.75H4.5zM11.5 14.5v-3.75c0-2.5 1.1-4.4 3.25-5.25M11.5 10.75h3.25v3.75H11.5z',
  codeBlock: 'M7 6 3 10l4 4M13 6l4 4-4 4M11.25 4.5l-2.5 11',
  link: 'M8.6 11.4a3 3 0 0 0 4.25 0l2.4-2.4A3 3 0 0 0 11 4.75l-.9.9M11.4 8.6a3 3 0 0 0-4.25 0l-2.4 2.4A3 3 0 0 0 9 15.25l.9-.9',
  undo: 'M7 4.5 3.5 8 7 11.5M3.5 8h8a4 4 0 0 1 0 8H9',
  redo: 'M13 4.5 16.5 8 13 11.5M16.5 8h-8a4 4 0 0 0 0 8H11',
};

/** ツールバーのまとまり。道具はこの順に並ぶ（tools の順には依らない）。 */
const GROUPS = [
  ['richTextGroupText', ['bold', 'italic', 'underline', 'strike', 'link']],
  ['richTextGroupBlock', ['heading', 'subheading', 'bulletList', 'numberList', 'quote', 'codeBlock']],
  ['richTextGroupHistory', ['undo', 'redo']],
] as const;

/** 文字の飾りの道具と、execCommand の名前。 */
const INLINE_COMMANDS = [
  ['bold', 'bold'],
  ['italic', 'italic'],
  ['underline', 'underline'],
  ['strike', 'strikeThrough'],
] as const;

/** 段の種類の道具と、行の種類。 */
const BLOCK_KINDS = [
  ['heading', 'h2'],
  ['subheading', 'h3'],
  ['bulletList', 'ul'],
  ['numberList', 'ol'],
  ['quote', 'blockquote'],
  ['codeBlock', 'pre'],
] as const;

/** ブラウザ自身の書式の操作（⌘B やメニュー）と、それを許す道具。ここに無い format… は通さない。 */
const FORMAT_INPUTS = [
  ['formatBold', 'bold'],
  ['formatItalic', 'italic'],
  ['formatUnderline', 'underline'],
  ['formatStrikeThrough', 'strike'],
] as const;

/** 通さない操作。掴んで動かす（外から HTML が入る）と、ブラウザ自身の箇条書き・罫線・リンク（形が崩れる）。 */
const BLOCKED_INPUTS = /^(?:insertFromDrop|deleteByDrag|insertOrderedList|insertUnorderedList|insertHorizontalRule|insertLink)$/;
/** 続けて打ったら、1 回の「元に戻す」にまとめる操作。 */
const TYPING_INPUTS = /^(?:insertText|insertCompositionText|deleteContentBackward|deleteContentForward)$/;
/** まとめる間隔（ms）。これより空けて打つと、別の 1 回になる。 */
const TYPING_GAP = 1000;
const HISTORY_LIMIT = 100;
/** 空の欄の中身。空の段落を 1 つ持つ（打った文字が段落に入るように）。 */
const EMPTY = '<p><br></p>';
/** HTML が空白として読む文字。 */
const HTML_SPACES = ' \t\n\f\r';

/**
 * 貼り付ける HTML の、最初の段落の頭と最後の段落の末尾の空白を &nbsp; にする。
 * 段の端の空白はブラウザが読み捨てるので、文の途中から写した「 語」を貼ると、前の語とくっつく（実測）。
 * Chrome が自分で写すときも、端の空白はこう書く。
 */
function keepEdgeSpaces(html: string): string {
  if (!html.startsWith('<p>') || !html.endsWith('</p>')) return html;
  const last = html.length - 4;
  let start = 3;
  let end = last;
  while (start < last && HTML_SPACES.includes(html.charAt(start))) start += 1;
  while (end > start && HTML_SPACES.includes(html.charAt(end - 1))) end -= 1;
  return `<p>${start > 3 ? '&nbsp;' : ''}${html.slice(start, end)}${end < last ? '&nbsp;' : ''}</p>`;
}

interface Snapshot {
  html: string;
  span: Span | null;
}

interface History {
  entries: Snapshot[];
  index: number;
  /** 最後に覚えた操作の種類（続けて打った文字をまとめるため）。 */
  kind: string | null;
  at: number;
}

interface ToolState {
  /** 押された状態の道具（空白区切り）。 */
  pressed: string;
  /** キャレットがコードの中にあるか（文字の飾りとリンクは使えない）。 */
  code: boolean;
  undo: boolean;
  redo: boolean;
}

/**
 * リッチテキストの欄。I-42。
 *
 * 太字・斜体・下線・取り消し線、見出し（h2・h3）、箇条書き、引用、コード、リンクを、ツールバーとキーで付ける。
 * 値は HTML で、決まった要素（p・h2・h3・ul・ol・li・blockquote・pre・strong・em・u・s・code・a・br）だけに整えて渡す。
 * 貼り付けた HTML も同じ関数（sanitizeRichText）を通すので、script や style、イベントの属性は欄に入らない。
 *
 * 欄は contenteditable の要素で、名前は aria-label か aria-labelledby で付ける（Modal.Field の中では、Field のラベルが名前になる）。
 * 段の種類は自前で組み直し、文字の飾りとリンクは document.execCommand に任せる（置き換わる標準の API は無い）。
 * 「元に戻す」は自前で覚える（⌘Z / Ctrl+Z、⌘⇧Z / Ctrl+Y）。Tab はフォーカスを次へ送る（欄に閉じ込めない）。
 * 空の項目・引用の中の空の段落・コードの末尾の空の行で Enter を押すと段落に戻り、段落のほかの行の頭で Backspace を押しても戻る。
 */
export function RichTextEditor({
  value,
  defaultValue = '',
  onValueChange,
  tools,
  placeholder,
  disabled = false,
  name,
  rows = 5,
  className,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-required': required,
  ...rest
}: RichTextEditorProps): ReactNode {
  const labels = useLabels();
  const bodyRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLButtonElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const allowed = (tool: RichTextTool): boolean => tools === undefined || tools.includes(tool);
  const clean = (html: string): string => sanitizeRichText(html, { tools });

  // 欄の中身は React に描かせない（描き直すとキャレットが飛ぶ）。最初の HTML だけを渡し、後は自分で書く
  const [initial] = useState(() => clean(value ?? defaultValue));
  const [html, setHtml] = useState(initial);
  const [toolState, setToolState] = useState<ToolState>({ pressed: '', code: false, undo: false, redo: false });
  const [link, setLink] = useState<{ url: string; editing: boolean; error: boolean } | null>(null);
  const [history] = useState<History>(() => ({ entries: [{ html: initial || EMPTY, span: null }], index: 0, kind: null, at: 0 }));
  /** 最後に知らせた HTML。 */
  const emitted = useRef(initial);
  /** 最後に読み込んだ value。 */
  const loaded = useRef(value);
  /** 欄の中にあった最後の選択。ツールバーやリンクの窓から戻るときに使う。 */
  const saved = useRef<Span | null>(null);
  const composing = useRef(false);

  /** 道具の押された状態を、いまの選択から読む。 */
  const sync = useEvent((): void => {
    const root = bodyRef.current;
    if (!root) return;
    const kind = kindAt(root);
    const pressed: RichTextTool[] = [];
    if (kind !== null) {
      for (const [tool, block] of BLOCK_KINDS) if (block === kind) pressed.push(tool);
      if (kind !== 'pre') for (const [tool, command] of INLINE_COMMANDS) if (document.queryCommandState(command)) pressed.push(tool);
    }
    const next: ToolState = { pressed: pressed.join(' '), code: kind === 'pre', undo: history.index > 0, redo: history.index < history.entries.length - 1 };
    setToolState((previous) =>
      previous.pressed === next.pressed && previous.code === next.code && previous.undo === next.undo && previous.redo === next.redo ? previous : next,
    );
  });

  /** 欄の HTML を知らせる。形が崩れていたら、先に書き直す（変換の途中は触らない）。 */
  const publish = (root: HTMLElement): void => {
    if (!composing.current && !isCanonical(root)) {
      const span = readSelection(root);
      root.innerHTML = clean(root.innerHTML) || EMPTY;
      if (span) writeSelection(root, span);
    }
    const next = clean(root.innerHTML);
    setHtml(next);
    if (next === emitted.current) return;
    emitted.current = next;
    onValueChange?.(next);
  };

  /** いまの形を「元に戻す」の先として覚える。typing は、続けて打った文字をまとめるための種類。 */
  const record = (root: HTMLElement, typing: string | null): void => {
    const snapshot: Snapshot = { html: root.innerHTML, span: readSelection(root) };
    const top = history.entries[history.index];
    const now = Date.now();
    if (top?.html === snapshot.html) top.span = snapshot.span;
    else if (typing !== null && typing === history.kind && now - history.at < TYPING_GAP && history.index > 0) history.entries[history.index] = snapshot;
    else {
      history.entries.splice(history.index + 1, history.entries.length, snapshot);
      if (history.entries.length > HISTORY_LIMIT) history.entries.shift();
      history.index = history.entries.length - 1;
    }
    history.kind = typing;
    history.at = now;
  };

  /** 変わった後の始末: 知らせる・覚える・道具の状態を読み直す。 */
  const commit = (typing: string | null = null): void => {
    const root = bodyRef.current;
    if (!root) return;
    publish(root);
    record(root, typing);
    sync();
  };

  /** 覚えてある形へ戻す（元に戻す・やり直す）。 */
  const restore = (index: number): void => {
    const root = bodyRef.current;
    const snapshot = history.entries[index];
    if (!root || !snapshot) return;
    history.index = index;
    history.kind = null;
    root.innerHTML = clean(snapshot.html) || EMPTY;
    root.focus({ preventScroll: true });
    if (snapshot.span) writeSelection(root, snapshot.span);
    publish(root);
    sync();
  };

  /** 欄へフォーカスを戻す。選択が欄の外へ出ていたら、最後の選択に戻す。 */
  const focusBody = (): HTMLElement | null => {
    const root = bodyRef.current;
    if (root && (document.activeElement !== root || !readSelection(root))) {
      root.focus({ preventScroll: true });
      if (saved.current) writeSelection(root, saved.current);
    }
    return root;
  };

  const run = (tool: RichTextTool): void => {
    // 変換の途中に DOM を組み直すと、IME が壊れる
    if (disabled || composing.current) return;
    if (tool === 'undo') restore(history.index - 1);
    else if (tool === 'redo') restore(history.index + 1);
    else if (tool === 'link') {
      const root = bodyRef.current;
      if (!root || kindAt(root) === 'pre') return;
      const anchor = linkAt(root);
      setLink({ url: anchor?.getAttribute('href') ?? '', editing: anchor !== null, error: false });
    } else {
      const root = focusBody();
      if (!root) return;
      const block = BLOCK_KINDS.find(([name]) => name === tool)?.[1];
      const command = INLINE_COMMANDS.find(([name]) => name === tool)?.[1];
      if (block) setBlock(root, block);
      else if (command && kindAt(root) !== 'pre') document.execCommand(command);
      commit();
    }
  };

  const applyLink = (): void => {
    if (!link) return;
    const href = linkHref(link.url);
    if (href === null) {
      setLink({ ...link, error: true });
      return;
    }
    setLink(null);
    const root = focusBody();
    if (!root) return;
    const anchor = linkAt(root);
    const collapsed = document.getSelection()?.isCollapsed ?? true;
    if (anchor && collapsed) anchor.setAttribute('href', href);
    else if (collapsed) {
      // 選んでいなければ、リンク先をそのまま文字にして入れる
      const fresh = document.createElement('a');
      fresh.setAttribute('href', href);
      fresh.textContent = href;
      document.execCommand('insertHTML', false, fresh.outerHTML);
    } else document.execCommand('createLink', false, href);
    commit();
  };

  const removeLink = (): void => {
    setLink(null);
    const root = focusBody();
    if (!root) return;
    const anchor = linkAt(root);
    if (anchor && (document.getSelection()?.isCollapsed ?? true)) {
      const span = readSelection(root);
      unwrap(anchor);
      root.normalize();
      if (span) writeSelection(root, span);
    } else document.execCommand('unlink');
    commit();
  };

  // 外から value が変わったら、欄を書き直す（自分が知らせた値が戻ってきただけなら、何もしない）
  useLayoutEffect(() => {
    const root = bodyRef.current;
    if (!root || value === undefined || value === loaded.current) return;
    loaded.current = value;
    const next = sanitizeRichText(value, { tools });
    if (next === emitted.current) return;
    root.innerHTML = next || EMPTY;
    emitted.current = next;
    setHtml(next);
    history.entries = [{ html: root.innerHTML, span: null }];
    history.index = 0;
    history.kind = null;
    saved.current = null;
    sync();
  }, [value, tools, history, sync]);

  useEffect(() => {
    const onSelection = (): void => {
      const root = bodyRef.current;
      const span = root && readSelection(root);
      if (!span) return;
      saved.current = span;
      // 「元に戻す」で戻ったとき、キャレットを最後にあった所へ置けるように、いまの形の選択を覚え直す
      const top = history.entries[history.index];
      if (top) top.span = span;
      sync();
    };
    document.addEventListener('selectionchange', onSelection);
    return () => document.removeEventListener('selectionchange', onSelection);
  }, [sync, history]);

  /** ブラウザ自身の操作のうち、形を崩すものを止め、「元に戻す」は自前のものに差し替える。 */
  const guard = useEvent((event: InputEvent): void => {
    const type = event.inputType;
    if (type === 'historyUndo' || type === 'historyRedo') {
      event.preventDefault();
      run(type === 'historyUndo' ? 'undo' : 'redo');
    } else if (BLOCKED_INPUTS.test(type)) event.preventDefault();
    else if (type.startsWith('format')) {
      const tool = FORMAT_INPUTS.find(([input]) => input === type)?.[1];
      const root = bodyRef.current;
      if (!tool || !allowed(tool) || (root && kindAt(root) === 'pre')) event.preventDefault();
    }
  });
  // React の onBeforeInput は、ブラウザの beforeinput（inputType を持つ）とは別物なので、自分で聞く
  useEffect(() => {
    const root = bodyRef.current;
    if (!root) return undefined;
    root.addEventListener('beforeinput', guard);
    return () => root.removeEventListener('beforeinput', guard);
  }, [guard]);

  // Field のラベルを押したら、欄へフォーカスを移す（label の for は、入力欄ではない要素には効かない）
  useEffect(() => {
    const label = id === undefined ? null : document.getElementById(`${id}-label`);
    if (!label) return undefined;
    const focus = (): void => bodyRef.current?.focus();
    label.addEventListener('click', focus);
    return () => label.removeEventListener('click', focus);
  }, [id]);

  const linkOpen = link !== null;
  useEffect(() => {
    if (linkOpen) urlRef.current?.focus();
  }, [linkOpen]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (isComposing(event)) return;
    const root = event.currentTarget;
    if ((event.metaKey || event.ctrlKey) && !event.altKey) {
      const key = event.key.toLowerCase();
      // ⌘Z / Ctrl+Z、⌘⇧Z / Ctrl+⇧Z / Ctrl+Y、⌘K / Ctrl+K
      const tool = key === 'z' ? (event.shiftKey ? 'redo' : 'undo') : key === 'y' && !event.metaKey ? 'redo' : key === 'k' && allowed('link') ? 'link' : null;
      if (tool === null) return;
      event.preventDefault();
      run(tool);
    } else if ((event.key === 'Enter' && !event.shiftKey && leavesOnEnter(root)) || (event.key === 'Backspace' && leavesOnBackspace(root))) {
      event.preventDefault();
      setBlock(root, 'p');
      commit();
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLDivElement>): void => {
    event.preventDefault();
    const pasted = kindAt(event.currentTarget) === 'pre' ? '' : clean(event.clipboardData.getData('text/html'));
    if (pasted === '') document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
    else document.execCommand('insertHTML', false, keepEdgeSpaces(pasted));
    commit();
  };

  const names: Record<RichTextTool, string> = {
    bold: labels.richTextBold,
    italic: labels.richTextItalic,
    underline: labels.richTextUnderline,
    strike: labels.richTextStrike,
    heading: labels.richTextHeading,
    subheading: labels.richTextSubheading,
    bulletList: labels.richTextBulletList,
    numberList: labels.richTextNumberList,
    quote: labels.richTextQuote,
    codeBlock: labels.richTextCodeBlock,
    link: labels.richTextLink,
    undo: labels.richTextUndo,
    redo: labels.richTextRedo,
  };
  const pressed = toolState.pressed.split(' ');

  const toolButton = (tool: RichTextTool, group: (typeof GROUPS)[number][0]): ReactNode => {
    const unavailable = tool === 'undo' ? !toolState.undo : tool === 'redo' ? !toolState.redo : toolState.code && group === 'richTextGroupText';
    return (
      <Tooltip key={tool} content={names[tool]}>
        <IconButton
          ref={tool === 'link' ? linkRef : undefined}
          label={names[tool]}
          size="sm"
          disabled={disabled}
          aria-pressed={group === 'richTextGroupHistory' || tool === 'link' ? undefined : pressed.includes(tool)}
          aria-disabled={unavailable || undefined}
          aria-haspopup={tool === 'link' ? 'dialog' : undefined}
          aria-expanded={tool === 'link' ? linkOpen : undefined}
          // 押してもフォーカスを欄から動かさない（選択を保つ）
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => run(tool)}
        >
          <PathIcon d={TOOL_ICONS[tool]} />
        </IconButton>
      </Tooltip>
    );
  };

  return (
    <div {...domPassthrough(rest, 'RichTextEditor')} className={cx('g-rich', className)} data-disabled={disabled ? '' : undefined} data-invalid={invalid ? '' : undefined}>
      <Toolbar label={labels.richTextToolbar} className="g-rich-tools">
        {GROUPS.map(([group, members]) => {
          const shown = members.filter(allowed);
          return shown.length === 0 ? null : (
            <ToolbarGroup key={group} label={labels[group]}>
              {shown.map((tool) => toolButton(tool, group))}
            </ToolbarGroup>
          );
        })}
      </Toolbar>
      <div
        ref={bodyRef}
        id={id}
        className="g-rich-body g-rich-text"
        style={{ '--g-rich-rows': rows } as CSSProperties}
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby ?? (ariaLabel === undefined && id !== undefined ? `${id}-label` : undefined)}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        aria-disabled={disabled || undefined}
        aria-placeholder={placeholder}
        data-empty={html === '' ? '' : undefined}
        contentEditable={!disabled}
        suppressContentEditableWarning
        dangerouslySetInnerHTML={{ __html: initial || EMPTY }}
        onInput={(event: FormEvent<HTMLDivElement>) => {
          const type = (event.nativeEvent as InputEvent).inputType;
          commit(TYPING_INPUTS.test(type) ? type : null);
        }}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        // Enter で新しい段を作るとき、div ではなく段落にする（Chrome の既定は div）
        onFocus={() => document.execCommand('defaultParagraphSeparator', false, 'p')}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
          commit();
        }}
      />
      {name === undefined ? null : <input type="hidden" name={name} value={html} disabled={disabled} />}
      <Popup
        open={linkOpen}
        anchorRef={linkRef}
        onDismiss={() => setLink(null)}
        className="g-rich-link"
        matchWidth={false}
        role="dialog"
        aria-label={labels.richTextLink}
        onKeyDown={(event) => {
          if (isComposing(event)) return;
          if (event.key === 'Escape') {
            // モーダルの cancel まで届かせない。閉じるのはこの窓だけ
            event.preventDefault();
            setLink(null);
            focusBody();
          } else if (event.key === 'Enter' && event.target === urlRef.current) {
            // 外側のフォームを送らない
            event.preventDefault();
            applyLink();
          }
        }}
      >
        <ModalField label={labels.richTextLinkUrl} required requiredBadge={false} error={link?.error ? labels.richTextLinkInvalid : undefined}>
          {(control) => (
            <ModalInput
              {...control}
              ref={urlRef}
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://"
              value={link?.url ?? ''}
              onChange={(event) => setLink({ url: event.target.value, editing: link?.editing ?? false, error: false })}
            />
          )}
        </ModalField>
        <div className="g-rich-link-actions">
          {link?.editing ? (
            <Button size="sm" variant="tertiary" onClick={removeLink}>
              {labels.richTextLinkRemove}
            </Button>
          ) : null}
          <Button size="sm" variant="primary" onClick={applyLink}>
            {labels.richTextLinkApply}
          </Button>
        </div>
      </Popup>
    </div>
  );
}
