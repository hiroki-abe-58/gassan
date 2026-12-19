/**
 * リッチテキスト（I-42 / I-43）: 無害化の関数・編集の欄の DOM の操作・編集の欄・表示。
 *
 * jsdom には contenteditable の編集（文字を打つ・execCommand）が無いので、ここで固定するのは、無害化の結果と、
 * 自前で組み直す DOM の形、欄が受けた操作をどこへ渡すか、読み上げの配線。打ったときの動きは実機で確かめる（VERIFICATION.md）。
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, Modal, RichTextContent, RichTextEditor, englishLabels, linkHref } from '../src';
import { isCanonical, kindAt, leavesOnBackspace, leavesOnEnter, linkAt, readSelection, setBlock, writeSelection } from '../src/internal/rich-dom';
import { decodeRichText, parseRichText, sanitizeRichText, type RichTextNode } from '../src/rich-text';

const ALLOWED = new Set(['P', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'STRONG', 'EM', 'U', 'S', 'CODE', 'A', 'BR']);

/** HTML 4 の名前つきの実体参照（252 個）と apos。名前だけを持ち、文字は DOM に読ませて比べる。 */
const HTML4_REFERENCES =
  'quot amp apos lt gt nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest ' +
  'Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig ' +
  'agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml ' +
  'OElig oelig Scaron scaron Yuml fnof circ tilde Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho Sigma Tau Upsilon Phi Chi Psi Omega ' +
  'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigmaf sigma tau upsilon phi chi psi omega thetasym upsih piv ' +
  'ensp emsp thinsp zwnj zwj lrm rlm ndash mdash lsquo rsquo sbquo ldquo rdquo bdquo dagger Dagger bull hellip permil prime Prime lsaquo rsaquo oline frasl euro ' +
  'image weierp real trade alefsym larr uarr rarr darr harr crarr lArr uArr rArr dArr hArr forall part exist empty nabla isin notin ni prod sum minus lowast radic prop infin ang and or cap cup int there4 sim cong asymp ' +
  'ne equiv le ge sub sup nsub sube supe oplus otimes perp sdot lceil rceil lfloor rfloor lang rang loz spades clubs hearts diams';

/** 外から来る HTML の例。どれも、通した後に動くものが残ってはいけない。 */
const HOSTILE = [
  '<img src=x onerror=alert(1)>',
  '<svg><script>alert(1)</script></svg>',
  '<svg onload=alert(1)>',
  '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=alert(1)&gt;">',
  '<a href="javascript:alert(1)">x</a>',
  '<a href="jav&#x09;ascript:alert(1)">x</a>',
  '<a href="&#x6A;avascript:alert(1)">x</a>',
  '<a href=" JaVaScRiPt:alert(1)">x</a>',
  '<a href="vbscript:msgbox(1)">x</a>',
  '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">x</a>',
  '<a href="data:text/html,<script>alert(1)</script>">x</a>',
  '<iframe src="javascript:alert(1)"></iframe>',
  '<p style="background:url(javascript:alert(1))">x</p>',
  '<form><button formaction="javascript:alert(1)">x</button></form>',
  '<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
  '<style><style/><img src=x onerror=alert(1)>',
  '<scr<script>ipt>alert(1)</scr</script>ipt>',
  '<<script>alert(1)//<</script>',
  '<p>x</p><script>alert(1)',
  '<a href="https://example.com" onmouseover="alert(1)">x</a>',
  '<b <script>alert(1)</script>>x</b>',
  '<a href="https://example.com/"onclick="alert(1)">x</a>',
  '<input autofocus onfocus=alert(1)>',
  '<details open ontoggle=alert(1)>x</details>',
  '<p>\u0000<script>alert(1)</script></p>',
  '<textarea></textarea><img src=x onerror=alert(1)>',
  '<title><img src=x onerror=alert(1)></title>',
  '<xmp><img src=x onerror=alert(1)></xmp>',
  '<plaintext><img src=x onerror=alert(1)>',
  '<a href="https://example.com/" title="x"><a href="javascript:alert(1)">y</a></a>',
  '<p><strong><em><u><s><code>入れ子</p><li>外の項目<blockquote><h1>題',
];

describe('リッチテキストの無害化 / I-43', () => {
  it('決まった要素だけを残し、名前をそろえる（b は strong・i は em・div は段落・h1 は h2）', () => {
    expect(sanitizeRichText('<b>太字</b>と<i>斜体</i><div>次の段</div><h1>題</h1><h5>小さな題</h5>')).toBe(
      '<p><strong>太字</strong>と<em>斜体</em></p><p>次の段</p><h2>題</h2><h3>小さな題</h3>',
    );
    expect(sanitizeRichText('<p><span style="color:red"><font size="7">色</font></span><strike>消</strike><ins>足</ins><kbd>Esc</kbd><br/>次の行</p>')).toBe(
      '<p>色<s>消</s><u>足</u><code>Esc</code><br>次の行</p>',
    );
    expect(sanitizeRichText('<pre>const a = 1;\n  return a;</pre>')).toBe('<pre>const a = 1;\n  return a;</pre>');
  });

  it('引用の直下の文字は段落に入れる。コードの中は文字だけにし、改行と段の始まりを改行にして、前後の空の行を落とす', () => {
    expect(sanitizeRichText('<blockquote>引用</blockquote>')).toBe('<blockquote><p>引用</p></blockquote>');
    expect(sanitizeRichText('<blockquote>一<p>二</p>\n三<br>四</blockquote>')).toBe('<blockquote><p>一</p><p>二</p><p>\n三<br>四</p></blockquote>');
    expect(sanitizeRichText('<blockquote>\n  <p>段落</p>\n</blockquote>')).toBe('<blockquote><p>段落</p></blockquote>');
    expect(sanitizeRichText('<pre>a<br>b<br><br></pre>')).toBe('<pre>a\nb</pre>');
    expect(sanitizeRichText('<pre>\n\n  a\r\n  b\n\n</pre>')).toBe('<pre>  a\n  b</pre>');
    expect(sanitizeRichText('<pre><b>x</b> <a href="https://example.com">y</a> &lt;z&gt;</pre>')).toBe('<pre>x y &lt;z&gt;</pre>');
    expect(sanitizeRichText('<pre><div>a</div><div>b</div></pre><p>後</p>')).toBe('<pre>a\nb</pre><p>後</p>');
    expect(sanitizeRichText('<pre><code class="language-ts">const a = 1;</code></pre>')).toBe('<pre>const a = 1;</pre>');
    expect(sanitizeRichText('<pre><br></pre>')).toBe('');
    expect(sanitizeRichText('<pre>x<script>alert(1)</script>y')).toBe('<pre>xy</pre>');
    // 実体参照で書いた改行も、ブラウザは頭の改行として読み捨てる。同じに読む
    expect(sanitizeRichText('<pre>&#10;x&#xA;y&#13;&NewLine;</pre>')).toBe('<pre>x\ny</pre>');
  });

  it('属性を落とし、script と style は中身ごと落とす。画像と、イベントの属性も残らない', () => {
    expect(
      sanitizeRichText('<p onclick="alert(1)" style="color:red" class="x" id="y">文<script>alert(1)</script><style>p{}</style><img src=x onerror=alert(1)>字</p>'),
    ).toBe('<p>文字</p>');
    expect(sanitizeRichText('<p>前</p><SCRIPT type="text/javascript">alert(1)</SCRIPT ><p>後</p>')).toBe('<p>前</p><p>後</p>');
    // 落としたタグの前後の文字は、1 つの文字の節にまとめる
    expect(parseRichText('<p>文<span>字</span>列</p>')).toEqual([{ tag: 'p', children: ['文字列'] }]);
  });

  it('引用符で囲んだ属性の値の中の > では、タグを切らない。引用符が閉じないタグは、そこから後ろを読まない', () => {
    expect(sanitizeRichText('<p data-token="secret>shown">x</p>')).toBe('<p>x</p>');
    expect(sanitizeRichText('<img alt="1 > 0" src="x.png">text')).toBe('<p>text</p>');
    expect(sanitizeRichText("<p title='a>b' class=x>y</p>")).toBe('<p>y</p>');
    expect(sanitizeRichText('<a title=">" href=https://example.com/a>x</a>')).toBe('<p><a href="https://example.com/a">x</a></p>');
    expect(sanitizeRichText('<a data-x="href=javascript:alert(1)" href = "/ok">x</a>')).toBe('<p><a href="/ok">x</a></p>');
    // 引用符が値を囲むのは = の直後だけ。名前の中の引用符は、ただの文字
    expect(sanitizeRichText('<p ">a</p><p ">b</p>')).toBe('<p>a</p><p>b</p>');
    // 同じ名前の属性が重なったら、ブラウザと同じく最初のものを使う
    expect(sanitizeRichText('<a href="/first" href="javascript:alert(1)">x</a>')).toBe('<p><a href="/first">x</a></p>');
    expect(sanitizeRichText('<a href="javascript:alert(1)" href="/second">x</a>')).toBe('<p>x</p>');
    expect(sanitizeRichText('<p>前</p><a href="https://example.com/>後ろ</a><p>続き</p>')).toBe('<p>前</p>');
    expect(sanitizeRichText('<p>前</p><b title=">" 閉じない')).toBe('<p>前</p>');
  });

  it('リンク先の & " < > は実体参照にして書き出す。DOM が書き出したリンクを通しても、リンク先は変わらない', () => {
    expect(sanitizeRichText('<a href="https://example.com/?a>b">x</a>')).toBe('<p><a href="https://example.com/?a&gt;b">x</a></p>');
    expect(sanitizeRichText('<a href="/?a=1&b=2&amp;c=3&copy;">x</a>')).toBe('<p><a href="/?a=1&amp;b=2&amp;c=3&copy;">x</a></p>');
    // 端の空白は落とす。実体参照で書いた末尾の空白も（DOM が書き出すと、端の空白になる）
    expect(sanitizeRichText('<a href="  #top&#10; &Tab;&#x20;&nbsp;">x</a>')).toBe('<p><a href="#top">x</a></p>');
    expect(sanitizeRichText('<a href="/a&#32;b&amp;">x</a>')).toBe('<p><a href="/a&#32;b&amp;">x</a></p>');
    for (const url of ['https://example.com/?q=a>b', 'https://example.com/?a=1&b=2', 'https://example.com/"x"<y>', '/?x=&copy;&amp;']) {
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.textContent = 'リンク';
      const holder = document.createElement('div');
      holder.append(link);
      // DOM は、属性の値の中の > をそのまま書き出す
      const clean = sanitizeRichText(holder.innerHTML);
      holder.innerHTML = clean;
      expect(holder.querySelector('a')?.getAttribute('href'), clean).toBe(url);
      expect(holder.textContent, clean).toBe('リンク');
      expect(sanitizeRichText(holder.innerHTML), url).toBe(clean);
    }
  });

  it('閉じるタグを持たない要素や、自分で閉じる svg で、後ろの文は消えない。中身を落とす要素は、釣り合う閉じるタグまでを落とす', () => {
    expect(sanitizeRichText('<p>前</p><embed src="x"><p>後</p>')).toBe('<p>前</p><p>後</p>');
    expect(sanitizeRichText('<p>前</p><svg/><svg viewBox="0 0 1 1" /><math/><p>後</p>')).toBe('<p>前</p><p>後</p>');
    // 閉じるタグを省いた head と option
    expect(sanitizeRichText('<html><head><title>題</title><style>p{}</style><body><p>本文</p>')).toBe('<p>本文</p>');
    expect(sanitizeRichText('<select><option>甲<option>乙</select><datalist><option>丙</datalist><p>後</p>')).toBe('<p>後</p>');
    // script と style の中は、タグとして読まない（中の引用符や < に引きずられない）
    expect(sanitizeRichText(`<script>var s = "<b title='";</script><p>見える</p>`)).toBe('<p>見える</p>');
    expect(sanitizeRichText('<style>a::before { content: "<a href=\'" }</style><p>見える</p>')).toBe('<p>見える</p>');
    expect(sanitizeRichText('<script>a</scripty>b</script><p>見える</p>')).toBe('<p>見える</p>');
    // 入れ子と、値の中の閉じるタグ
    expect(sanitizeRichText('<svg><svg><text>内</text></svg><text>外</text></svg><p>後</p>')).toBe('<p>後</p>');
    expect(sanitizeRichText('<svg><circle r="1"/><svg/><text>図</text></svg><p>後</p>')).toBe('<p>後</p>');
    expect(sanitizeRichText('<button data-html="</button>">押す</button><p>後</p>')).toBe('<p>後</p>');
    // <button/> の「/」は読み捨てる（自分で閉じない）
    expect(sanitizeRichText('<button/>押す</button><p>後</p>')).toBe('<p>後</p>');
  });

  it('リンク先は http・https・mailto・tel と、/ か # で始まるものだけを残す。綴りを崩した javascript: は通さない', () => {
    expect(sanitizeRichText('<a href="https://example.com/?a=1&amp;b=2" target="_blank" onclick="x()">例</a>')).toBe('<p><a href="https://example.com/?a=1&amp;b=2">例</a></p>');
    for (const href of ['http://example.com', 'HTTPS://EXAMPLE.COM', 'mailto:a@example.com', 'tel:+81312345678', '/path?x=1', '#top', '//example.com/x']) {
      expect(sanitizeRichText(`<a href="${href}">x</a>`)).toBe(`<p><a href="${href}">x</a></p>`);
    }
    for (const href of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', '&#106;avascript:alert(1)', 'java\tscript:alert(1)', '\u0001javascript:alert(1)', 'vbscript:x', 'data:text/html,x', 'page.html', '']) {
      expect(sanitizeRichText(`<a href="${href}">x</a>`)).toBe('<p>x</p>');
    }
    expect(sanitizeRichText('<a>リンク先が無い</a>')).toBe('<p>リンク先が無い</p>');
    // 引用符はリンク先の中に閉じ込める。リンクの中のリンクは外側だけを残す
    expect(sanitizeRichText(`<a href='https://example.com/"x"'>q</a>`)).toBe('<p><a href="https://example.com/&quot;x&quot;">q</a></p>');
    expect(sanitizeRichText('<a href="https://a.example"><a href="https://b.example">x</a></a>')).toBe('<p><a href="https://a.example">x</a></p>');
  });

  it('いちばん外の文字は段落に入れ、段落の中に開いた段は外へ出す。閉じ忘れは閉じる', () => {
    expect(sanitizeRichText('文字だけ')).toBe('<p>文字だけ</p>');
    expect(sanitizeRichText('<p>一<p>二')).toBe('<p>一</p><p>二</p>');
    expect(sanitizeRichText('<p>外<blockquote>引用</blockquote>後</p>')).toBe('<p>外</p><blockquote><p>引用</p></blockquote><p>後</p>');
    expect(sanitizeRichText('<strong>閉じない')).toBe('<p><strong>閉じない</strong></p>');
    expect(sanitizeRichText('<div><div>入れ子の器</div></div>\n<div>次</div>')).toBe('<p>入れ子の器</p><p>次</p>');
    expect(sanitizeRichText('</p></strong>閉じるだけ')).toBe('<p>閉じるだけ</p>');
    // タグの間の空白は段にしないが、&nbsp; は文字として残す（文の途中から写した断片の、端の空白）
    expect(sanitizeRichText('<span>\u00a0</span>語<span>&nbsp;</span>')).toBe('<p>\u00a0語&nbsp;</p>');
    expect(sanitizeRichText('<p>一</p>\n\t <p>二</p>')).toBe('<p>一</p><p>二</p>');
  });

  it('箇条書きの外の項目は箇条書きに入れ、閉じ忘れた項目は閉じる。入れ子の箇条書きは残す', () => {
    expect(sanitizeRichText('<li>一</li><li>二</li>')).toBe('<ul><li>一</li><li>二</li></ul>');
    expect(sanitizeRichText('<ol><li>一<li>二</ol>')).toBe('<ol><li>一</li><li>二</li></ol>');
    expect(sanitizeRichText('<ul>\n  <li>親<ul><li>子</li></ul></li>\n</ul>')).toBe('<ul><li>親<ul><li>子</li></ul></li></ul>');
    expect(sanitizeRichText('<ul>裸<li>項目</li></ul>')).toBe('<ul><li>裸</li><li>項目</li></ul>');
    expect(sanitizeRichText('<blockquote><li>引用の中</li></blockquote>')).toBe('<blockquote><ul><li>引用の中</li></ul></blockquote>');
  });

  it('タグにならない < と & は文字として書き、形の合った実体参照はそのまま残す', () => {
    expect(sanitizeRichText('1 < 2 && 3 > 2 &amp; &copy; &#x3042; &bogus')).toBe('<p>1 &lt; 2 &amp;&amp; 3 &gt; 2 &amp; &copy; &#x3042; &amp;bogus</p>');
    expect(sanitizeRichText('a <3 b')).toBe('<p>a &lt;3 b</p>');
    expect(sanitizeRichText('閉じない <b')).toBe('<p>閉じない &lt;b</p>');
  });

  it('文字が 1 つも無ければ、空の文字列を返す', () => {
    for (const html of ['', '   \n', '<p><br></p>', '<p>&nbsp;</p><div> </div>', '<p><strong></strong></p>', '<ul><li><br></li></ul>', '<script>alert(1)</script>']) {
      expect(sanitizeRichText(html)).toBe('');
    }
    // 実体参照で書いた空白も、文字に数えない
    for (const html of ['<p>&#32;</p>', '<p>&#x00A0;&#160;</p>', '&Tab;&NewLine;', '<p>&#9;&#x20;&#xa0;</p>']) {
      expect(sanitizeRichText(html), html).toBe('');
    }
    expect(parseRichText('<p><br></p>')).toEqual([]);
    // 文字のある文書の中の空の行は残す
    expect(sanitizeRichText('<p>一</p><p><br></p><p>二</p>')).toBe('<p>一</p><p><br></p><p>二</p>');
  });

  it('tools を渡すと、使えない書式を落とす（飾りはタグだけ・見出しと引用とコードは段落・箇条書きは使える種類へ）', () => {
    const html = '<h2>題</h2><p><strong>太</strong><em>斜</em><u>下</u><a href="https://example.com">先</a></p><blockquote>引</blockquote><ul><li>一</li></ul><pre>code</pre>';
    expect(sanitizeRichText(html, { tools: ['bold', 'link', 'numberList'] })).toBe(
      '<p>題</p><p><strong>太</strong>斜下<a href="https://example.com">先</a></p><p>引</p><ol><li>一</li></ol><p>code</p>',
    );
    expect(sanitizeRichText(html, { tools: [] })).toBe('<p>題</p><p>太斜下先</p><p>引</p><p>一</p><p>code</p>');
    expect(sanitizeRichText(html, { tools: ['undo', 'redo', 'heading', 'quote', 'bulletList', 'codeBlock', 'italic', 'underline'] })).toBe(
      '<h2>題</h2><p>太<em>斜</em><u>下</u>先</p><blockquote><p>引</p></blockquote><ul><li>一</li></ul><pre>code</pre>',
    );
  });

  it('使えない種類の箇条書きは、入れ子ごと使える種類に読み替える。どちらも使えなければ項目を段落にし、後ろの文は混ぜない', () => {
    const nested = '<ul><li>親<ul><li>子</li></ul></li><li>次</li></ul>後ろ';
    expect(sanitizeRichText(nested, { tools: ['numberList'] })).toBe('<ol><li>親<ol><li>子</li></ol></li><li>次</li></ol><p>後ろ</p>');
    expect(sanitizeRichText('<ol><li>一</li></ol>後ろ', { tools: ['bulletList'] })).toBe('<ul><li>一</li></ul><p>後ろ</p>');
    expect(sanitizeRichText(nested, { tools: ['bold'] })).toBe('<p>親</p><p>子</p><p>次</p><p>後ろ</p>');
  });

  it('コメントと doctype を読み飛ばし、深すぎる入れ子は途中で止める', () => {
    expect(sanitizeRichText('<!-- c --><!doctype html><?xml version="1.0"?><p>文<!-- 途中 -->字</p>')).toBe('<p>文字</p>');
    expect(sanitizeRichText('<p>a</p><!-- 閉じない <b>x</b>')).toBe('<p>a</p>');
    // 入れ子は 24 段まで。補って開く段落も数えるので、引用は 23 段で止まる
    const deep = sanitizeRichText(`${'<blockquote>'.repeat(100)}底`);
    expect(deep.match(/<blockquote>/g)).toHaveLength(23);
    expect(deep).toContain('<blockquote><p>底</p></blockquote>');
  });

  it('深さの上限に当たる HTML も、中身を持つどの要素も 24 段を超えず、もう一度通して同じになる', () => {
    // 改行（br）は中身を持たないので、段に数えない
    const depthOf = (nodes: readonly RichTextNode[]): number =>
      Math.max(0, ...nodes.map((node) => (typeof node === 'string' || node.tag === 'br' ? 0 : 1 + depthOf(node.children))));
    for (const holder of ['<blockquote>', '<ul><li>', '<ol><li>', '<ul>', '<blockquote><ul><li>']) {
      for (const leaf of ['x', '<b>x', '<b><i><u>x', '<p>x', '<li>x', '<h2>x<br>y', '<pre>x', '<a href="/a">x', '<li><p><b>x', '<br>x']) {
        for (let depth = 18; depth <= 30; depth += 1) {
          const input = holder.repeat(depth) + leaf;
          const once = sanitizeRichText(input);
          expect(once, input).toContain('x');
          expect(depthOf(parseRichText(input)), input).toBeLessThanOrEqual(24);
          expect(sanitizeRichText(once), input).toBe(once);
        }
      }
    }
  });

  it('外から来る HTML を通した結果は、DOM で読み直しても決まった要素と安全なリンク先しか持たない', () => {
    for (const html of HOSTILE) {
      const clean = sanitizeRichText(html);
      const { body } = new DOMParser().parseFromString(clean, 'text/html');
      for (const element of body.querySelectorAll('*')) {
        expect(ALLOWED.has(element.tagName), `${html} → ${clean}`).toBe(true);
        const names = element.getAttributeNames();
        expect(names, `${html} → ${clean}`).toEqual(element.tagName === 'A' ? ['href'] : []);
        if (element.tagName === 'A') expect(element.getAttribute('href')).toMatch(/^(?:https?:\/\/|mailto:|tel:|\/|#)/i);
      }
      // 読み直しても形が変わらない（ブラウザの読み方の違いで、別の要素に化けない）。もう一度通しても同じ
      expect(body.innerHTML, html).toBe(clean);
      expect(sanitizeRichText(clean), html).toBe(clean);
    }
  });

  it('大きな入力と、閉じない < の並びでも、時間が入力の長さに比例する', () => {
    const started = performance.now();
    sanitizeRichText(`${'<'.repeat(200_000)}>`);
    sanitizeRichText('<a '.repeat(100_000));
    sanitizeRichText(`${'<b>'.repeat(50_000)}x${'</b>'.repeat(50_000)}`);
    sanitizeRichText('<p>段落</p>'.repeat(20_000));
    // 引用符で囲んだ値の並び・閉じない引用符・中身を落とす要素の並び・リンク先の末尾の空白
    sanitizeRichText(`<a${' x=">"'.repeat(50_000)} href="/a">x</a>`);
    sanitizeRichText('<a href="'.repeat(50_000));
    sanitizeRichText(`${'<svg>'.repeat(50_000)}x`);
    sanitizeRichText(`<script>${'</scrip>'.repeat(50_000)}`);
    sanitizeRichText(`<a href="/a${'&#32; '.repeat(50_000)}">x</a>`);
    sanitizeRichText(`<a href="/a${' '.repeat(200_000)}b">x</a>`);
    expect(performance.now() - started).toBeLessThan(2000);
  });

  it('linkHref は、入れたリンク先をリンクに書ける形にする。仕組みの名前を補い、使えないものは null', () => {
    for (const url of ['https://example.com/a?b=1#c', 'http://example.com', 'mailto:a@example.com', 'tel:+81312345678', '/path', '#top']) {
      expect(linkHref(`  ${url} `), url).toBe(url);
    }
    expect(linkHref('example.com/path')).toBe('https://example.com/path');
    expect(linkHref('localhost:3000/x')).toBe('https://localhost:3000/x');
    expect(linkHref('name@example.com')).toBe('mailto:name@example.com');
    for (const url of ['', '   ', 'javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,x', 'vbscript:x', 'ftp://example.com', 'two words']) {
      expect(linkHref(url), url).toBeNull();
    }
    // 通したリンク先は、無害化の関数も通る
    for (const url of ['example.com', 'name@example.com', 'localhost:3000']) {
      const href = linkHref(url) ?? '';
      expect(sanitizeRichText(`<a href="${href}">x</a>`)).toBe(`<p><a href="${href}">x</a></p>`);
    }
  });

  it('linkHref は、@ が 1 つで後ろに「.」を挟んだ名前だけをメールアドレスと読む。「.」や @ が並んだ長い入力にも、すぐ答える', () => {
    expect(linkHref('first.last@mail.example.co.jp')).toBe('mailto:first.last@mail.example.co.jp');
    for (const url of ['a@b', 'a@.com', 'a@b.', 'a@b@c.d', '@b.c', 'a@b.c/d']) {
      expect(linkHref(url), url).toBe(`https://${url}`);
    }
    const started = performance.now();
    linkHref(`x@${'.'.repeat(80_000)}@`);
    linkHref(`x@${'a.'.repeat(80_000)}@`);
    linkHref('@'.repeat(80_000));
    expect(performance.now() - started).toBeLessThan(500);
  });

  it('decodeRichText は、数値と名前つきの実体参照を文字に戻す。知らない名前と、文字にならない数値はそのまま残す', () => {
    expect(decodeRichText('A &amp; B &lt;c&gt; &quot;q&quot; &apos;s&apos; &nbsp;&#12354;&#x3044; &copy; &mdash; &bogus; &Copy; &#0; &#xD800;')).toBe(
      `A & B <c> "q" 's' ${String.fromCharCode(160)}あい © — &bogus; &Copy; &#0; &#xD800;`,
    );
  });

  it('decodeRichText は、HTML 4 の名前つきの実体参照を全部、ブラウザと同じ文字に戻す', () => {
    const names = HTML4_REFERENCES.split(' ');
    expect(names).toHaveLength(253);
    const probe = document.createElement('p');
    for (const name of names) {
      probe.innerHTML = `&${name};`;
      // DOM が 1 文字として読めた名前（つづりの誤りは、文字にならずに残る）を、同じ文字に戻す
      expect([...(probe.textContent ?? '')], name).toHaveLength(1);
      expect(decodeRichText(`&${name};`), name).toBe(probe.textContent);
    }
  });
});

/* -------------------------------------------------------------------------- */
/* 編集の欄の DOM の操作                                                      */
/* -------------------------------------------------------------------------- */

/** 欄の代わりの要素を置く。 */
function mount(html: string): HTMLElement {
  const root = document.createElement('div');
  root.contentEditable = 'true';
  root.innerHTML = html;
  document.body.append(root);
  return root;
}

/** その文字を持つ、最初の文字の並び。 */
function textOf(root: HTMLElement, text: string): Text {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if ((walker.currentNode as Text).data.includes(text)) return walker.currentNode as Text;
  }
  throw new Error(`文字が無い: ${text}`);
}

/** 選択を置く。終わりを省くと、畳んだ選択（キャレット）。 */
function select(start: Node, startOffset: number, end: Node = start, endOffset: number = startOffset): void {
  const range = document.createRange();
  range.setStart(start, startOffset);
  range.setEnd(end, endOffset);
  const selection = getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

/** 文字の中にキャレットを置く（その文字の offset 文字目）。 */
function caretIn(root: HTMLElement, text: string, offset = 0): void {
  const node = textOf(root, text);
  select(node, node.data.indexOf(text) + offset);
}

/** いまのキャレットの前後の文字（位置が保たれたかを見る）。 */
function around(): string {
  const selection = getSelection();
  const node = selection?.anchorNode;
  if (!selection || !node) return '(選択なし)';
  if (node.nodeType !== 3) return `<${node.nodeName.toLowerCase()}>@${String(selection.anchorOffset)}`;
  const { data } = node as Text;
  return `${data.slice(0, selection.anchorOffset)}|${data.slice(selection.anchorOffset)}`;
}

describe('リッチテキストの DOM の操作 / I-42', () => {
  afterEach(() => {
    document.body.replaceChildren();
    getSelection()?.removeAllRanges();
  });

  it('isCanonical は、決まった形の DOM だけを通す', () => {
    const ok = ['<p>a</p>', '<p><br></p>', '<h2>a <b>b</b> <a href="https://example.com/">c</a></h2><h3>d</h3>', '<ul><li>a<ul><li>b</li></ul></li></ul><ol><li><p>c</p></li></ol>', '<blockquote><p>a</p><ul><li>b</li></ul></blockquote>', '<pre>a\nb<br><br></pre>'];
    for (const html of ok) expect(isCanonical(mount(html)), html).toBe(true);
    const ng = [
      '',
      '文字だけ',
      '<p>a</p>文字',
      '<p>a</p><br>',
      '<div>a</div>',
      '<p><span>a</span></p>',
      '<p style="color: red">a</p>',
      '<p><b style="font-weight: normal">a</b></p>',
      '<h2><ul><li>a</li></ul></h2>',
      '<ul><p>a</p></ul>',
      '<ul>文字<li>a</li></ul>',
      '<blockquote>a</blockquote>',
      '<pre><b>a</b></pre>',
      '<p><a>a</a></p>',
      '<p><a href="https://example.com/" target="_blank">a</a></p>',
      '<p><img src="x"></p>',
    ];
    for (const html of ng) expect(isCanonical(mount(html)), html).toBe(false);
    // li は箇条書きの直下だけ
    const stray = mount('<p>a</p>');
    stray.append(document.createElement('li'));
    expect(isCanonical(stray)).toBe(false);
    // 段落の中の箇条書き（Chrome の insertUnorderedList が作る形。HTML としては読めないので、DOM で組む）
    const nested = mount('<p>a</p>');
    nested.firstElementChild?.append(document.createElement('ul'));
    nested.querySelector('ul')?.append(document.createElement('li'));
    expect(nested.innerHTML).toBe('<p>a<ul><li></li></ul></p>');
    expect(isCanonical(nested)).toBe(false);
  });

  it('選択を数えた位置で読み、DOM を書き直した後も同じ所へ戻せる', () => {
    const html = '<p>one <b>two</b></p><p><br></p><ul><li>three<br>four</li><li>five</li></ul><blockquote><p>six</p></blockquote><pre>seven</pre>';
    const root = mount(html);
    const spots: [string, number][] = [
      ['one', 0],
      ['one', 2],
      ['two', 3],
      ['three', 5],
      ['four', 0],
      ['five', 4],
      ['six', 1],
      ['seven', 5],
    ];
    const seen = new Set<number>();
    for (const [text, offset] of spots) {
      caretIn(root, text, offset);
      const span = readSelection(root);
      expect(span, text).not.toBeNull();
      if (!span) continue;
      seen.add(span.start);
      // 書き直す（文字の並びは作り直される）
      root.innerHTML = html;
      writeSelection(root, span);
      expect(getSelection()?.anchorNode, text).toBe(textOf(root, text));
      expect(getSelection()?.anchorOffset, text).toBe(textOf(root, text).data.indexOf(text) + offset);
    }
    // 段落の終わりと、次の段落の頭は、別の位置
    expect(seen.size).toBe(spots.length);

    // 空の段落の中と、幅のある選択
    const empty = root.querySelectorAll('p')[1] as HTMLElement;
    select(empty, 0);
    const inEmpty = readSelection(root);
    root.innerHTML = html;
    if (inEmpty) writeSelection(root, inEmpty);
    expect(getSelection()?.anchorNode).toBe(root.querySelectorAll('p')[1]);
    select(textOf(root, 'one'), 1, textOf(root, 'five'), 2);
    const wide = readSelection(root);
    root.innerHTML = html;
    if (wide) writeSelection(root, wide);
    expect(getSelection()?.toString().replace(/\s+/g, ' ')).toContain('ne two');
    expect(getSelection()?.getRangeAt(0).endContainer).toBe(textOf(root, 'five'));
    expect(getSelection()?.getRangeAt(0).endOffset).toBe(2);

    // 欄の外の選択は読まない
    const outside = document.createElement('p');
    outside.textContent = '外';
    document.body.append(outside);
    select(outside.firstChild as Text, 0);
    expect(readSelection(root)).toBeNull();
    expect(kindAt(root)).toBeNull();
    expect(setBlock(root, 'h2')).toBe(false);
    expect(root.innerHTML).toBe(html);
  });

  it('setBlock は行の種類を変え、もう一度で段落に戻す。文字の飾りとキャレットの位置は保つ', () => {
    const root = mount('<p>a <b>bold</b> <a href="https://example.com/">link</a></p><p>next</p>');
    const bold = root.querySelector('b');
    caretIn(root, 'bold', 2);
    expect(kindAt(root)).toBe('p');
    expect(setBlock(root, 'h2')).toBe(true);
    expect(root.innerHTML).toBe('<h2>a <b>bold</b> <a href="https://example.com/">link</a></h2><p>next</p>');
    // 中身は作り直さずに移す
    expect(root.querySelector('b')).toBe(bold);
    expect(around()).toBe('bo|ld');
    expect(kindAt(root)).toBe('h2');
    setBlock(root, 'h3');
    expect(root.innerHTML).toContain('<h3>a <b>bold</b>');
    setBlock(root, 'h3');
    expect(root.innerHTML).toBe('<p>a <b>bold</b> <a href="https://example.com/">link</a></p><p>next</p>');
    expect(around()).toBe('bo|ld');
    expect(isCanonical(root)).toBe(true);
  });

  it('選んだ段落を箇条書きにまとめ、1 項目だけを変えると箇条書きが前後に分かれる', () => {
    const root = mount('<p>one</p><p>two</p><p>three</p>');
    select(textOf(root, 'one'), 1, textOf(root, 'two'), 2);
    setBlock(root, 'ul');
    expect(root.innerHTML).toBe('<ul><li>one</li><li>two</li></ul><p>three</p>');
    expect(getSelection()?.toString()).toContain('ne');
    expect(getSelection()?.getRangeAt(0).endContainer).toBe(textOf(root, 'two'));
    expect(kindAt(root)).toBe('ul');

    // 続く段落を足すと、同じ箇条書きにつながる
    caretIn(root, 'three', 5);
    setBlock(root, 'ul');
    expect(root.innerHTML).toBe('<ul><li>one</li><li>two</li><li>three</li></ul>');
    expect(around()).toBe('three|');

    // 真ん中だけを見出しに
    caretIn(root, 'two');
    setBlock(root, 'h2');
    expect(root.innerHTML).toBe('<ul><li>one</li></ul><h2>two</h2><ul><li>three</li></ul>');
    // 番号つきに変えると、隣の箇条書きとは種類が違うので、つながらない
    setBlock(root, 'ol');
    expect(root.innerHTML).toBe('<ul><li>one</li></ul><ol><li>two</li></ol><ul><li>three</li></ul>');
    expect(kindAt(root)).toBe('ol');
    // 全部選んで箇条書きに → 1 つにまとまる。もう一度で段落に戻る
    select(root, 0, root, root.childNodes.length);
    setBlock(root, 'ul');
    expect(root.innerHTML).toBe('<ul><li>one</li><li>two</li><li>three</li></ul>');
    setBlock(root, 'ul');
    expect(root.innerHTML).toBe('<p>one</p><p>two</p><p>three</p>');
    expect(isCanonical(root)).toBe(true);
  });

  it('隣の箇条書きにつなぐとき、隣の中身（入れ子）はそのまま残す', () => {
    const root = mount('<ul><li>a<ul><li>nested</li></ul></li></ul><p>b</p><ul><li>c</li></ul>');
    caretIn(root, 'b', 1);
    setBlock(root, 'ul');
    expect(root.innerHTML).toBe('<ul><li>a<ul><li>nested</li></ul></li><li>b</li><li>c</li></ul>');
    expect(around()).toBe('b|');
  });

  it('行をまるごと選んで、終わりが次の行の頭にあるとき、次の行は変えない。空の段落も変えられる', () => {
    const root = mount('<p>one</p><p>two</p><p><br></p>');
    select(textOf(root, 'one'), 0, textOf(root, 'two'), 0);
    setBlock(root, 'h2');
    expect(root.innerHTML).toBe('<h2>one</h2><p>two</p><p><br></p>');

    const empty = root.querySelector('p:last-child') as HTMLElement;
    select(empty, 0);
    setBlock(root, 'ul');
    expect(root.innerHTML).toBe('<h2>one</h2><p>two</p><ul><li><br></li></ul>');
    expect(getSelection()?.anchorNode).toBe(root.querySelector('li'));
    expect(getSelection()?.anchorOffset).toBe(0);
    expect(leavesOnEnter(root)).toBe(true);
  });

  it('引用は段落をまとめて 1 つにし、中の 1 段だけを戻すと前後に分かれる', () => {
    const root = mount('<p>one</p><p>two</p><p>three</p>');
    select(textOf(root, 'one'), 0, textOf(root, 'three'), 5);
    setBlock(root, 'blockquote');
    expect(root.innerHTML).toBe('<blockquote><p>one</p><p>two</p><p>three</p></blockquote>');
    caretIn(root, 'two', 1);
    expect(kindAt(root)).toBe('blockquote');
    setBlock(root, 'blockquote');
    expect(root.innerHTML).toBe('<blockquote><p>one</p></blockquote><p>two</p><blockquote><p>three</p></blockquote>');
    expect(around()).toBe('t|wo');
    // 戻すと、前後の引用とつながる
    setBlock(root, 'blockquote');
    expect(root.innerHTML).toBe('<blockquote><p>one</p><p>two</p><p>three</p></blockquote>');
    expect(around()).toBe('t|wo');
    expect(isCanonical(root)).toBe(true);
  });

  it('コードにすると文字だけになり、行は改行でつながる。1 行だけを戻すとコードが前後に分かれる', () => {
    const root = mount('<p>const <b>a</b> = 1;<br>next();</p><p>return a;</p><p><br></p><p>end</p>');
    select(textOf(root, 'const'), 0, textOf(root, 'end'), 3);
    setBlock(root, 'pre');
    expect(root.innerHTML).toBe('<pre>const a = 1;\nnext();\nreturn a;\n\nend</pre>');
    expect(kindAt(root)).toBe('pre');
    expect(isCanonical(root)).toBe(true);

    caretIn(root, 'return', 6);
    setBlock(root, 'pre');
    expect(root.innerHTML).toBe('<pre>const a = 1;\nnext();</pre><p>return a;</p><pre>\nend</pre>');
    expect(around()).toBe('return| a;');
    // 戻すと、前後のコードと 1 つになる
    setBlock(root, 'pre');
    expect(root.innerHTML).toBe('<pre>const a = 1;\nnext();\nreturn a;\n\nend</pre>');
    expect(around().replace(/\n/g, '⏎')).toBe('const a = 1;⏎next();⏎return| a;⏎⏎end');

    // 末尾が空の行のコードは、キャレットを置くための改行を持つ
    const tail = mount('<pre>code</pre><p><br></p>');
    select(tail.lastChild as Node, 0);
    setBlock(tail, 'pre');
    expect(tail.innerHTML).toBe('<pre>code\n<br></pre>');
    expect(leavesOnEnter(tail)).toBe(true);
    const blank = mount('<p><br></p>');
    select(blank.firstChild as Node, 0);
    setBlock(blank, 'pre');
    expect(blank.innerHTML).toBe('<pre><br></pre>');
    expect(leavesOnEnter(blank)).toBe(true);
  });

  it('ブラウザが br で書いたコードも行として読む。末尾の br は行に数えない', () => {
    const root = mount('<pre>code<br>line2<br><br></pre>');
    const pre = root.firstChild as HTMLElement;
    caretIn(root, 'line2', 2);
    setBlock(root, 'h2');
    expect(root.innerHTML).toBe('<pre>code</pre><h2>line2</h2><pre><br></pre>');
    expect(around()).toBe('li|ne2');
    expect(pre.isConnected).toBe(false);
  });

  it('Enter で段落へ戻す所: 空の項目・引用の中の空の段落・コードの末尾の空の行', () => {
    const list = mount('<ul><li>a</li><li><br></li></ul>');
    select(list.querySelectorAll('li')[1] as HTMLElement, 0);
    expect(leavesOnEnter(list)).toBe(true);
    setBlock(list, 'p');
    expect(list.innerHTML).toBe('<ul><li>a</li></ul><p><br></p>');
    expect(getSelection()?.anchorNode).toBe(list.querySelector('p'));
    caretIn(list, 'a', 1);
    expect(leavesOnEnter(list)).toBe(false);

    const quote = mount('<blockquote><p>a</p><p><br></p><p>b</p></blockquote>');
    select(quote.querySelectorAll('p')[1] as HTMLElement, 0);
    expect(leavesOnEnter(quote)).toBe(true);
    setBlock(quote, 'p');
    expect(quote.innerHTML).toBe('<blockquote><p>a</p></blockquote><p><br></p><blockquote><p>b</p></blockquote>');

    // コード: 打った直後の Chrome の形（code<br><br> で、キャレットは 2 つの br の間）
    const code = mount('<pre>code<br><br></pre>');
    const pre = code.firstChild as HTMLElement;
    select(pre, 2);
    expect(leavesOnEnter(code)).toBe(true);
    setBlock(code, 'p');
    expect(code.innerHTML).toBe('<pre>code</pre><p><br></p>');
    expect(getSelection()?.anchorNode).toBe(code.querySelector('p'));

    // 行の途中・末尾の行に文字がある・途中の空の行では、ブラウザに任せる
    const middle = mount('<pre>a<br><br>b</pre>');
    const middlePre = middle.firstChild as HTMLElement;
    select(middlePre, 2);
    expect(leavesOnEnter(middle)).toBe(false);
    caretIn(middle, 'b', 1);
    expect(leavesOnEnter(middle)).toBe(false);
    const newline = mount('<pre>a\n</pre>');
    caretIn(newline, 'a', 2);
    expect(leavesOnEnter(newline)).toBe(true);
    caretIn(newline, 'a', 1);
    expect(leavesOnEnter(newline)).toBe(false);

    // 段落と見出し、幅のある選択では何もしない
    const plain = mount('<p><br></p><h2><br></h2><ul><li><br></li><li>x</li></ul>');
    select(plain.querySelector('p') as HTMLElement, 0);
    expect(leavesOnEnter(plain)).toBe(false);
    select(plain.querySelector('h2') as HTMLElement, 0);
    expect(leavesOnEnter(plain)).toBe(false);
    select(plain.querySelector('li') as HTMLElement, 0, textOf(plain, 'x'), 1);
    expect(leavesOnEnter(plain)).toBe(false);
  });

  it('Backspace で段落へ戻す所: 見出し・項目・引用・コードの頭', () => {
    const root = mount('<h2>head</h2><ul><li>one</li><li><b>two</b></li></ul><blockquote><p>quote</p></blockquote><pre>code\nline</pre><p>para</p>');
    for (const text of ['head', 'one', 'two', 'quote', 'code']) {
      caretIn(root, text, 0);
      expect(leavesOnBackspace(root), text).toBe(true);
      caretIn(root, text, 1);
      expect(leavesOnBackspace(root), `${text} の途中`).toBe(false);
    }
    // コードの 2 行目の頭と、段落の頭では、ブラウザに任せる（前の行とつながる）
    caretIn(root, 'line', 0);
    expect(leavesOnBackspace(root)).toBe(false);
    caretIn(root, 'para', 0);
    expect(leavesOnBackspace(root)).toBe(false);

    caretIn(root, 'two', 0);
    setBlock(root, 'p');
    expect(root.innerHTML).toContain('<ul><li>one</li></ul><p><b>two</b></p><blockquote>');
    caretIn(root, 'code', 0);
    setBlock(root, 'p');
    expect(root.innerHTML).toContain('<p>code</p><pre>line</pre>');
  });

  it('linkAt は、選択の始まりを含むリンクを返す', () => {
    const root = mount('<p>a <a href="https://example.com/">li<b>nk</b></a> b</p>');
    caretIn(root, 'nk', 1);
    expect(linkAt(root)?.getAttribute('href')).toBe('https://example.com/');
    caretIn(root, 'a ', 1);
    expect(linkAt(root)).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/* 編集の欄                                                                   */
/* -------------------------------------------------------------------------- */

/** jsdom に無い編集の命令。呼ばれ方だけを見る。 */
const exec = vi.fn<(command: string, showUi?: boolean, value?: string) => boolean>(() => true);
const commandState = vi.fn<(command: string) => boolean>(() => false);

/** 欄（名前は aria-label で付けたもの）。 */
const bodyOf = (name: string | RegExp = '本文'): HTMLElement => screen.getByRole('textbox', { name });
const tool = (name: string): HTMLElement => screen.getByRole('button', { name });

/** ブラウザが欄を書き換えた後の合図（input）を送る。 */
function typed(body: HTMLElement, html: string, inputType = 'insertText'): void {
  body.innerHTML = html;
  fireEvent.input(body, { inputType });
}

/** キャレットを置いて、選択が変わった合図を送る。 */
function caretAt(body: HTMLElement, text: string, offset = 0): void {
  caretIn(body, text, offset);
  fireEvent(document, new Event('selectionchange'));
}

/** ブラウザ自身の操作の前の合図。止められたら true。 */
function blocked(body: HTMLElement, inputType: string): boolean {
  return !fireEvent(body, new InputEvent('beforeinput', { inputType, bubbles: true, cancelable: true }));
}

describe('リッチテキストの欄 / I-42', () => {
  beforeEach(() => {
    exec.mockClear();
    commandState.mockReset().mockReturnValue(false);
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec });
    Object.defineProperty(document, 'queryCommandState', { configurable: true, value: commandState });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    getSelection()?.removeAllRanges();
  });

  it('textbox として名前・説明・必須・エラーを配線する。Field のラベルが名前になり、押すと欄にフォーカスが移る', () => {
    const { unmount } = render(
      <Modal.Field label="本文" help="1000 字まで" error="本文を入れてください" required>
        {(control) => <RichTextEditor {...control} />}
      </Modal.Field>,
    );
    const body = bodyOf(/本文/);
    expect(body).toHaveAttribute('aria-multiline', 'true');
    expect(body).toHaveAttribute('contenteditable', 'true');
    expect(body).toHaveAttribute('aria-required', 'true');
    expect(body).toHaveAttribute('aria-invalid', 'true');
    expect(body).toHaveAccessibleDescription(/1000 字まで/);
    expect(body).toHaveAccessibleDescription(/本文を入れてください/);
    expect(body.closest('.g-rich')).toHaveAttribute('data-invalid');
    const label = document.querySelector('label');
    expect(body.getAttribute('aria-labelledby')).toBe(label?.id);
    const focus = vi.spyOn(body, 'focus');
    if (label) fireEvent.click(label);
    expect(focus).toHaveBeenCalled();
    unmount();

    // Field の外では、aria-label か aria-labelledby で名前を付ける
    render(<RichTextEditor aria-label="コメント" id="comment" />);
    expect(bodyOf('コメント')).not.toHaveAttribute('aria-labelledby');
    expect(bodyOf('コメント')).not.toHaveAttribute('aria-invalid');
  });

  it('最初の値は決まった要素だけにして欄に入れる。空なら空の段落を持ち、placeholder を出す', () => {
    const { unmount } = render(
      <RichTextEditor aria-label="本文" defaultValue={'<p onclick="x()">本文<script>alert(1)</script></p><img src=x onerror=alert(1)><div><b>太字</b></div>'} placeholder="ここに書く" />,
    );
    expect(bodyOf().innerHTML).toBe('<p>本文</p><p><strong>太字</strong></p>');
    expect(bodyOf()).not.toHaveAttribute('data-empty');
    unmount();

    render(<RichTextEditor aria-label="本文" placeholder="ここに書く" rows={8} data-testid="editor" />);
    expect(bodyOf().innerHTML).toBe('<p><br></p>');
    expect(bodyOf()).toHaveAttribute('data-empty');
    expect(bodyOf()).toHaveAttribute('aria-placeholder', 'ここに書く');
    expect(bodyOf().style.getPropertyValue('--g-rich-rows')).toBe('8');
    // data-* は根に渡る
    expect(screen.getByTestId('editor')).toHaveClass('g-rich');
  });

  it('サーバーでも描ける。欄の中身は最初から HTML に入る', () => {
    const markup = renderToStaticMarkup(<RichTextEditor aria-label="本文" name="body" defaultValue="<p>本文<b>太字</b></p>" />);
    expect(markup).toContain('role="textbox"');
    expect(markup).toContain('contentEditable="true"');
    expect(markup).toContain('<p>本文<strong>太字</strong></p>');
    expect(markup).toContain('name="body" value="&lt;p&gt;本文&lt;strong&gt;太字&lt;/strong&gt;&lt;/p&gt;"');
  });

  it('打つと、整えた HTML を onValueChange に渡し、name があればフォームで送る', () => {
    const onValueChange = vi.fn();
    render(
      <form data-testid="form">
        <RichTextEditor aria-label="本文" name="body" onValueChange={onValueChange} />
      </form>,
    );
    const body = bodyOf();
    const form = screen.getByTestId('form') as HTMLFormElement;
    expect(new FormData(form).get('body')).toBe('');
    typed(body, '<p>こんにちは<b>太字</b><i>斜体</i></p>');
    expect(onValueChange).toHaveBeenLastCalledWith('<p>こんにちは<strong>太字</strong><em>斜体</em></p>');
    expect(new FormData(form).get('body')).toBe('<p>こんにちは<strong>太字</strong><em>斜体</em></p>');
    expect(body).not.toHaveAttribute('data-empty');
    // 欄の中は書き直さない（ブラウザが書いた b のまま。キャレットを動かさない）
    expect(body.innerHTML).toBe('<p>こんにちは<b>太字</b><i>斜体</i></p>');

    // 同じ値は 2 度知らせない。全部消すと空の文字列
    onValueChange.mockClear();
    fireEvent.input(body, { inputType: 'insertText' });
    expect(onValueChange).not.toHaveBeenCalled();
    typed(body, '<p><br></p>', 'deleteContentBackward');
    expect(onValueChange).toHaveBeenLastCalledWith('');
    expect(body).toHaveAttribute('data-empty');
  });

  it('形が崩れた DOM（根に直に置かれた文字・span・style）は、入力のたびに書き直す。変換の途中は触らない', () => {
    const onValueChange = vi.fn();
    render(<RichTextEditor aria-label="本文" onValueChange={onValueChange} />);
    const body = bodyOf();
    typed(body, '<p><span style="font-size: 20px">a</span></p><div>b</div>');
    expect(body.innerHTML).toBe('<p>a</p><p>b</p>');
    expect(onValueChange).toHaveBeenLastCalledWith('<p>a</p><p>b</p>');

    // IME で変換している間は、DOM を書き直さない（知らせる値は整える）
    fireEvent.compositionStart(body);
    typed(body, 'にほんご', 'insertCompositionText');
    expect(body.innerHTML).toBe('にほんご');
    expect(onValueChange).toHaveBeenLastCalledWith('<p>にほんご</p>');
    fireEvent.compositionEnd(body);
    expect(body.innerHTML).toBe('<p>にほんご</p>');

    // 全部消して空になっても、空の段落を持つ
    typed(body, '', 'deleteContentBackward');
    expect(body.innerHTML).toBe('<p><br></p>');
    expect(onValueChange).toHaveBeenLastCalledWith('');
  });

  it('制御: 外から value が変わると書き直し、自分が知らせた値が戻ってきただけなら触らない', () => {
    function Controlled(): React.ReactNode {
      const [value, setValue] = useState('<p>最初</p>');
      return (
        <>
          <RichTextEditor aria-label="本文" value={value} onValueChange={setValue} />
          <button type="button" onClick={() => setValue('<h2>外から</h2><script>alert(1)</script>')}>
            差し替える
          </button>
          <output>{value}</output>
        </>
      );
    }
    render(<Controlled />);
    const body = bodyOf();
    expect(body.innerHTML).toBe('<p>最初</p>');
    typed(body, '<p>最初の<b>文</b></p>');
    const paragraph = body.firstChild;
    expect(screen.getByRole('status')).toHaveTextContent('<p>最初の<strong>文</strong></p>');
    // 欄の節はそのまま（書き直されていない）
    expect(body.firstChild).toBe(paragraph);
    expect(body.innerHTML).toBe('<p>最初の<b>文</b></p>');

    fireEvent.click(screen.getByRole('button', { name: '差し替える' }));
    expect(body.innerHTML).toBe('<h2>外から</h2>');
    // 差し替えた後は、元に戻す先が無い
    expect(tool('元に戻す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('ツールバーは道具を 3 つのまとまりで並べ、tools で絞れる。使えない書式は value で渡しても残らない', () => {
    const { unmount } = render(<RichTextEditor aria-label="本文" />);
    const toolbar = screen.getByRole('toolbar', { name: '書式' });
    expect(within(toolbar).getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual(['文字の書式', '段落の書式', '取り消しとやり直し']);
    expect(within(toolbar).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      '太字',
      '斜体',
      '下線',
      '取り消し線',
      'リンク',
      '見出し',
      '小見出し',
      '箇条書き',
      '番号つきの箇条書き',
      '引用',
      'コード',
      '元に戻す',
      'やり直す',
    ]);
    // 押してもフォーカスを欄から動かさない（mousedown を止める）
    expect(fireEvent.mouseDown(tool('太字'))).toBe(false);
    unmount();

    render(
      <GassanProvider labels={englishLabels}>
        <RichTextEditor aria-label="本文" tools={['bold', 'link', 'bulletList']} defaultValue="<h2>題</h2><p><b>太</b><i>斜</i></p><ol><li>一</li></ol>" />
      </GassanProvider>,
    );
    expect(within(screen.getByRole('toolbar', { name: 'Formatting' })).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Bold', 'Link', 'Bulleted list']);
    expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual(['Text formatting', 'Paragraph formatting']);
    expect(bodyOf().innerHTML).toBe('<p>題</p><p><strong>太</strong>斜</p><ul><li>一</li></ul>');
  });

  it('段の道具は行の種類を変え、押された状態を aria-pressed で伝える。もう一度押すと段落に戻る', () => {
    const onValueChange = vi.fn();
    render(<RichTextEditor aria-label="本文" defaultValue="<p>one</p><p>two</p>" onValueChange={onValueChange} />);
    const body = bodyOf();
    caretAt(body, 'one', 1);
    expect(tool('見出し')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(tool('見出し'));
    expect(body.innerHTML).toBe('<h2>one</h2><p>two</p>');
    expect(onValueChange).toHaveBeenLastCalledWith('<h2>one</h2><p>two</p>');
    expect(tool('見出し')).toHaveAttribute('aria-pressed', 'true');
    expect(around()).toBe('o|ne');

    fireEvent.click(tool('箇条書き'));
    expect(body.innerHTML).toBe('<ul><li>one</li></ul><p>two</p>');
    expect(tool('見出し')).toHaveAttribute('aria-pressed', 'false');
    expect(tool('箇条書き')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(tool('箇条書き'));
    expect(body.innerHTML).toBe('<p>one</p><p>two</p>');
    expect(tool('箇条書き')).toHaveAttribute('aria-pressed', 'false');

    for (const [name, html] of [
      ['小見出し', '<h3>one</h3><p>two</p>'],
      ['番号つきの箇条書き', '<ol><li>one</li></ol><p>two</p>'],
      ['引用', '<blockquote><p>one</p></blockquote><p>two</p>'],
      ['コード', '<pre>one</pre><p>two</p>'],
    ] as const) {
      fireEvent.click(tool(name));
      expect(body.innerHTML, name).toBe(html);
      expect(onValueChange, name).toHaveBeenLastCalledWith(html);
      expect(tool(name), name).toHaveAttribute('aria-pressed', 'true');
    }
    // 段の種類は execCommand に任せない（呼ぶのは、フォーカスしたときの「Enter で段落を作る」設定だけ）
    expect(exec.mock.calls.map(([command]) => command)).toEqual(['defaultParagraphSeparator']);
    expect(exec).toHaveBeenCalledWith('defaultParagraphSeparator', false, 'p');
  });

  it('文字の飾りは execCommand に渡す。コードの中では、文字の飾りとリンクは使えない', () => {
    render(<RichTextEditor aria-label="本文" defaultValue="<p>one</p><pre>code</pre>" />);
    const body = bodyOf();
    caretAt(body, 'one', 1);
    commandState.mockImplementation((command) => command === 'bold');
    fireEvent.click(tool('太字'));
    expect(exec).toHaveBeenLastCalledWith('bold');
    expect(tool('太字')).toHaveAttribute('aria-pressed', 'true');
    expect(tool('斜体')).toHaveAttribute('aria-pressed', 'false');
    for (const [name, command] of [
      ['斜体', 'italic'],
      ['下線', 'underline'],
      ['取り消し線', 'strikeThrough'],
    ] as const) {
      fireEvent.click(tool(name));
      expect(exec).toHaveBeenLastCalledWith(command);
    }

    exec.mockClear();
    caretAt(body, 'code', 2);
    expect(tool('コード')).toHaveAttribute('aria-pressed', 'true');
    for (const name of ['太字', '斜体', '下線', '取り消し線', 'リンク']) {
      expect(tool(name), name).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(tool(name));
    }
    expect(tool('見出し')).not.toHaveAttribute('aria-disabled');
    expect(exec).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    // コードの中では、太字にしていても押された状態にしない
    expect(tool('太字')).toHaveAttribute('aria-pressed', 'false');
  });

  it('リンク: 選んだ文字に付ける。仕組みの名前が無ければ https:// を補い、使えないリンク先はエラーにする', () => {
    render(<RichTextEditor aria-label="本文" defaultValue="<p>click here</p>" />);
    const body = bodyOf();
    const text = textOf(body, 'click');
    select(text, 0, text, 5);
    fireEvent(document, new Event('selectionchange'));
    expect(tool('リンク')).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(tool('リンク'));
    expect(tool('リンク')).toHaveAttribute('aria-expanded', 'true');
    const dialog = screen.getByRole('dialog', { name: 'リンク' });
    const url = within(dialog).getByRole('textbox', { name: 'リンク先' });
    expect(url).toHaveFocus();
    expect(url).toHaveValue('');
    // 新しく付けるときは「外す」を出さない
    expect(within(dialog).queryByRole('button', { name: 'リンクを外す' })).toBeNull();

    fireEvent.change(url, { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '適用' }));
    expect(url).toHaveAccessibleDescription('http・https・mailto・tel のリンク先を入れてください');
    expect(url).toHaveAttribute('aria-invalid', 'true');
    expect(exec).not.toHaveBeenCalledWith('createLink', expect.anything(), expect.anything());

    // 打ち直すとエラーは消える。Enter で適用し、外側のフォームは送らない
    fireEvent.change(url, { target: { value: 'example.com/path' } });
    expect(url).not.toHaveAttribute('aria-invalid');
    expect(fireEvent.keyDown(url, { key: 'Enter' })).toBe(false);
    expect(exec).toHaveBeenLastCalledWith('createLink', false, 'https://example.com/path');
    expect(screen.queryByRole('dialog')).toBeNull();
    // 選択は、窓を開く前の所へ戻す
    expect(getSelection()?.toString()).toBe('click');
  });

  it('リンク: キャレットがリンクの中なら付け替え・外すができ、選んでいなければリンク先を文字にして入れる。Esc は窓だけを閉じる', () => {
    const onValueChange = vi.fn();
    render(<RichTextEditor aria-label="本文" defaultValue='<p>see <a href="https://a.example/">the link</a> now</p>' onValueChange={onValueChange} />);
    const body = bodyOf();
    caretAt(body, 'the link', 4);
    fireEvent.click(tool('リンク'));
    const url = (): HTMLElement => within(screen.getByRole('dialog')).getByRole('textbox', { name: 'リンク先' });
    expect(url()).toHaveValue('https://a.example/');
    fireEvent.change(url(), { target: { value: 'mail@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: '適用' }));
    expect(body.innerHTML).toBe('<p>see <a href="mailto:mail@example.com">the link</a> now</p>');
    expect(onValueChange).toHaveBeenLastCalledWith('<p>see <a href="mailto:mail@example.com">the link</a> now</p>');
    expect(around()).toBe('the |link');

    // Esc は窓だけを閉じ、欄は変えない
    fireEvent.click(tool('リンク'));
    expect(fireEvent.keyDown(url(), { key: 'Escape' })).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(body.innerHTML).toContain('mailto:mail@example.com');

    fireEvent.click(tool('リンク'));
    fireEvent.click(screen.getByRole('button', { name: 'リンクを外す' }));
    expect(body.innerHTML).toBe('<p>see the link now</p>');
    expect(onValueChange).toHaveBeenLastCalledWith('<p>see the link now</p>');
    expect(around()).toBe('see the |link now');

    // リンクの外で、選んでいないとき
    exec.mockClear();
    fireEvent.click(tool('リンク'));
    fireEvent.change(url(), { target: { value: 'https://example.com/?a=1&b="2"' } });
    fireEvent.click(screen.getByRole('button', { name: '適用' }));
    expect(exec).toHaveBeenLastCalledWith('insertHTML', false, '<a href="https://example.com/?a=1&amp;b=&quot;2&quot;">https://example.com/?a=1&amp;b="2"</a>');
  });

  it('貼り付け: HTML は無害化してから入れ、文字だけならそのまま入れる。コードの中では文字として入れる', () => {
    render(<RichTextEditor aria-label="本文" defaultValue="<p>one</p><pre>code</pre>" tools={['bold', 'codeBlock']} />);
    const body = bodyOf();
    caretAt(body, 'one', 3);
    const paste = (data: Record<string, string>): boolean => fireEvent.paste(body, { clipboardData: { getData: (type: string) => data[type] ?? '' } });
    // ブラウザの貼り付けは止め、自分で入れる
    expect(paste({ 'text/html': '<meta charset="utf-8"><p onclick="x()">a<script>x()</script><b>b</b><i>c</i></p><img src=x onerror=alert(1)>', 'text/plain': 'abc' })).toBe(false);
    expect(exec).toHaveBeenLastCalledWith('insertHTML', false, '<p>a<strong>b</strong>c</p>');
    paste({ 'text/plain': '文字だけ\n2 行目' });
    expect(exec).toHaveBeenLastCalledWith('insertText', false, '文字だけ\n2 行目');
    // 中身の無い HTML（画像だけ）は、文字として入れる
    paste({ 'text/html': '<img src="x">', 'text/plain': '' });
    expect(exec).toHaveBeenLastCalledWith('insertText', false, '');

    // 文の途中から写した断片の、端の空白は &nbsp; にして入れる（段の端の空白は、ブラウザが読み捨てる）
    paste({ 'text/html': ' and <b>bold</b> \n', 'text/plain': ' and bold ' });
    expect(exec).toHaveBeenLastCalledWith('insertHTML', false, '<p>&nbsp;and <strong>bold</strong>&nbsp;</p>');
    // Chrome が写すときに端へ書く &nbsp;（文字そのもの）も、捨てない
    paste({ 'text/html': '<span><span>\u00a0</span>and</span><b>bold</b>', 'text/plain': ' andbold' });
    expect(exec).toHaveBeenLastCalledWith('insertHTML', false, '<p>\u00a0and<strong>bold</strong></p>');

    caretAt(body, 'code', 4);
    paste({ 'text/html': '<p><b>太字</b></p>', 'text/plain': '太字' });
    expect(exec).toHaveBeenLastCalledWith('insertText', false, '太字');
  });

  it('元に戻す・やり直す: 続けて打った文字は 1 回にまとめ、道具と ⌘Z / ⌘⇧Z / Ctrl+Y で動く', () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000);
    const onValueChange = vi.fn();
    render(<RichTextEditor aria-label="本文" defaultValue="<p>a</p>" onValueChange={onValueChange} />);
    const body = bodyOf();
    expect(tool('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(tool('やり直す')).toHaveAttribute('aria-disabled', 'true');

    typed(body, '<p>ab</p>');
    now.mockReturnValue(1_300);
    typed(body, '<p>abc</p>');
    // 間を空けて打つと、別の 1 回になる
    now.mockReturnValue(5_000);
    typed(body, '<p>abcd</p>');
    expect(tool('元に戻す')).not.toHaveAttribute('aria-disabled');

    expect(fireEvent.keyDown(body, { key: 'z', metaKey: true })).toBe(false);
    expect(body.innerHTML).toBe('<p>abc</p>');
    expect(onValueChange).toHaveBeenLastCalledWith('<p>abc</p>');
    fireEvent.click(tool('元に戻す'));
    expect(body.innerHTML).toBe('<p>a</p>');
    expect(tool('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(tool('やり直す')).not.toHaveAttribute('aria-disabled');
    // これより前は無い
    fireEvent.keyDown(body, { key: 'z', ctrlKey: true });
    expect(body.innerHTML).toBe('<p>a</p>');

    fireEvent.keyDown(body, { key: 'z', metaKey: true, shiftKey: true });
    expect(body.innerHTML).toBe('<p>abc</p>');
    fireEvent.keyDown(body, { key: 'y', ctrlKey: true });
    expect(body.innerHTML).toBe('<p>abcd</p>');
    expect(tool('やり直す')).toHaveAttribute('aria-disabled', 'true');

    // ブラウザ自身の「元に戻す」（メニューなど）は止めて、自前のものに差し替える
    expect(blocked(body, 'historyUndo')).toBe(true);
    expect(body.innerHTML).toBe('<p>abc</p>');
    expect(blocked(body, 'historyRedo')).toBe(true);
    expect(body.innerHTML).toBe('<p>abcd</p>');

    // 戻してから変えると、やり直す先は消える。道具での変更も 1 回として覚える
    fireEvent.click(tool('元に戻す'));
    caretAt(body, 'abc', 1);
    fireEvent.click(tool('見出し'));
    expect(body.innerHTML).toBe('<h2>abc</h2>');
    expect(tool('やり直す')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(tool('元に戻す'));
    expect(body.innerHTML).toBe('<p>abc</p>');
    // キャレットも、覚えた所へ戻す
    expect(around()).toBe('a|bc');
  });

  it('ブラウザ自身の書式の操作は、道具にあるものだけを通す。掴んで動かす操作と、ブラウザの箇条書きは通さない', () => {
    const { unmount } = render(<RichTextEditor aria-label="本文" defaultValue="<p>one</p><pre>code</pre>" />);
    const body = bodyOf();
    caretAt(body, 'one', 1);
    for (const type of ['formatBold', 'formatItalic', 'formatUnderline', 'formatStrikeThrough', 'insertText', 'insertParagraph', 'deleteContentBackward', 'insertReplacementText']) {
      expect(blocked(body, type), type).toBe(false);
    }
    for (const type of ['formatIndent', 'formatOutdent', 'formatFontColor', 'formatJustifyCenter', 'insertFromDrop', 'deleteByDrag', 'insertOrderedList', 'insertUnorderedList', 'insertHorizontalRule', 'insertLink']) {
      expect(blocked(body, type), type).toBe(true);
    }
    // コードの中では、文字の飾りを通さない
    caretAt(body, 'code', 1);
    expect(blocked(body, 'formatBold')).toBe(true);
    unmount();

    render(<RichTextEditor aria-label="本文" defaultValue="<p>one</p>" tools={['italic']} />);
    caretAt(bodyOf(), 'one', 1);
    expect(blocked(bodyOf(), 'formatBold')).toBe(true);
    expect(blocked(bodyOf(), 'formatItalic')).toBe(false);
  });

  it('Enter と Backspace で段落へ戻す: 空の項目・引用の空の段落・コードの末尾の空の行・行の頭。変換の途中の Enter は触らない', () => {
    const onValueChange = vi.fn();
    render(<RichTextEditor aria-label="本文" defaultValue="<h2>head</h2><ul><li>a</li><li><br></li></ul><p>para</p>" onValueChange={onValueChange} />);
    const body = bodyOf();
    const item = body.querySelectorAll('li')[1] as HTMLElement;
    select(item, 0);
    // 変換を確定する Enter と、Shift+Enter（行の中の改行）は、ブラウザに任せる
    expect(fireEvent.keyDown(body, { key: 'Enter', isComposing: true })).toBe(true);
    expect(fireEvent.keyDown(body, { key: 'Enter', keyCode: 229 })).toBe(true);
    expect(fireEvent.keyDown(body, { key: 'Enter', shiftKey: true })).toBe(true);
    expect(body.querySelectorAll('li')).toHaveLength(2);

    expect(fireEvent.keyDown(body, { key: 'Enter' })).toBe(false);
    expect(body.innerHTML).toBe('<h2>head</h2><ul><li>a</li></ul><p><br></p><p>para</p>');
    expect(onValueChange).toHaveBeenLastCalledWith('<h2>head</h2><ul><li>a</li></ul><p><br></p><p>para</p>');

    // 段落の中の Enter と、行の途中の Backspace は、ブラウザに任せる
    caretIn(body, 'para', 2);
    expect(fireEvent.keyDown(body, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(body, { key: 'Backspace' })).toBe(true);
    caretIn(body, 'head', 2);
    expect(fireEvent.keyDown(body, { key: 'Backspace' })).toBe(true);

    caretIn(body, 'head', 0);
    expect(fireEvent.keyDown(body, { key: 'Backspace' })).toBe(false);
    expect(body.innerHTML).toBe('<p>head</p><ul><li>a</li></ul><p><br></p><p>para</p>');
    // キャレットは段落の頭のまま
    expect(around()).toBe('<p>@0');
    expect(getSelection()?.anchorNode).toBe(body.firstChild);
    // 1 回の「元に戻す」で戻る
    fireEvent.keyDown(body, { key: 'z', metaKey: true });
    expect(body.innerHTML).toBe('<h2>head</h2><ul><li>a</li></ul><p><br></p><p>para</p>');
  });

  it('⌘K / Ctrl+K でリンクの窓を開く。link が道具に無ければ開かない', () => {
    const { unmount } = render(<RichTextEditor aria-label="本文" defaultValue="<p>one</p>" />);
    caretAt(bodyOf(), 'one', 1);
    expect(fireEvent.keyDown(bodyOf(), { key: 'k', metaKey: true })).toBe(false);
    expect(screen.getByRole('dialog', { name: 'リンク' })).toBeInTheDocument();
    unmount();

    render(<RichTextEditor aria-label="本文" defaultValue="<p>one</p>" tools={['bold']} />);
    caretAt(bodyOf(), 'one', 1);
    expect(fireEvent.keyDown(bodyOf(), { key: 'k', ctrlKey: true })).toBe(true);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('disabled: 欄は編集できず、道具も押せない。フォームにも送らない', () => {
    render(
      <form data-testid="form">
        <RichTextEditor aria-label="本文" name="body" defaultValue="<p>one</p>" disabled />
      </form>,
    );
    const body = bodyOf();
    expect(body).toHaveAttribute('contenteditable', 'false');
    expect(body).toHaveAttribute('aria-disabled', 'true');
    expect(body.closest('.g-rich')).toHaveAttribute('data-disabled');
    for (const button of within(screen.getByRole('toolbar')).getAllByRole('button')) expect(button).toBeDisabled();
    expect(new FormData(screen.getByTestId('form') as HTMLFormElement).has('body')).toBe(false);
  });
});

/* -------------------------------------------------------------------------- */
/* 表示                                                                       */
/* -------------------------------------------------------------------------- */

describe('リッチテキストの表示 / I-43', () => {
  it('決まった要素だけを React の要素として描く。script・イベントの属性・javascript: のリンク先は描かない', () => {
    const { container } = render(
      <RichTextContent
        data-testid="content"
        className="post"
        html={
          '<h1 onclick="x()">Title</h1><p style="color:red">Text <b>bold</b> <a href="https://example.com/?a=1&amp;b=2" target="_blank">ok</a> <a href="javascript:alert(1)">ng</a><br>R&amp;D &lt;b&gt; caf&#xE9;</p>' +
          '<script>alert(1)</script><img src=x onerror=alert(1)><ul><li>one</li><li>two</li></ul><blockquote>quote</blockquote><pre>a &lt; b\n  c</pre>'
        }
      />,
    );
    const root = screen.getByTestId('content');
    expect(root).toHaveClass('g-rich-text', 'post');
    expect(root.innerHTML).toBe(
      '<h2>Title</h2><p>Text <strong>bold</strong> <a href="https://example.com/?a=1&amp;b=2">ok</a> ng<br>R&amp;D &lt;b&gt; café</p>' +
        '<ul><li>one</li><li>two</li></ul><blockquote><p>quote</p></blockquote><pre>a &lt; b\n  c</pre>',
    );
    expect(container.querySelector('script, img, [onclick], [style], [target]')).toBeNull();
    expect(screen.getByRole('link', { name: 'ok' })).toHaveAttribute('href', 'https://example.com/?a=1&b=2');
  });

  it('子が十数万ある要素も描ける', () => {
    const html = renderToStaticMarkup(<RichTextContent html={`<p>${'x<br>'.repeat(100_000)}</p>`} />);
    expect(html.match(/<br\/>/g)).toHaveLength(100_000);
  });

  it('名前つきの実体参照は、ブラウザが HTML として読むのと同じ文字で描く', () => {
    const html = '<p>A &mdash; B &copy; 2026 &hellip; &yen;100 &rarr; &hearts; &bogus; &amp;amp;</p>';
    render(<RichTextContent data-testid="content" html={html} />);
    const browser = document.createElement('div');
    browser.innerHTML = sanitizeRichText(html);
    expect(screen.getByTestId('content').textContent).toBe('A — B © 2026 … ¥100 → ♥ &bogus; &amp;');
    expect(screen.getByTestId('content').textContent).toBe(browser.textContent);
  });

  it('文字は文節で折れるようにし、コードの中はそのままにする', () => {
    render(<RichTextContent data-testid="content" html="<p>折り返しの位置を文節の切れ目にそろえます。</p><pre>折り返しの位置を文節の切れ目にそろえます。</pre>" />);
    const root = screen.getByTestId('content');
    expect(root.querySelector('p .g-phrase')).not.toBeNull();
    expect(root.querySelectorAll('p wbr').length).toBeGreaterThan(0);
    expect(root.querySelector('pre')?.innerHTML).toBe('折り返しの位置を文節の切れ目にそろえます。');
    // 文字そのものは変えない
    expect(root.querySelector('p')).toHaveTextContent('折り返しの位置を文節の切れ目にそろえます。');
  });

  it('tools で書式を絞れる。空の HTML は中身の無い器だけを描き、サーバーでも同じ HTML になる', () => {
    const html = '<h2>Title</h2><p><b>bold</b> <i>italic</i></p><ol><li>one</li></ol>';
    const { container, unmount } = render(<RichTextContent html={html} tools={['bold', 'bulletList']} />);
    expect(container.firstElementChild?.innerHTML).toBe('<p>Title</p><p><strong>bold</strong> italic</p><ul><li>one</li></ul>');
    unmount();
    expect(renderToStaticMarkup(<RichTextContent html={html} />)).toBe(
      '<div class="g-rich-text"><h2>Title</h2><p><strong>bold</strong> <em>italic</em></p><ol><li>one</li></ol></div>',
    );
    expect(renderToStaticMarkup(<RichTextContent html="<p><br></p><script>x()</script>" />)).toBe('<div class="g-rich-text"></div>');
  });
});
