/**
 * 署名の欄（U-80 SignaturePad・signatureSvg）。
 *
 * 値の形（枠に対する割合の線）・引く操作・キーでの書き方・戻す・消す・描き出し（SVG）を見る。
 * 実際の指やペンでの書き心地は、実機で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { GassanProvider, SignaturePad, englishLabels, signatureSvg, type SignatureStroke } from '../src';

const css = readFileSync('src/styles.css', 'utf8');

const stage = (): HTMLElement => document.querySelector('.g-sign-stage') as HTMLElement;
const surface = (): HTMLElement => screen.getByRole('button', { name: '署名を書く面' });
const paths = (): string[] => [...document.querySelectorAll('.g-sign-ink path')].map((path) => path.getAttribute('d') ?? '');
const status = (): string => document.querySelector('.g-sign [role="status"]')?.textContent ?? '';

/** 枠を、左上が (0, 0) の 300 × 100 にする（jsdom は大きさを持たない）。 */
function size(width = 300, height = 100): void {
  stage().getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: width, bottom: height, width, height, toJSON: () => ({}) });
}
function drag(points: readonly (readonly [number, number])[], pointerId = 1): void {
  const [first, ...rest] = points;
  if (!first) return;
  fireEvent.pointerDown(surface(), { pointerId, button: 0, clientX: first[0], clientY: first[1] });
  for (const [x, y] of rest) fireEvent.pointerMove(surface(), { pointerId, clientX: x, clientY: y });
  fireEvent.pointerUp(surface(), { pointerId });
}
/** キーボードで押したときの click（detail が 0）。 */
const press = (): boolean => fireEvent.click(surface(), { detail: 0 });

describe('署名の描き出し / U-80', () => {
  it('U-80 signatureSvg は、1 枚の SVG の文字列を返す（透明の地に黒い線。幅と比から大きさが決まる）', () => {
    const strokes: SignatureStroke[] = [
      [
        [0.1, 0.5],
        [0.5, 0.5],
      ],
    ];
    expect(signatureSvg(strokes)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="200" viewBox="0 0 300 100" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M30 50L90 50L150 50"/></svg>',
    );
    expect(signatureSvg(strokes, { width: 400, aspectRatio: 2 })).toContain('width="400" height="200" viewBox="0 0 200 100"');
    expect(signatureSvg(strokes, { width: 400, aspectRatio: 2 })).toContain('<path d="M20 50L60 50L100 50"/>');
    // 空の署名は、線の無い絵
    expect(signatureSvg([])).toMatch(/stroke-linejoin="round"><\/svg>$/);
  });

  it('U-80 線は、点の間を、中点を通る曲線でつなぐ。1 点だけの線は、点になる（長さ 0 の線）', () => {
    const svg = signatureSvg([
      [
        [0, 0],
        [0.2, 0.4],
        [0.4, 0],
        [0.6, 0.4],
      ],
      [[0.5, 0.5]],
    ]);
    // 初めの中点まで直線、間は「点を制御点に、次の中点まで」、終わりの点まで直線
    expect(svg).toContain('<path d="M0 0L30 20Q60 40 90 20Q120 0 150 20L180 40"/>');
    expect(svg).toContain('<path d="M150 50h0"/>');
    // 点の無い線は、描かない
    expect(signatureSvg([[]])).not.toContain('<path');
  });

  it('U-80 色を渡せて、属性を壊す字は置き換える', () => {
    expect(signatureSvg([], { color: '#1a2b3c' })).toContain('stroke="#1a2b3c"');
    expect(signatureSvg([], { color: '"><script>' })).toContain('stroke="&quot;>&lt;script>"');
  });
});

describe('署名の欄 / U-80', () => {
  it('U-80 SignaturePad は、名前のあるまとまりで、書く面は名前と書き方の説明を持つボタン。空のときは、枠の中に案内を出す', () => {
    render(<SignaturePad label="署名" />);
    const group = screen.getByRole('group', { name: '署名' });
    expect(group).toHaveClass('g-sign');
    expect(surface()).toHaveAccessibleDescription('矢印キーで動かす。Space か Enter で、書き始める・書き終える。Shift を押しながらで、大きく動かす。Esc で、書きかけの線をやめる');
    expect(surface()).toHaveAttribute('type', 'button');
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
    expect(stage()).toHaveAttribute('data-empty');
    const placeholder = document.querySelector('.g-sign-placeholder') as HTMLElement;
    expect(placeholder).toHaveTextContent('ここに署名');
    // 案内と線の絵は、読み上げない（面のボタンが名前を持つ）
    expect(placeholder).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('.g-sign-ink')).toHaveAttribute('aria-hidden', 'true');
    expect(paths()).toEqual([]);
  });

  it('U-80 枠の中をなぞると、線が 1 本足される。値は、枠に対する割合', () => {
    const onValueChange = vi.fn();
    render(<SignaturePad label="署名" onValueChange={onValueChange} />);
    size();
    drag([
      [30, 50],
      [150, 50],
      [150, 80],
    ]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith([
      [
        [0.1, 0.5],
        [0.5, 0.5],
        [0.5, 0.8],
      ],
    ]);
    expect(paths()).toEqual(['M30 50L90 50Q150 50 150 65L150 80']);
    expect(stage()).not.toHaveAttribute('data-empty');
    expect(document.querySelector('.g-sign-placeholder')).toBeNull();
    expect(status()).toBe('線は 1 本');
  });

  it('U-80 引いている間も線を描き、動かさずに離すと点になる', () => {
    render(<SignaturePad label="署名" />);
    size();
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 0, clientX: 60, clientY: 20 });
    expect(stage()).toHaveAttribute('data-dragging');
    expect(paths()).toEqual(['M60 20h0']);
    fireEvent.pointerMove(surface(), { pointerId: 1, clientX: 120, clientY: 20 });
    expect(paths()).toEqual(['M60 20L90 20L120 20']);
    fireEvent.pointerUp(surface(), { pointerId: 1 });
    expect(stage()).not.toHaveAttribute('data-dragging');
    drag([[15, 90]]);
    expect(paths()).toEqual(['M60 20L90 20L120 20', 'M15 90h0']);
  });

  it('U-80 近すぎる点は足さず、枠の外へ出た点は、枠の端に寄せる', () => {
    const onValueChange = vi.fn();
    render(<SignaturePad label="署名" onValueChange={onValueChange} />);
    size();
    drag([
      [150, 50],
      [150.2, 50.1],
      [400, -30],
    ]);
    expect(onValueChange).toHaveBeenLastCalledWith([
      [
        [0.5, 0.5],
        [1, 0],
      ],
    ]);
  });

  it('U-80 左のボタンでだけ書く。書いている間のほかの指は数えず、取り消されたら線を捨てる', () => {
    const onValueChange = vi.fn();
    render(<SignaturePad label="署名" onValueChange={onValueChange} />);
    size();
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 2, clientX: 30, clientY: 30 });
    expect(paths()).toEqual([]);
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 0, clientX: 30, clientY: 30 });
    fireEvent.pointerDown(surface(), { pointerId: 2, button: 0, clientX: 200, clientY: 60 });
    fireEvent.pointerMove(surface(), { pointerId: 2, clientX: 240, clientY: 60 });
    fireEvent.pointerUp(surface(), { pointerId: 2 });
    expect(paths()).toEqual(['M30 30h0']);
    fireEvent.pointerCancel(surface(), { pointerId: 1 });
    expect(paths()).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('U-80 「元に戻す」は線を 1 本戻し、「書き直す」は全部を消す（消したことも、戻せる）。押せないときは aria-disabled', () => {
    render(<SignaturePad label="署名" />);
    size();
    const undo = screen.getByRole('button', { name: '元に戻す' });
    const clear = screen.getByRole('button', { name: '書き直す' });
    expect(undo).toHaveAttribute('aria-disabled', 'true');
    expect(clear).toHaveAttribute('aria-disabled', 'true');
    drag([
      [30, 50],
      [90, 50],
    ]);
    drag([
      [120, 20],
      [120, 80],
    ]);
    expect(paths()).toHaveLength(2);
    expect(undo).not.toHaveAttribute('aria-disabled');
    expect(clear).not.toHaveAttribute('aria-disabled');
    fireEvent.click(undo);
    expect(paths()).toHaveLength(1);
    expect(status()).toBe('線は 1 本');
    fireEvent.click(clear);
    expect(paths()).toEqual([]);
    expect(status()).toBe('署名は空です');
    expect(stage()).toHaveAttribute('data-empty');
    expect(clear).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(undo);
    expect(paths()).toHaveLength(1);
  });

  it('U-80 キーボードでも書ける。矢印キーで動かし、Space か Enter で書き始める・書き終える（Shift で大きく動く）', () => {
    const onValueChange = vi.fn();
    render(<SignaturePad label="署名" onValueChange={onValueChange} />);
    size();
    const cursor = document.querySelector('.g-sign-cursor') as HTMLElement;
    expect(cursor.style.left).toBe('50%');
    expect(cursor.style.top).toBe('50%');
    // 書き始める前は、位置だけが動く。横は、縦と同じ長さ（枠の高さの 2%）だけ動く
    fireEvent.keyDown(surface(), { key: 'ArrowLeft', shiftKey: true });
    expect(cursor.style.left).toBe('46.67%');
    expect(paths()).toEqual([]);
    press();
    expect(surface()).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(surface(), { key: 'ArrowRight' });
    fireEvent.keyDown(surface(), { key: 'ArrowDown' });
    fireEvent.keyDown(surface(), { key: 'ArrowDown', shiftKey: true });
    expect(onValueChange).not.toHaveBeenCalled();
    press();
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
    expect(onValueChange).toHaveBeenLastCalledWith([
      [
        [0.4667, 0.5],
        [0.4734, 0.5],
        [0.4734, 0.52],
        [0.4734, 0.62],
      ],
    ]);
    expect(status()).toBe('線は 1 本');
  });

  it('U-80 Esc は、書きかけの線だけをやめる（外へ伝えない）。書いていないときの Esc は、外へ伝える', () => {
    const onKeyDown = vi.fn();
    render(
      // 外へ伝わったかを見るための受け口
      <div onKeyDown={onKeyDown}>
        <SignaturePad label="署名" />
      </div>,
    );
    size();
    press();
    fireEvent.keyDown(surface(), { key: 'ArrowRight' });
    expect(paths()).toHaveLength(1);
    fireEvent.keyDown(surface(), { key: 'Escape' });
    expect(paths()).toEqual([]);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(surface(), { key: 'Escape' });
    expect(onKeyDown).toHaveBeenCalledTimes(2);
  });

  it('U-80 書きかけのままフォーカスが離れたら、線を捨てずに足す', () => {
    const onValueChange = vi.fn();
    render(<SignaturePad label="署名" onValueChange={onValueChange} />);
    size();
    press();
    fireEvent.keyDown(surface(), { key: 'ArrowDown' });
    fireEvent.blur(surface());
    expect(onValueChange).toHaveBeenLastCalledWith([
      [
        [0.5, 0.5],
        [0.5, 0.52],
      ],
    ]);
  });

  it('U-80 値を渡すと制御になる（渡した線を描き、変わるのは知らせを受けて値を渡し直したとき）', () => {
    const onValueChange = vi.fn();
    const value: SignatureStroke[] = [
      [
        [0.1, 0.1],
        [0.2, 0.2],
      ],
    ];
    const { rerender } = render(<SignaturePad label="署名" value={value} onValueChange={onValueChange} />);
    size();
    expect(paths()).toEqual(['M30 10L45 15L60 20']);
    drag([[150, 50]]);
    expect(onValueChange).toHaveBeenLastCalledWith([...value, [[0.5, 0.5]]]);
    expect(paths()).toHaveLength(1);
    rerender(<SignaturePad label="署名" value={[]} onValueChange={onValueChange} />);
    expect(paths()).toEqual([]);
    expect(stage()).toHaveAttribute('data-empty');
  });

  it('U-80 disabled では、面を押せず、ボタンも押せない（書いた線は見せる）', () => {
    render(
      <SignaturePad
        label="署名"
        disabled
        defaultValue={[
          [
            [0.1, 0.1],
            [0.2, 0.2],
          ],
        ]}
      />,
    );
    expect(surface()).toBeDisabled();
    expect(paths()).toHaveLength(1);
    expect(screen.getByRole('button', { name: '書き直す' })).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(screen.getByRole('button', { name: '書き直す' }));
    expect(paths()).toHaveLength(1);
  });

  it('U-80 disabled の面は、ポインターの合図が届いても書けない（ブラウザは、押せないボタンにも pointerdown を届ける）', () => {
    const onValueChange = vi.fn();
    render(<SignaturePad label="署名" disabled onValueChange={onValueChange} />);
    size();
    drag([
      [30, 30],
      [90, 60],
      [150, 30],
    ]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(paths()).toEqual([]);
    expect(stage()).toHaveAttribute('data-empty');
  });

  it('U-80 枠の比（aspectRatio。既定 3）を変えられ、線の面も同じ比になる', () => {
    const { rerender } = render(<SignaturePad label="署名" />);
    expect(stage().style.getPropertyValue('--g-sign-ratio')).toBe('3');
    expect(document.querySelector('.g-sign-ink')).toHaveAttribute('viewBox', '0 0 300 100');
    rerender(<SignaturePad label="署名" aspectRatio={2} defaultValue={[]} />);
    expect(stage().style.getPropertyValue('--g-sign-ratio')).toBe('2');
    expect(document.querySelector('.g-sign-ink')).toHaveAttribute('viewBox', '0 0 200 100');
  });

  it('U-80 文言は、言語の設定に従う', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <SignaturePad label="Signature" />
      </GassanProvider>,
    );
    size();
    expect(screen.getByRole('button', { name: 'Signature drawing surface' })).toHaveAccessibleDescription(/^Use the arrow keys to move\./);
    expect(document.querySelector('.g-sign-placeholder')).toHaveTextContent('Sign here');
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Signature drawing surface' }), { pointerId: 1, button: 0, clientX: 30, clientY: 30 });
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Signature drawing surface' }), { pointerId: 1 });
    expect(document.querySelector('.g-sign [role="status"]')).toHaveTextContent('1 stroke');
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(document.querySelector('.g-sign [role="status"]')).toHaveTextContent('The signature is empty');
    expect(englishLabels.signatureStatus(3)).toBe('3 strokes');
  });

  it('U-80 data-* と className を渡せる', () => {
    render(<SignaturePad label="署名" className="mine" data-testid="sign" />);
    expect(screen.getByTestId('sign')).toHaveClass('g-sign', 'mine');
  });

  it('U-80 書く面は、引いている間にページを送らせない。線は字の色で描き、枠と一緒に伸び縮みする', () => {
    expect(css).toMatch(/\.g-sign-surface \{[^}]*touch-action: none;/);
    expect(css).toMatch(/\.g-sign-stage \{[^}]*aspect-ratio: var\(--g-sign-ratio, 3\);[^}]*border: 1px solid var\(--g-border-strong\);/);
    expect(css).toMatch(/\.g-sign-ink \{[^}]*inline-size: 100%; block-size: 100%; fill: none; stroke: currentColor;/);
    // 割合の値は、文書の向きに依らず、左上から
    expect(css).toMatch(/\.g-sign-stage \{[^}]*direction: ltr;/);
  });

  it('U-80 キーで書く位置の印は、面にフォーカスがあるときだけ出す。面のフォーカスの輪は、枠の内側', () => {
    expect(css).toMatch(/\.g-sign-cursor \{[^}]*visibility: hidden; \}/);
    expect(css).toMatch(/\.g-sign-surface:focus-visible ~ \.g-sign-cursor \{ visibility: visible; \}/);
    expect(css).toMatch(/\.g-sign-surface:focus-visible \{ outline: 2px solid var\(--g-focus\); outline-offset: -3px; \}/);
  });
});
