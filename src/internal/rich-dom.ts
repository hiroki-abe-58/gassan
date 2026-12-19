/*
 * リッチテキストの編集の欄（I-42）の DOM の操作。React に依らない。
 *
 * 欄の中の DOM は、いつも決まった形にしておく:
 *   根 > p | h2 | h3 | ul | ol | blockquote | pre
 *   ul・ol > li、blockquote > 段、p・h2・h3・li > 文字と文字の飾り、pre > 文字と改行
 *
 * 段の種類（見出し・箇条書き・引用・コード）を変える操作は、ここで DOM を組み直す。ブラウザの execCommand
 * （formatBlock・insertUnorderedList・insertHTML）は使わない。箇条書きを段落や見出しの中に作り、引用を Enter のたびに
 * 別の引用にし、段をまるごと置き換えると隣の段の種類まで変えるため（Chrome で実測。2026-12）。
 * 文字の飾り（太字など）とリンクは、形が安定しているので execCommand に任せる。
 */

/** 行の種類。箇条書き・引用・コードは、続く同じ種類の行を 1 つの要素にまとめる。 */
export type BlockKind = 'p' | 'h2' | 'h3' | 'ul' | 'ol' | 'blockquote' | 'pre';

/** 選択の範囲。根の頭から数えた位置（文字は 1 つずつ、改行と段の始まりは 1 と数える）。DOM を組み直しても使える。 */
export interface Span {
  start: number;
  end: number;
}

/** 段になる要素。 */
const BLOCK = /^(?:P|H[23]|UL|OL|LI|BLOCKQUOTE|PRE)$/;
/** 根・引用・項目の直下に置ける段。 */
const TOP = /^(?:P|H[23]|UL|OL|BLOCKQUOTE|PRE)$/;
/** 欄の中にあってよい文字の飾り（ブラウザは太字を b、斜体を i、取り消し線を strike で書く）。 */
const INLINE = /^(?:B|STRONG|I|EM|U|S|STRIKE|CODE|A|BR)$/;
/** 文字を直に持つ段。 */
const LINE = /^(?:P|H[23]|LI|PRE)$/;
/** 中に行を並べる段。 */
const HOLDER = /^(?:UL|OL|BLOCKQUOTE)$/;

const isElement = (node: Node | null | undefined): node is HTMLElement => node?.nodeType === 1;
const isText = (node: Node | null | undefined): node is Text => node?.nodeType === 3;
/** 選択の端に置く印（コメント）。描画にも文字数にも影響しない。 */
const isMark = (node: Node | null | undefined): boolean => node?.nodeType === 8;
const isBreak = (node: Node | null | undefined): node is HTMLElement => isElement(node) && node.tagName === 'BR';

/* -------------------------------------------------------------------------- */
/* 形の確かめ                                                                 */
/* -------------------------------------------------------------------------- */

/** 直下が段だけか（文字や文字の飾りが直に無いか）。 */
function holdsOnlyBlocks(parent: Element, pattern: RegExp): boolean {
  for (let child = parent.firstChild; child; child = child.nextSibling) {
    if (!isElement(child) || !pattern.test(child.tagName)) return false;
  }
  return true;
}

/**
 * 欄の DOM が決まった形か。違えば、持ち主が無害化の関数を通して書き直す
 * （ブラウザが段をつなぐときに足す span や style、根に直に置かれた文字など）。
 */
export function isCanonical(root: HTMLElement): boolean {
  if (root.firstChild === null || !holdsOnlyBlocks(root, TOP)) return false;
  for (const element of root.querySelectorAll('*')) {
    const tag = element.tagName;
    const parent = element.parentElement;
    const parentTag = parent === null || parent === root ? '' : parent.tagName;
    if (tag === 'LI') {
      if (parentTag !== 'UL' && parentTag !== 'OL') return false;
    } else if (TOP.test(tag)) {
      if (parentTag !== '' && parentTag !== 'BLOCKQUOTE' && parentTag !== 'LI') return false;
      if (tag === 'BLOCKQUOTE' && !holdsOnlyBlocks(element, TOP)) return false;
      if ((tag === 'UL' || tag === 'OL') && !holdsOnlyBlocks(element, /^LI$/)) return false;
    } else if (!INLINE.test(tag)) return false;
    // コードの中は文字と改行だけ
    else if (tag !== 'BR' && element.closest('pre') !== null) return false;
    const expected = tag === 'A' ? 1 : 0;
    if (element.attributes.length !== expected || (expected === 1 && !element.hasAttribute('href'))) return false;
  }
  return true;
}

/* -------------------------------------------------------------------------- */
/* 選択                                                                       */
/* -------------------------------------------------------------------------- */

/** 根の頭から (target, targetOffset) までを数える。 */
function offsetOf(root: Node, target: Node, targetOffset: number): number {
  let units = 0;
  /** 着いたら true。 */
  const visit = (node: Node): boolean => {
    if (isText(node)) {
      if (node === target) {
        units += targetOffset;
        return true;
      }
      units += node.data.length;
      return false;
    }
    if (!isElement(node)) return false;
    if (node !== root) {
      if (node.tagName === 'BR') {
        if (node === target) return true;
        units += 1;
        return false;
      }
      if (BLOCK.test(node.tagName)) units += 1;
    }
    let index = 0;
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (node === target && index === targetOffset) return true;
      if (visit(child)) return true;
      index += 1;
    }
    return node === target;
  };
  visit(root);
  return units;
}

/** offsetOf の逆。数えた位置を、DOM の位置に戻す。 */
function pointAt(root: HTMLElement, units: number): [Node, number] {
  const state: { remaining: number; found: [Node, number] | null } = { remaining: units, found: null };
  const visit = (node: Node, parent: Node, index: number): void => {
    if (isText(node)) {
      if (state.remaining <= node.data.length) state.found = [node, state.remaining];
      else state.remaining -= node.data.length;
      return;
    }
    if (!isElement(node)) return;
    if (node.tagName === 'BR') {
      if (state.remaining === 0) state.found = [parent, index];
      else state.remaining -= 1;
      return;
    }
    const block = BLOCK.test(node.tagName);
    if (block) {
      if (state.remaining === 0) {
        state.found = [parent, index];
        return;
      }
      state.remaining -= 1;
    }
    let at = 0;
    for (let child = node.firstChild; child && state.found === null; child = child.nextSibling) {
      visit(child, node, at);
      at += 1;
    }
    // 中身の無い段の中
    if (block && state.found === null && state.remaining === 0) state.found = [node, node.childNodes.length];
  };
  let at = 0;
  for (let child = root.firstChild; child && state.found === null; child = child.nextSibling) {
    visit(child, root, at);
    at += 1;
  }
  return state.found ?? [root, root.childNodes.length];
}

/** 欄の中の選択の範囲（1 つ目）。選択が欄の外にあれば null。 */
function rangeIn(root: HTMLElement): Range | null {
  const selection = root.ownerDocument.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  return root.contains(range.startContainer) && root.contains(range.endContainer) ? range : null;
}

/** いまの選択を、数えた位置で読む。選択が欄の外にあれば null。 */
export function readSelection(root: HTMLElement): Span | null {
  const range = rangeIn(root);
  if (!range) return null;
  return { start: offsetOf(root, range.startContainer, range.startOffset), end: offsetOf(root, range.endContainer, range.endOffset) };
}

/** 数えた位置へ、選択を戻す。 */
export function writeSelection(root: HTMLElement, span: Span): void {
  const selection = root.ownerDocument.getSelection();
  if (!selection) return;
  const range = root.ownerDocument.createRange();
  range.setStart(...pointAt(root, span.start));
  range.setEnd(...pointAt(root, span.end));
  selection.removeAllRanges();
  selection.addRange(range);
}

/** 根・箇条書き・引用の直下の位置を、中の行の端へ寄せる（行の種類を読むため、印を行の中に置くため）。 */
function settle(root: HTMLElement, node: Node, offset: number): [Node, number] {
  let current = node;
  let at = offset;
  while (isElement(current) && (current === root || HOLDER.test(current.tagName)) && current.lastChild) {
    const child: ChildNode | undefined = current.childNodes[at];
    if (child) {
      current = child;
      at = 0;
    } else {
      current = current.lastChild;
      at = isText(current) ? current.data.length : current.childNodes.length;
    }
  }
  return [current, at];
}

/* -------------------------------------------------------------------------- */
/* 行                                                                         */
/* -------------------------------------------------------------------------- */

/** キャレットのある行（文字を直に持つ段）と、その種類。引用の中は何でも引用、項目の中は箇条書きとして読む。 */
function lineOf(root: HTMLElement, node: Node): { element: HTMLElement; kind: BlockKind } | null {
  let element: HTMLElement | null = null;
  let own: BlockKind = 'p';
  let list: BlockKind | null = null;
  let quoted = false;
  for (let current: Node | null = node; current && current !== root; current = current.parentNode) {
    if (!isElement(current)) continue;
    const tag = current.tagName;
    if (element === null && LINE.test(tag)) {
      element = current;
      own = tag === 'H2' ? 'h2' : tag === 'H3' ? 'h3' : tag === 'PRE' ? 'pre' : 'p';
    }
    if (tag === 'LI' && list === null) list = current.parentElement?.tagName === 'OL' ? 'ol' : 'ul';
    else if (tag === 'BLOCKQUOTE') quoted = true;
  }
  return element && { element, kind: quoted ? 'blockquote' : (list ?? own) };
}

/** 畳んだ選択（キャレット）のある行。選択に幅があるとき・欄の外にあるときは null。 */
function caretLine(root: HTMLElement): { range: Range; element: HTMLElement; kind: BlockKind } | null {
  const range = rangeIn(root);
  if (!range?.collapsed) return null;
  const line = lineOf(root, range.startContainer);
  return line && { range, ...line };
}

/** 選択の始まりのある行の種類（道具の押された状態に使う）。選択が欄の外にあれば null。 */
export function kindAt(root: HTMLElement): BlockKind | null {
  const range = rangeIn(root);
  if (!range) return null;
  return lineOf(root, settle(root, range.startContainer, range.startOffset)[0])?.kind ?? null;
}

/** 選択の始まりを含むリンク。 */
export function linkAt(root: HTMLElement): HTMLAnchorElement | null {
  const range = rangeIn(root);
  if (!range) return null;
  const from = isElement(range.startContainer) ? range.startContainer : range.startContainer.parentElement;
  const anchor = from?.closest('a') ?? null;
  return anchor && root.contains(anchor) ? anchor : null;
}

/** リンクを外す（中の文字は残す）。選択は持ち主が戻す。 */
export function unwrap(element: Element): void {
  element.replaceWith(...element.childNodes);
}

/** 最後の文字か改行（空の文字の並びは飛ばす）。 */
function lastLeaf(node: Node): Node | null {
  for (let child = node.lastChild; child; child = child.previousSibling) {
    if (isText(child)) {
      if (child.data !== '') return child;
    } else if (isBreak(child)) return child;
    else if (isElement(child)) {
      const inner = lastLeaf(child);
      if (inner) return inner;
    }
  }
  return null;
}

/**
 * Enter で段落へ戻す所にキャレットがあるか: 空の項目・引用の中の空の段落・コードの末尾の空の行。
 * （ブラウザに任せると、引用とコードからはキーで出られない。）
 */
export function leavesOnEnter(root: HTMLElement): boolean {
  const line = caretLine(root);
  if (!line || line.kind === 'p' || line.kind === 'h2' || line.kind === 'h3') return false;
  const { element, range } = line;
  if (line.kind !== 'pre' || element.tagName !== 'PRE') return element.textContent === '' && element.querySelector('ul, ol, p, pre, blockquote') === null;
  const document = root.ownerDocument;
  const after = document.createRange();
  after.selectNodeContents(element);
  after.setStart(range.endContainer, range.endOffset);
  const tail = after.cloneContents();
  // キャレットの後ろに残るのは、空の行を見せるための改行 1 つまで
  if (tail.textContent !== '' || tail.querySelectorAll('br').length > 1) return false;
  const before = document.createRange();
  before.selectNodeContents(element);
  before.setEnd(range.startContainer, range.startOffset);
  const last = lastLeaf(before.cloneContents());
  return last === null || isBreak(last) || (isText(last) && last.data.endsWith('\n'));
}

/** Backspace で段落へ戻す所にキャレットがあるか: 段落のほかの行（見出し・項目・引用・コード）の頭。 */
export function leavesOnBackspace(root: HTMLElement): boolean {
  const line = caretLine(root);
  if (!line || line.kind === 'p') return false;
  const before = root.ownerDocument.createRange();
  before.selectNodeContents(line.element);
  before.setEnd(line.range.startContainer, line.range.startOffset);
  const head = before.cloneContents();
  return head.textContent === '' && head.querySelector('br') === null;
}

/* -------------------------------------------------------------------------- */
/* 段の種類を変える                                                           */
/* -------------------------------------------------------------------------- */

interface Line {
  kind: BlockKind;
  /** 行の中身（文字・文字の飾り・印）。組み直すときは、この節をそのまま移す。 */
  nodes: Node[];
}

/** 行に中身（文字か、改行のほかの要素）があるか。 */
function hasContent(nodes: readonly Node[]): boolean {
  return nodes.some((node) => (isText(node) ? node.data !== '' : isElement(node) && !isBreak(node)));
}

/** コードを行に分ける。文字の中の改行と br で切る。末尾の br は、空の行を見せるための飾りなので数えない。 */
function codeLines(pre: Element): Node[][] {
  const leaves: Node[] = [];
  const walk = (node: Node): void => {
    if (isText(node) || isMark(node) || isBreak(node)) leaves.push(node);
    else for (const child of [...node.childNodes]) walk(child);
  };
  walk(pre);
  let last = leaves.length - 1;
  while (last >= 0 && isMark(leaves[last])) last -= 1;
  const placeholder = isBreak(leaves[last]) ? leaves[last] : null;
  let current: Node[] = [];
  const lines = [current];
  const next = (): void => {
    current = [];
    lines.push(current);
  };
  for (const leaf of leaves) {
    if (leaf === placeholder) continue;
    if (isMark(leaf)) current.push(leaf);
    else if (!isText(leaf)) next();
    else {
      leaf.data.split('\n').forEach((part, index) => {
        if (index > 0) next();
        if (part !== '') current.push(pre.ownerDocument.createTextNode(part));
      });
    }
  }
  return lines;
}

/** 項目を行にする。直下の文字の並びは 1 行、中の段と箇条書きはそれぞれの行（入れ子は平らになる）。 */
function collectItem(item: Element, kind: BlockKind, forced: BlockKind | null, out: Line[]): void {
  const first = out.length;
  let run: Node[] = [];
  const flush = (): void => {
    if (run.length === 0) return;
    const previous = out.length > first ? out[out.length - 1] : undefined;
    // 入れ子の段の後ろに残った、中身の無い並び（印や改行だけ）は、前の行に付ける
    if (previous && !hasContent(run)) previous.nodes.push(...run);
    else out.push({ kind, nodes: run });
    run = [];
  };
  for (const child of [...item.childNodes]) {
    if (isElement(child) && TOP.test(child.tagName)) {
      flush();
      collect(child, child.tagName === 'UL' || child.tagName === 'OL' ? forced : kind, out);
    } else run.push(child);
  }
  flush();
  if (out.length === first) out.push({ kind, nodes: [] });
}

/** 段を行にする。forced は、外側が決める種類（引用の中は何でも引用の行）。 */
function collect(block: Element, forced: BlockKind | null, out: Line[]): void {
  const tag = block.tagName;
  if (tag === 'BLOCKQUOTE') {
    for (const child of [...block.children]) collect(child, 'blockquote', out);
  } else if (tag === 'UL' || tag === 'OL') {
    const kind = forced ?? (tag === 'UL' ? 'ul' : 'ol');
    for (const item of [...block.children]) collectItem(item, kind, forced, out);
  } else if (tag === 'PRE') {
    for (const nodes of codeLines(block)) out.push({ kind: forced ?? 'pre', nodes });
  } else out.push({ kind: forced ?? (tag === 'H2' ? 'h2' : tag === 'H3' ? 'h3' : 'p'), nodes: [...block.childNodes] });
}

/** 行の中身を要素に入れる。中身の無い行は、改行を 1 つだけ持つ（キャレットを置けるように）。 */
function fill(element: HTMLElement, nodes: readonly Node[]): HTMLElement {
  if (hasContent(nodes)) element.append(...nodes);
  else element.append(...nodes.filter(isMark), element.ownerDocument.createElement('br'));
  return element;
}

/** 行の中身をコードに足す。文字と印だけを残し、改行は文字の改行にする。行の末尾の飾りの改行は入れない。 */
function appendCode(pre: HTMLElement, nodes: readonly Node[], top = true): void {
  let placeholder = -1;
  if (top) {
    let last = nodes.length - 1;
    while (last >= 0 && isMark(nodes[last])) last -= 1;
    if (isBreak(nodes[last])) placeholder = last;
  }
  nodes.forEach((node, index) => {
    if (isText(node) || isMark(node)) pre.append(node);
    else if (isBreak(node)) {
      if (index !== placeholder) pre.append('\n');
    } else if (isElement(node)) appendCode(pre, [...node.childNodes], false);
  });
}

/** 行の並びから、段を組む。箇条書き・引用・コードは、続く同じ種類の行を 1 つにまとめる。 */
function build(document: Document, lines: readonly Line[]): HTMLElement[] {
  const blocks: HTMLElement[] = [];
  let previous: BlockKind | null = null;
  for (const { kind, nodes } of lines) {
    const single = kind === 'p' || kind === 'h2' || kind === 'h3';
    let holder = !single && previous === kind ? blocks[blocks.length - 1] : undefined;
    previous = kind;
    if (!holder) {
      holder = document.createElement(kind);
      blocks.push(holder);
    } else if (kind === 'pre') holder.append('\n');
    if (single) fill(holder, nodes);
    else if (kind === 'pre') appendCode(holder, nodes);
    else holder.append(fill(document.createElement(kind === 'blockquote' ? 'p' : 'li'), nodes));
  }
  for (const block of blocks) {
    // コードの末尾の空の行に、キャレットを置けるようにする
    const text = block.tagName === 'PRE' ? block.textContent : null;
    if (text === '' || text?.endsWith('\n')) block.append(document.createElement('br'));
  }
  return blocks;
}

/** 印より前に、行の中身があるか。印が行に無ければ null。 */
function contentBefore(nodes: readonly Node[], mark: Node): boolean | null {
  for (const node of nodes) {
    if (node === mark) return false;
    if (isElement(node) && node.contains(mark)) return contentBefore([...node.childNodes], mark) ?? false;
    if (isText(node) ? node.data !== '' : isElement(node)) return true;
  }
  return null;
}

/** 根の直下の、その節を含む段。 */
function topOf(root: HTMLElement, node: Node): HTMLElement | null {
  let current: Node | null = node;
  while (current && current.parentNode !== root) current = current.parentNode;
  return isElement(current) ? current : null;
}

/**
 * 選択のある行の種類を変える。選んだ行がどれも target なら、段落に戻す（道具をもう一度押すと外れる）。
 *
 * 選択に掛かる段を行に分け、選んだ行の種類だけを書き換えて、段を組み直す。箇条書きの 1 項目だけを見出しにすれば、
 * 箇条書きは前後に分かれる。選択は、端に置いた印で元の位置へ戻す。変えたら true。
 */
export function setBlock(root: HTMLElement, target: BlockKind): boolean {
  const range = rangeIn(root);
  if (!range) return false;
  const document = root.ownerDocument;
  const { collapsed } = range;

  // 印は後ろから置く（前の印を先に置くと、後ろの位置がずれる）
  const endMark = document.createComment('');
  const startMark = document.createComment('');
  const tail = document.createRange();
  tail.setStart(...settle(root, range.endContainer, range.endOffset));
  tail.insertNode(endMark);
  const head = document.createRange();
  head.setStart(...settle(root, range.startContainer, range.startOffset));
  head.insertNode(startMark);

  const first = topOf(root, startMark);
  const last = topOf(root, endMark);
  if (!first || !last) {
    startMark.remove();
    endMark.remove();
    return false;
  }
  const old: Element[] = [];
  for (let block: Element | null = first; block; block = block.nextElementSibling) {
    old.push(block);
    if (block === last) break;
  }
  const lines: Line[] = [];
  for (const block of old) collect(block, null, lines);

  const indexOf = (mark: Node): number => lines.findIndex((line) => line.nodes.some((node) => node === mark || node.contains(mark)));
  const from = Math.max(0, indexOf(startMark));
  let to = indexOf(endMark);
  if (to < 0) to = lines.length - 1;
  // 行をまるごと選ぶと、選択の終わりは次の行の頭に来る。その行は選んでいない
  const lastLine = lines[to];
  if (!collapsed && to > from && lastLine && contentBefore(lastLine.nodes, endMark) === false) to -= 1;
  const selected = lines.slice(from, to + 1);
  const next = selected.every((line) => line.kind === target) ? 'p' : target;
  for (const line of selected) line.kind = next;

  // コードは文字だけなので、隣のコードも行に戻して 1 つにまとめる
  const before = first.previousElementSibling;
  if (before?.tagName === 'PRE' && lines[0]?.kind === 'pre') {
    old.unshift(before);
    lines.unshift(...codeLines(before).map((nodes): Line => ({ kind: 'pre', nodes })));
  }
  const after = last.nextElementSibling;
  if (after?.tagName === 'PRE' && lines[lines.length - 1]?.kind === 'pre') {
    old.push(after);
    lines.push(...codeLines(after).map((nodes): Line => ({ kind: 'pre', nodes })));
  }

  const blocks = build(document, lines);
  const anchor = old[old.length - 1]?.nextSibling ?? null;
  for (const block of old) block.remove();
  for (const block of blocks) root.insertBefore(block, anchor);

  // 隣の同じ種類の箇条書き・引用とは、1 つにつなぐ（隣の中身はそのまま）
  const touched = new Set<Element>(blocks);
  /** block を into の後ろへつなぐ。残ったほうを返す。 */
  const join = (into: Element | null | undefined, block: Element | undefined): Element | undefined => {
    if (!into || !block || into.tagName !== block.tagName || !HOLDER.test(block.tagName)) return block;
    into.append(...block.childNodes);
    block.remove();
    touched.delete(block);
    touched.add(into);
    return into;
  };
  const joined = join(blocks[0]?.previousElementSibling, blocks[0]);
  const end = blocks.length === 1 ? joined : blocks[blocks.length - 1];
  join(end, end?.nextElementSibling ?? undefined);

  const selection = document.getSelection();
  const restored = document.createRange();
  if (root.contains(startMark) && root.contains(endMark)) {
    restored.setStartBefore(startMark);
    restored.setEndBefore(endMark);
  } else {
    restored.selectNodeContents(end ?? root);
    restored.collapse(false);
  }
  startMark.remove();
  endMark.remove();
  for (const block of touched) block.normalize();
  selection?.removeAllRanges();
  selection?.addRange(restored);
  return true;
}
