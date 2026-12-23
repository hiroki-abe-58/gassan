/*
 * リッチテキスト（太字・見出し・箇条書き・リンクなど、決まった要素だけの HTML）を読んで、無害にして書き直す関数。
 * 編集の欄（I-42）と表示（I-43）が使い、単体でも使える。DOM を使わないので、サーバーでもそのまま動く。
 *
 * 入力の HTML は信用しない。タグを 1 つずつ読み、ここに挙げた要素だけを、自分で組み立てた文字列として書き出す
 * （入力の文字列を「掃除して返す」のではない）。属性は a の href だけを残し、ほかは全部落とす。知らない要素は
 * タグを落として中の文字を残し、script や style のように中身が文ではない要素は中身ごと落とす。
 */

/** 編集の欄の道具。書式の道具は、そのまま「使ってよい要素」の指定にもなる。 */
export type RichTextTool =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'heading'
  | 'subheading'
  | 'bulletList'
  | 'numberList'
  | 'quote'
  | 'codeBlock'
  | 'link'
  | 'undo'
  | 'redo';

/** 書き出す要素。 */
export type RichTextTag = 'p' | 'h2' | 'h3' | 'ul' | 'ol' | 'li' | 'blockquote' | 'pre' | 'strong' | 'em' | 'u' | 's' | 'code' | 'a' | 'br';

export interface RichTextElement {
  tag: RichTextTag;
  /** a のリンク先（HTML の属性に書ける形）。 */
  href?: string;
  children: RichTextNode[];
}

/** 文字（HTML にそのまま書ける形。& < > は実体参照にしてある）か、要素。 */
export type RichTextNode = string | RichTextElement;

export interface RichTextOptions {
  /**
   * 使ってよい書式。渡すと、ここに無い書式の要素は落とす（文字の飾りはタグだけを落とし、見出し・引用・コードは段落にする。
   * 箇条書きは、もう片方の種類が使えればそちらに、どちらも使えなければ段落にする）。省くと全部。
   */
  tools?: readonly RichTextTool[];
}

/** 入れ子の深さの上限。これより深い要素は、タグを落として中の文字だけを残す。 */
const MAX_DEPTH = 24;

/** 読んだ要素の名前を、書き出す要素にする。知らない名前は null（タグを落とす）。 */
function outputOf(name: string): RichTextTag | null {
  switch (name) {
    case 'b':
    case 'strong':
      return 'strong';
    case 'i':
    case 'em':
      return 'em';
    case 'u':
    case 'ins':
      return 'u';
    case 's':
    case 'strike':
    case 'del':
      return 's';
    case 'code':
    case 'kbd':
    case 'samp':
    case 'tt':
      return 'code';
    case 'a':
      return 'a';
    case 'br':
      return 'br';
    case 'h1':
    case 'h2':
      return 'h2';
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6':
      return 'h3';
    case 'ul':
    case 'menu':
      return 'ul';
    case 'ol':
      return 'ol';
    case 'li':
      return 'li';
    case 'blockquote':
      return 'blockquote';
    case 'pre':
      return 'pre';
    // 段を分けるだけの器は、段落として読む（貼り付けた文の段の切れ目を残す）
    case 'p':
    case 'div':
    case 'section':
    case 'article':
    case 'header':
    case 'footer':
    case 'main':
    case 'aside':
    case 'address':
    case 'figcaption':
    case 'dt':
    case 'dd':
    case 'tr':
      return 'p';
    default:
      return null;
  }
}

/**
 * 中身が文ではない要素。どちらも、閉じるタグまでを中身ごと落とす（閉じるタグを持たない embed や、閉じるタグを省ける head と option は入れない）。
 * RAW_TEXT は、ブラウザが中身をタグとして読まない要素: 閉じるタグが来るまでを、引用符も「<」も文字として読み飛ばす。
 * NOT_TEXT は、中身もタグとして読む要素: 同じ名前の入れ子を数えて、釣り合う閉じるタグまでを落とす。
 */
const RAW_TEXT = ' script style title textarea iframe noscript noembed noframes ';
const NOT_TEXT = ' template object svg math select datalist button canvas audio video ';

/** HTML の空白（空白・タブ・改行・改ページ・復帰）。 */
const isSpace = (code: number): boolean => code === 32 || code === 9 || code === 10 || code === 12 || code === 13;
const isLetter = (code: number): boolean => (code >= 65 && code <= 90) || (code >= 97 && code <= 122);

/** その要素を許す道具。null はいつも使える要素（段落・改行・箇条書きの項目）。 */
function toolOf(tag: RichTextTag): RichTextTool | null {
  switch (tag) {
    case 'strong':
      return 'bold';
    case 'em':
      return 'italic';
    case 'u':
      return 'underline';
    case 's':
      return 'strike';
    case 'h2':
      return 'heading';
    case 'h3':
      return 'subheading';
    case 'ul':
      return 'bulletList';
    case 'ol':
      return 'numberList';
    case 'blockquote':
      return 'quote';
    case 'pre':
    case 'code':
      return 'codeBlock';
    case 'a':
      return 'link';
    default:
      return null;
  }
}

const isInline = (tag: RichTextTag): boolean => tag === 'strong' || tag === 'em' || tag === 'u' || tag === 's' || tag === 'code' || tag === 'a';
const isList = (tag: RichTextTag | undefined): boolean => tag === 'ul' || tag === 'ol';

/** 文の中の & < > を、HTML に書ける形にする。形の合った実体参照（&amp; や &#x3042;）はそのまま残す。 */
function escapeText(text: string): string {
  return text
    .replace(/&(?!(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6});)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * リンク先として残してよいか。頭が http:// https:// mailto: tel: か、同じサイトの中（/ と #）のものだけを通す。
 * 頭の文字そのものを見る（実体参照や制御文字で綴った javascript: は、頭がこの形にならないので通らない）。
 */
const isSafeUrl = (url: string): boolean => /^(?:https?:\/\/|mailto:|tel:|\/|#)/i.test(url);

/** 空白を表す実体参照（空白・タブ・改行・改ページ・復帰・&nbsp;）。ブラウザは、読むときにその文字に読み替える。 */
const BLANK_REFERENCES = /&(?:nbsp|Tab|NewLine|#0*(?:9|10|12|13|32|160)|#[xX]0*(?:9|[aAcCdD]|20|[aA]0));/g;

/**
 * href の値（タグに書かれたまま）を、書き出せる形にする。残せないリンク先は null。
 * 端の空白は落とす。実体参照で書いた末尾の空白も落とす（DOM が文字に読み替えて書き出すと、端の空白になる）。
 * & " < > は実体参照にする（ブラウザが書き出す形と同じ。値の中の「>」や「"」で、読み直したときにタグが切れない）。
 */
function safeHref(value: string | null): string | null {
  let url = (value ?? '').trim();
  for (let last = url.lastIndexOf('&'); last >= 0 && url.slice(last).replace(BLANK_REFERENCES, '') === ''; last = url.lastIndexOf('&')) {
    url = url.slice(0, last).trimEnd();
  }
  return isSafeUrl(url) ? escapeText(url).replace(/"/g, '&quot;') : null;
}

/**
 * 利用者が入れたリンク先を、リンクに書ける形にする。http:// https:// mailto: tel: と、/ か # で始まるものはそのまま返す。
 * 「example.com」のように仕組みの名前が無ければ https:// を、メールアドレスなら mailto: を補う。
 * ほかの仕組み（javascript: や data: など）と、空白を含むもの、空は null。
 */
export function linkHref(input: string): string | null {
  const url = input.trim();
  if (url === '' || /\s/.test(url)) return null;
  if (isSafeUrl(url)) return url;
  // 「localhost:3000」は仕組みの名前ではなく、ホストとポート
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^[^/:?#]+:\d+(?:[/?#]|$)/.test(url)) return null;
  return isMailAddress(url) ? `mailto:${url}` : `https://${url}`;
}

/**
 * メールアドレスの形か: @ が 1 つで、その後ろが「.」を挟んだ名前（example.com）。
 * 正規表現で書くと、「.」の並んだ入力で時間が長さの 2 乗になるので、位置を数えて見る。
 */
function isMailAddress(url: string): boolean {
  const at = url.indexOf('@');
  if (at < 1 || url.indexOf('@', at + 1) >= 0 || /[/:?#]/.test(url)) return false;
  const dot = url.indexOf('.', at + 2);
  return dot >= 0 && dot < url.length - 1;
}

/** 文字が 1 つも無いか（空の段落と改行だけの文書は、空として扱う）。 */
function isBlank(nodes: readonly RichTextNode[]): boolean {
  return nodes.every((node) => (typeof node === 'string' ? node.replace(BLANK_REFERENCES, '').trim() === '' : isBlank(node.children)));
}

/**
 * コードの文字を 1 つにまとめ、前後の空の行を落とす（頭の改行はブラウザが読み捨てるので、残すと読み直すたびに形が変わる）。
 * 実体参照で書いた改行も、ブラウザは同じく改行として読むので、先に改行にそろえる。
 */
function codeText(children: readonly RichTextNode[]): string {
  const text = children
    .filter((child): child is string => typeof child === 'string')
    .join('')
    .replace(/&(?:#0*1[03]|#[xX]0*[aAdD]|NewLine);/g, '\n');
  let start = 0;
  let end = text.length;
  while (start < end && text.charCodeAt(start) === 10) start += 1;
  while (end > start && text.charCodeAt(end - 1) === 10) end -= 1;
  return text.slice(start, end);
}

/** 中身の無い要素を落とす（入れ子の div を段落に読み替えたときに残る、空の段落など）。改行は残す。 */
function prune(nodes: RichTextNode[]): RichTextNode[] {
  return nodes.filter((node) => {
    if (typeof node === 'string' || node.tag === 'br') return true;
    if (node.tag === 'pre') {
      const text = codeText(node.children);
      node.children = text === '' ? [] : [text];
    } else node.children = prune(node.children);
    return node.children.length > 0;
  });
}

/**
 * HTML を読んで、決まった要素だけの木にする。文字が 1 つも無ければ空の配列。
 * 表示（RichTextContent）が使う。HTML の文字列が欲しいときは sanitizeRichText。
 */
export function parseRichText(input: string, options: RichTextOptions = {}): RichTextNode[] {
  const { tools } = options;
  // NUL は HTML に書けない（ブラウザは読み捨てるか、別の文字に置き換える）。先に落として、書き出した HTML がどこでも同じに読まれるようにする。
  // 改行は、ブラウザが読むときと同じく LF にそろえる
  const html = input.split('\0').join('').replace(/\r\n?/g, '\n');
  const allowed = (tag: RichTextTag): boolean => {
    const tool = toolOf(tag);
    return tool === null || tools === undefined || tools.includes(tool);
  };
  const root: RichTextNode[] = [];
  const stack: RichTextElement[] = [];
  const top = (): RichTextElement | undefined => stack[stack.length - 1];
  /** 節を足す。続く文字は 1 つにまとめる（落としたタグの前後で、文が細切れにならない）。 */
  const append = (node: RichTextNode): void => {
    const children = top()?.children ?? root;
    const last = children[children.length - 1];
    if (typeof node === 'string' && typeof last === 'string') children[children.length - 1] = last + node;
    else children.push(node);
  };
  /**
   * あと extra 段、入れ子を深くできるか。上限は、書き出した木の、中身を持つどの要素も超えない（補って開く段落や項目も数える）。
   * だから、書き出した HTML をもう一度読んでも、同じ所で同じ要素が開く。
   */
  const fits = (extra: number): boolean => stack.length + extra <= MAX_DEPTH;
  const open = (tag: RichTextTag, href?: string): void => {
    const element: RichTextElement = href === undefined ? { tag, children: [] } : { tag, href, children: [] };
    append(element);
    stack.push(element);
  };
  const lastIndexOf = (tag: RichTextTag): number => {
    for (let index = stack.length - 1; index >= 0; index -= 1) if (stack[index]?.tag === tag) return index;
    return -1;
  };
  /** 段の外か（いちばん外・引用の直下・箇条書きの直下）。ここに文字は直に置かない。 */
  const isOutside = (): boolean => {
    const current = top();
    return current === undefined || current.tag === 'blockquote' || isList(current.tag);
  };
  /** 文字と、文字の飾りを置ける所にする。いちばん外と引用の直下では段落を、箇条書きの直下では項目を開く。 */
  const ensureLine = (): void => {
    const current = top();
    if (current === undefined || current.tag === 'blockquote') open('p');
    else if (isList(current.tag)) open('li');
  };
  /**
   * 段を開ける所まで閉じる。段落・見出し・コードの中に段は入らないので、開いている文字の飾りごと閉じる。
   * 段を入れられるのは引用と項目。項目は箇条書きの直下（閉じ忘れた前の項目は閉じる）か、引用の中に開く。
   */
  const closeForBlock = (tag: RichTextTag): void => {
    while (stack.length > 0) {
      const current = top()?.tag;
      if (current === 'blockquote' || (tag === 'li' ? isList(current) : current === 'li')) break;
      stack.pop();
    }
  };
  /** 箇条書きの外に出た項目は、使える種類の箇条書きに入れる。どちらも使えなければ段落にする。 */
  const listFor = (): RichTextTag | null => (allowed('ul') ? 'ul' : allowed('ol') ? 'ol' : null);

  const handleTag = (closing: boolean, name: string, hrefValue: string | null): void => {
    const mapped = outputOf(name);
    if (mapped === null) return;
    let tag: RichTextTag = mapped;
    if (!allowed(tag)) {
      // 使えない文字の飾りはタグだけを落とす
      if (isInline(tag)) return;
      // 使えない種類の箇条書きは、使える種類に読み替える（入れ子と、閉じる所はそのまま）。
      // どちらも使えなければ項目が段落になるので、開くタグは読み飛ばし、閉じるタグは最後の項目だった段落を閉じる。
      // ほかの段は段落にする
      const list = isList(tag) ? listFor() : null;
      if (list !== null) tag = list;
      else if (isList(tag) && !closing) return;
      else tag = 'p';
    }
    if (closing) {
      // 段落に読み替えた要素（</h2> を </p> として読む）も、開いている同じ要素まで閉じる
      const index = tag === 'br' ? -1 : lastIndexOf(tag);
      if (index >= 0) stack.length = index;
      return;
    }
    if (tag === 'br') {
      ensureLine();
      append({ tag: 'br', children: [] });
      return;
    }
    if (isInline(tag)) {
      // 段の外なら、先に開く段落（か項目）のぶんも数える
      if (!fits(isOutside() ? 2 : 1)) return;
      if (tag !== 'a') {
        ensureLine();
        open(tag);
        return;
      }
      // リンクの中にリンクは入れない。リンク先を残せないリンクは、タグだけを落とす
      const href = lastIndexOf('a') >= 0 ? null : safeHref(hrefValue);
      if (href === null) return;
      ensureLine();
      open('a', href);
      return;
    }
    closeForBlock(tag);
    if (tag === 'li' && !isList(top()?.tag)) {
      const list = listFor();
      if (list === null) tag = 'p';
      else if (fits(2)) open(list);
      else return;
    }
    // 引用と箇条書きは、中に段落（項目）を 1 つ開ける余地を残す
    if (!fits(tag === 'blockquote' || isList(tag) ? 2 : 1)) return;
    open(tag);
  };

  const { length } = html;
  /**
   * 次の「>」「"」「'」の位置（-1 は、もう無い）。探す位置は前へ戻らないので、覚えておけば全体で 1 回ずつしか読まない
   * （閉じない引用符や「<」が並んだ入力でも、時間が長さに比例する）。
   */
  const known = { '>': -2, '"': -2, "'": -2 };
  const find = (char: '>' | '"' | "'", from: number): number => {
    if (known[char] !== -1 && known[char] < from) known[char] = html.indexOf(char, from);
    return known[char];
  };
  /** いま読んだタグの、最初の href の値と、自分で閉じる書き方（<svg/>）だったか（scanTag が入れる）。 */
  let hrefValue: string | null = null;
  let selfClosing = false;
  /**
   * タグの名前の後ろ（属性の並び）を読み、タグを閉じる「>」の位置を返す。閉じないまま終われば -1。
   * ブラウザと同じ読み方をする: 引用符で囲んだ値の中の「>」は、終わりに数えない（alt="1 > 0" のような値で、タグが途中で切れない）。
   * 引用符が値を囲むのは「=」の直後だけで、名前の中の引用符はただの文字。
   */
  const scanTag = (from: number, wantHref: boolean): number => {
    hrefValue = null;
    selfClosing = false;
    let index = from;
    while (index < length) {
      const code = html.charCodeAt(index);
      if (code === 62) return index;
      if (isSpace(code) || code === 47) {
        // 値の外の「/」の直後で閉じたら、自分で閉じる書き方
        selfClosing = code === 47 && html.charCodeAt(index + 1) === 62;
        index += 1;
        continue;
      }
      // 属性の名前。空白・「/」・「>」・「=」まで（1 文字目は「=」でも名前に入る）
      const nameStart = index;
      index += 1;
      while (index < length && !isSpace(html.charCodeAt(index)) && !'/>='.includes(html.charAt(index))) index += 1;
      // 同じ名前の属性が重なったら、ブラウザと同じく最初のものを使う
      const isHref = wantHref && hrefValue === null && index - nameStart === 4 && html.slice(nameStart, index).toLowerCase() === 'href';
      while (index < length && isSpace(html.charCodeAt(index))) index += 1;
      if (html.charCodeAt(index) !== 61) continue;
      index += 1;
      while (index < length && isSpace(html.charCodeAt(index))) index += 1;
      const quote = html.charAt(index);
      if (quote === '"' || quote === "'") {
        const close = find(quote, index + 1);
        if (close < 0) return -1;
        if (isHref) hrefValue = html.slice(index + 1, close);
        index = close + 1;
      } else {
        const valueStart = index;
        while (index < length && !isSpace(html.charCodeAt(index)) && html.charCodeAt(index) !== 62) index += 1;
        if (isHref) hrefValue = html.slice(valueStart, index);
      }
    }
    return -1;
  };
  /** RAW_TEXT の要素の、閉じるタグの次の位置。閉じなければ -1。大文字と小文字は区別しない。 */
  const endOfRawText = (name: string, from: number): number => {
    const pattern = new RegExp(`</${name}(?=[\\t\\n\\f\\r />])`, 'gi');
    pattern.lastIndex = from;
    const found = pattern.exec(html);
    const close = found ? scanTag(found.index + 2 + name.length, false) : -1;
    return close < 0 ? -1 : close + 1;
  };

  /** 中身を落としている NOT_TEXT の要素の名前と、同じ名前の入れ子の深さ（0 は、落としていない）。 */
  let skipped = '';
  let skipDepth = 0;
  let position = 0;
  while (position < length) {
    const start = html.indexOf('<', position);
    const text = start < 0 ? html.slice(position) : html.slice(position, start);
    // 段の外の空白（タグの間の字下げと改行）は、段にしない。&nbsp; の文字は空白に数えない（文の途中から写した断片の、端の空白）
    if (text !== '' && skipDepth === 0 && (!/^[ \t\n\f\r]*$/.test(text) || !isOutside())) {
      ensureLine();
      append(escapeText(text));
    }
    if (start < 0) break;
    if (html.startsWith('<!--', start)) {
      const end = html.indexOf('-->', start + 4);
      position = end < 0 ? length : end + 3;
      continue;
    }
    const first = html.charCodeAt(start + 1);
    const closing = first === 47;
    const nameStart = start + (closing ? 2 : 1);
    const isDeclaration = first === 33 || first === 63;
    const firstClose = find('>', start + 1);
    if (firstClose < 0 || !(isDeclaration || isLetter(html.charCodeAt(nameStart)))) {
      // タグにならない「<」（名前が続かないか、閉じる「>」がもう無い）は、文字として読む
      if (skipDepth === 0) {
        ensureLine();
        append('&lt;');
      }
      position = start + 1;
      continue;
    }
    if (isDeclaration) {
      // <!doctype> と <?xml?> は、最初の「>」まで読み飛ばす
      position = firstClose + 1;
      continue;
    }
    let nameEnd = nameStart + 1;
    while (nameEnd < length && !isSpace(html.charCodeAt(nameEnd)) && !'/>'.includes(html.charAt(nameEnd))) nameEnd += 1;
    const name = html.slice(nameStart, nameEnd).toLowerCase();
    const end = scanTag(nameEnd, name === 'a' && !closing);
    // 「>」が引用符で囲んだ値の中にしか無い、閉じないタグ。ブラウザと同じく、ここから後ろは読まない
    // （「<」を文字に読み替えて先を読み直すと、同じ所を何度も読むことになり、時間が長さに比例しなくなる）
    if (end < 0) break;
    position = end + 1;
    if (RAW_TEXT.includes(` ${name} `)) {
      if (closing) continue;
      position = endOfRawText(name, position);
      if (position < 0) break;
      continue;
    }
    if (skipDepth > 0 ? name === skipped : NOT_TEXT.includes(` ${name} `)) {
      if (closing) skipDepth = Math.max(0, skipDepth - 1);
      // 自分で閉じる書き方が効くのは svg と math だけ（<button/> の「/」は、ブラウザも読み捨てる）
      else if (!(selfClosing && (name === 'svg' || name === 'math'))) {
        skipped = name;
        skipDepth += 1;
      }
      continue;
    }
    if (skipDepth > 0) continue;
    if (top()?.tag === 'pre') {
      // コードの中は文字だけ。タグは落とし、改行と、段の始まりを改行として読む
      const mapped = outputOf(name);
      if (closing) {
        if (mapped === 'pre') stack.pop();
      } else if (mapped !== null && !isInline(mapped)) append('\n');
      continue;
    }
    handleTag(closing, name, hrefValue);
  }

  const nodes = prune(root);
  return isBlank(nodes) ? [] : nodes;
}

/** 木を HTML の文字列に書き出す。 */
function serialize(nodes: readonly RichTextNode[]): string {
  return nodes
    .map((node) => {
      if (typeof node === 'string') return node;
      if (node.tag === 'br') return '<br>';
      const open = node.href === undefined ? node.tag : `a href="${node.href}"`;
      return `<${open}>${serialize(node.children)}</${node.tag}>`;
    })
    .join('');
}

/**
 * HTML を、決まった要素（p・h2・h3・ul・ol・li・blockquote・pre・strong・em・u・s・code・a・br）だけの HTML に書き直す。
 * 属性は a の href だけ（http:// https:// mailto: tel: と、/ か # で始まるもの）。文字が 1 つも無ければ空の文字列を返す。
 * 利用者が書いた HTML を保存する前・表示する前に通す。DOM を使わないので、サーバーでも同じ結果になる。
 */
export function sanitizeRichText(html: string, options?: RichTextOptions): string {
  return serialize(parseRichText(html, options));
}

/** 本文の見出し（目次の 1 行）。 */
export interface RichTextHeading {
  /** 見出しの id。RichTextContent の headingIdPrefix に同じ prefix を渡すと、この id が見出しに付く。 */
  id: string;
  /** 見出しの文字（飾りを外したもの）。 */
  title: string;
  level: 2 | 3;
}

/** 見出しの id。本文に出てくる順の番号で作る（文字からは作らない。同じ文の見出しが 2 つあっても重ならず、文字の種類によらない）。 */
export function richTextHeadingId(prefix: string, index: number): string {
  return `${prefix}-${String(index + 1)}`;
}

/**
 * HTML の見出し（h2・h3）を、本文に出てくる順に返す。目次（TableOfContents）の items にそのまま渡せる。
 * 読み方は RichTextContent と同じ（parseRichText）なので、同じ tools と prefix を渡せば、id は表示と一致する。
 */
export function richTextOutline(html: string, options: RichTextOptions & { idPrefix: string }): RichTextHeading[] {
  const headings: RichTextHeading[] = [];
  const textOf = (nodes: readonly RichTextNode[]): string => nodes.map((node) => (typeof node === 'string' ? decodeRichText(node) : textOf(node.children))).join('');
  const walk = (nodes: readonly RichTextNode[]): void => {
    for (const node of nodes) {
      if (typeof node === 'string') continue;
      if (node.tag === 'h2' || node.tag === 'h3') {
        headings.push({ id: richTextHeadingId(options.idPrefix, headings.length), title: textOf(node.children).trim(), level: node.tag === 'h2' ? 2 : 3 });
      } else walk(node.children);
    }
  };
  walk(parseRichText(html, options));
  return headings;
}

/**
 * 名前つきの実体参照（HTML 4 の 252 個と &apos;）。「始まりの符号位置:その位置から順に並ぶ名前」を ; で区切って持つ。
 * 表示は HTML をブラウザに読ませないので、自分で文字に戻す（外から来た HTML の &mdash; や &copy; を、そのまま字で出さない）。
 * HTML 5 で増えた名前（2,000 個あまり）は持たない。それらは、数値の参照か文字そのもので書かれていれば読める。
 */
const NAMED_REFERENCES =
  '34:quot;38:amp apos;60:lt;62:gt;' +
  '160:nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest ' +
  'Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig ' +
  'agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml;' +
  '338:OElig oelig;352:Scaron scaron;376:Yuml;402:fnof;710:circ;732:tilde;' +
  '913:Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho;931:Sigma Tau Upsilon Phi Chi Psi Omega;' +
  '945:alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigmaf sigma tau upsilon phi chi psi omega;977:thetasym upsih;982:piv;' +
  '8194:ensp emsp;8201:thinsp;8204:zwnj zwj lrm rlm;8211:ndash mdash;8216:lsquo rsquo sbquo;8220:ldquo rdquo bdquo;8224:dagger Dagger bull;8230:hellip;8240:permil;8242:prime Prime;8249:lsaquo rsaquo;8254:oline;8260:frasl;8364:euro;' +
  '8465:image;8472:weierp;8476:real;8482:trade;8501:alefsym;8592:larr uarr rarr darr harr;8629:crarr;8656:lArr uArr rArr dArr hArr;' +
  '8704:forall;8706:part exist;8709:empty;8711:nabla isin notin;8715:ni;8719:prod;8721:sum minus;8727:lowast;8730:radic;8733:prop infin;8736:ang;8743:and or cap cup int;8756:there4;8764:sim;8773:cong;8776:asymp;' +
  '8800:ne equiv;8804:le ge;8834:sub sup nsub;8838:sube supe;8853:oplus;8855:otimes;8869:perp;8901:sdot;8968:lceil rceil lfloor rfloor;9674:loz;9824:spades;9827:clubs;9829:hearts diams;10216:lang rang';

/** 名前から文字への表。最初に使うときに作る。 */
let namedReferences: Map<string, string> | undefined;

function namedReference(name: string): string | undefined {
  if (namedReferences === undefined) {
    const table = new Map<string, string>();
    for (const run of NAMED_REFERENCES.split(';')) {
      const [start = '', names = ''] = run.split(':');
      names.split(' ').forEach((entry, index) => table.set(entry, String.fromCodePoint(Number(start) + index)));
    }
    namedReferences = table;
  }
  return namedReferences.get(name);
}

/**
 * 文字に含まれる実体参照を、文字に戻す（表示で React に渡すため）。数値の参照と、HTML 4 の名前つきの参照を読む。
 * 知らない名前は、ブラウザと同じくそのまま字で残す。
 */
export function decodeRichText(text: string): string {
  return text.replace(/&(?:([a-zA-Z][a-zA-Z0-9]{1,31})|#([0-9]{1,7})|#[xX]([0-9a-fA-F]{1,6}));/g, (whole, name: string | undefined, decimal: string | undefined, hex: string | undefined) => {
    if (name !== undefined) return namedReference(name) ?? whole;
    const code = decimal !== undefined ? Number(decimal) : parseInt(hex ?? '', 16);
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : whole;
  });
}
