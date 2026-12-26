/**
 * バーコード（U-81 Barcode）と、符号器（barcodeBars）。EAN-13・EAN-8・Code 128。
 *
 * 「本物の読み取り機で読めるか」は、ヘッドレス Chrome の BarcodeDetector で確かめる（VERIFICATION.md）。
 * ここでは、仕様から言えること（桁数・検査の数字・端と真ん中の模様・記号の選び方・検査の記号）を、
 * 符号器とは別の書き方の読み手で確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Barcode, barcodeBars, type BarcodeFormat } from '../src';
import { code128Values } from '../src/internal/barcode';
import { resetWarnings } from '../src/internal/dom';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const barsOf = (value: string, format?: BarcodeFormat): string => {
  const bars = barcodeBars(value, format);
  if (!bars) throw new Error('バーコードにできない');
  return bars.map((bar) => (bar ? '1' : '0')).join('');
};
/** 同じ色が続く長さの並び（「0001101」→ [3, 2, 1, 1]）。 */
const runs = (modules: string): number[] => (modules.match(/0+|1+/g) ?? []).map((run) => run.length);

/** EAN の数字の模様を、幅の並びで持つ別の表（すき間・棒・すき間・棒）。右側は、同じ幅で棒から始まる。 */
const EAN_WIDTHS = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'];
/** 7 つ分の模様を、数字と組（L・G・R）に読む。 */
function readEanDigit(modules: string): { digit: number; set: 'L' | 'G' | 'R' } {
  const widths = runs(modules).join('');
  const reversed = [...widths].reverse().join('');
  if (modules.startsWith('1')) return { digit: EAN_WIDTHS.indexOf(widths), set: 'R' };
  return EAN_WIDTHS.includes(widths) ? { digit: EAN_WIDTHS.indexOf(widths), set: 'L' } : { digit: EAN_WIDTHS.indexOf(reversed), set: 'G' };
}
/** EAN の棒の並びを読む（左側の数字と組、右側の数字）。 */
function readEan(modules: string, half: number): { left: string; sets: string; right: string } {
  const center = 3 + half * 7;
  expect(modules.slice(0, 3)).toBe('101');
  expect(modules.slice(center, center + 5)).toBe('01010');
  expect(modules.slice(-3)).toBe('101');
  const cells = (from: number): { digit: number; set: string }[] => Array.from({ length: half }, (_, index) => readEanDigit(modules.slice(from + index * 7, from + index * 7 + 7)));
  const left = cells(3);
  const right = cells(center + 5);
  expect(right.every((cell) => cell.set === 'R' && cell.digit >= 0)).toBe(true);
  expect(left.every((cell) => cell.digit >= 0)).toBe(true);
  return { left: left.map((cell) => cell.digit).join(''), sets: left.map((cell) => cell.set).join(''), right: right.map((cell) => cell.digit).join('') };
}

afterEach(() => {
  resetWarnings();
  vi.restoreAllMocks();
});

describe('バーコードの符号器 / U-81', () => {
  it('U-81 EAN-13 は 95 本ぶんで、端と真ん中の模様の間に、左 6 桁と右 6 桁を入れる。先頭の数字は、左側の模様の組で表す', () => {
    const modules = barsOf('5901234123457', 'ean13');
    expect(modules).toHaveLength(95);
    // 先頭が 5 → L G G L L G
    expect(readEan(modules, 6)).toEqual({ left: '901234', sets: 'LGGLLG', right: '123457' });
    expect(readEan(barsOf('4006381333931', 'ean13'), 6)).toEqual({ left: '006381', sets: 'LGLLGG', right: '333931' });
    // 先頭が 0 なら、左側はすべて L（UPC-A と同じ並び）
    expect(readEan(barsOf('0012345678905', 'ean13'), 6).sets).toBe('LLLLLL');
  });

  it('U-81 EAN の検査の数字は、省けば足し、付いていれば確かめる（違えば null）', () => {
    expect(barsOf('590123412345', 'ean13')).toBe(barsOf('5901234123457', 'ean13'));
    expect(barsOf('400638133393', 'ean13')).toBe(barsOf('4006381333931', 'ean13'));
    expect(barcodeBars('5901234123458', 'ean13')).toBeNull();
    expect(barsOf('7351353', 'ean8')).toBe(barsOf('73513537', 'ean8'));
    expect(barcodeBars('73513538', 'ean8')).toBeNull();
  });

  it('U-81 EAN-8 は 67 本ぶんで、左 4 桁（すべて L）と右 4 桁', () => {
    const modules = barsOf('73513537', 'ean8');
    expect(modules).toHaveLength(67);
    expect(readEan(modules, 4)).toEqual({ left: '7351', sets: 'LLLL', right: '3537' });
    expect(readEan(barsOf('96385074', 'ean8'), 4)).toEqual({ left: '9638', sets: 'LLLL', right: '5074' });
  });

  it('U-81 EAN は、数字だけで、桁数が合うものだけを受ける', () => {
    for (const value of ['', '12345', '59012341234577', '59012341234a7', '５９０１２３４１２３４５７', ' 5901234123457']) expect(barcodeBars(value, 'ean13')).toBeNull();
    for (const value of ['', '123456', '735135377', 'abcdefgh']) expect(barcodeBars(value, 'ean8')).toBeNull();
  });

  it('U-81 Code 128 は、字を組 B、数字の並びを組 C（2 桁で 1 つ）で入れる。組 C へ移るのは、得になるときだけ', () => {
    expect(code128Values('ABC')).toEqual([104, 33, 34, 35]);
    expect(code128Values(' ~')).toEqual([104, 0, 94]);
    // 数字だけ: 2 桁と、4 桁以上は組 C。3 桁は組 B のまま
    expect(code128Values('12')).toEqual([105, 12]);
    expect(code128Values('123')).toEqual([104, 17, 18, 19]);
    expect(code128Values('123456')).toEqual([105, 12, 34, 56]);
    // 奇数桁: 先頭なら最後の 1 桁を、それ以外なら最初の 1 桁を、組 B で
    expect(code128Values('12345')).toEqual([105, 12, 34, 100, 21]);
    expect(code128Values('AB12345')).toEqual([104, 33, 34, 17, 99, 23, 45]);
    // 末尾は 4 桁から、途中は 6 桁から
    expect(code128Values('AB1234')).toEqual([104, 33, 34, 99, 12, 34]);
    expect(code128Values('AB123')).toEqual([104, 33, 34, 17, 18, 19]);
    expect(code128Values('A123456B')).toEqual([104, 33, 99, 12, 34, 56, 100, 34]);
    expect(code128Values('A12345B')).toEqual([104, 33, 17, 18, 19, 20, 21, 34]);
    expect(code128Values('1234AB5678')).toEqual([105, 12, 34, 100, 33, 34, 99, 56, 78]);
  });

  it('U-81 Code 128 の記号は、どれも 11 本ぶんで、棒 3 本とすき間 3 つ（棒から始まり、すき間で終わる）。同じ模様は無い', () => {
    const seen = new Set<string>();
    // 組 B の 95 字と、組 C の 00〜99 で、値 0〜99 の記号を全部通る
    const symbols = [
      ...Array.from({ length: 95 }, (_, index) => barsOf(String.fromCharCode(32 + index)).slice(11, 22)),
      ...Array.from({ length: 100 }, (_, index) => barsOf(String(index).padStart(2, '0')).slice(11, 22)),
    ];
    for (const symbol of symbols) {
      const widths = runs(symbol);
      expect(symbol).toHaveLength(11);
      expect(widths).toHaveLength(6);
      expect(symbol.startsWith('1') && symbol.endsWith('0')).toBe(true);
      expect(widths.every((width) => width >= 1 && width <= 4)).toBe(true);
      // 棒の幅の合計は偶数（Code 128 の決まり）
      expect(((widths[0] ?? 0) + (widths[2] ?? 0) + (widths[4] ?? 0)) % 2).toBe(0);
      seen.add(symbol);
    }
    // 組 B の値 0〜94 と、組 C の値 0〜99 は、同じ値なら同じ模様（重なりは 95）
    expect(seen.size).toBe(100);
    expect(barsOf('0').slice(11, 22)).toBe(barsOf('16').slice(11, 22));
  });

  it('U-81 Code 128 は、始まりの記号・中身・検査の記号・終わりの模様（13 本ぶん）の順', () => {
    const modules = barsOf('PJJ123C');
    // 始まり B + 7 字 + 検査 = 9 記号 × 11 + 13
    expect(modules).toHaveLength(9 * 11 + 13);
    expect(modules.slice(0, 11)).toBe('11010010000');
    expect(modules.slice(-13)).toBe('1100011101011');
    expect(barsOf('123456').slice(0, 11)).toBe('11010011100');
    // 検査の記号: 104 + 48×1 + 42×2 + 42×3 + 17×4 + 18×5 + 19×6 + 35×7 = 879 → 103 で割った余りは 55（組 B の「W」）
    expect(modules.slice(8 * 11, 9 * 11)).toBe(barsOf('W').slice(11, 22));
    // 1 字だけ: 104 + 33 = 137 → 余り 34（「B」）
    expect(barsOf('A').slice(22, 33)).toBe(barsOf('B').slice(11, 22));
  });

  it('U-81 Code 128 は、ASCII の 32〜126 だけを受ける。種類を省くと Code 128', () => {
    for (const value of ['', 'é', '日本語', 'A\nB', 'A\tB', '\u007f']) expect(barcodeBars(value, 'code128')).toBeNull();
    expect(barcodeBars('ABC')).toEqual(barcodeBars('ABC', 'code128'));
  });
});

describe('バーコード / U-81', () => {
  const svg = (): SVGElement => screen.getByRole('img') as unknown as SVGElement;
  const fills = (): (string | null)[] => [...svg().querySelectorAll('path')].map((path) => path.getAttribute('fill'));

  it('U-81 Barcode は、名前のある 1 枚の絵（SVG）。白の地に黒の棒で、左右に余白を持つ', () => {
    render(<Barcode value="ABC" label="会員番号のバーコード" />);
    expect(svg()).toHaveAccessibleName('会員番号のバーコード');
    expect(svg()).toHaveClass('g-barcode');
    // 始まり + 3 字 + 検査 = 5 記号 × 11 + 13 = 68。左右の余白は 10 ずつ。高さは、余白 2 + 棒 32（64px ÷ 2px）+ 字の帯 10
    expect(svg()).toHaveAttribute('viewBox', '0 0 88 44');
    expect(svg().style.getPropertyValue('--g-barcode-size')).toBe('176px');
    expect(fills()).toEqual(['#fff', '#000']);
    const [ground, bars] = [...svg().querySelectorAll('path')].map((path) => path.getAttribute('d') ?? '');
    expect(ground).toBe('M0 0h88v44h-88z');
    // 始まりの記号（組 B。2 1 1 2 1 4）は、余白の後から
    expect(bars?.startsWith('M10 2h2v32h-2zM13 2h1v32h-1zM16 2h1v32h-1z')).toBe(true);
    expect((bars?.match(/M/g) ?? []).length).toBe(5 * 3 + 4);
  });

  it('U-81 棒の下に、同じ中身を字で出す（showText。既定 true）。出さないときは、そのぶん低くなる', () => {
    const { rerender } = render(<Barcode value="AB 12" label="番号" />);
    expect(svg().querySelector('text')).toHaveTextContent('AB 12', { normalizeWhitespace: false });
    expect(svg().querySelector('text')).toHaveAttribute('text-anchor', 'middle');
    rerender(<Barcode value="AB 12" label="番号" showText={false} />);
    expect(svg().querySelector('text')).toBeNull();
    expect(svg().getAttribute('viewBox')?.endsWith(' 36')).toBe(true);
  });

  it('U-81 EAN-13 は、数字を棒の下に 1 つずつ置き（先頭の数字は左の余白）、端と真ん中の棒を下へ伸ばす', () => {
    render(<Barcode value="490123456789" format="ean13" label="商品のバーコード" />);
    // 左の余白 11 + 95 + 右の余白 7
    expect(svg()).toHaveAttribute('viewBox', '0 0 113 44');
    const spans = [...svg().querySelectorAll('tspan')];
    // 検査の数字（4）を足した 13 桁
    expect(spans.map((span) => span.textContent).join('')).toBe('4901234567894');
    expect(spans.map((span) => Number(span.getAttribute('x')))).toEqual([6, 17.5, 24.5, 31.5, 38.5, 45.5, 52.5, 64.5, 71.5, 78.5, 85.5, 92.5, 99.5]);
    const bars = svg().querySelectorAll('path')[1]?.getAttribute('d') ?? '';
    // 端（2 本ずつ）と真ん中（2 本）は 37、ほかは 32
    expect((bars.match(/v37/g) ?? []).length).toBe(6);
    expect(bars.startsWith('M11 2h1v37h-1zM13 2h1v37h-1z')).toBe(true);
    expect(bars.includes('M57 2h1v37h-1zM59 2h1v37h-1z')).toBe(true);
    expect(bars.endsWith('M103 2h1v37h-1zM105 2h1v37h-1z')).toBe(true);
  });

  it('U-81 EAN-8 は、左右の余白が 7 ずつ。字を出さないときは、棒を伸ばさない', () => {
    const { rerender } = render(<Barcode value="73513537" format="ean8" label="商品のバーコード" />);
    expect(svg()).toHaveAttribute('viewBox', '0 0 81 44');
    expect([...svg().querySelectorAll('tspan')].map((span) => Number(span.getAttribute('x')))).toEqual([13.5, 20.5, 27.5, 34.5, 46.5, 53.5, 60.5, 67.5]);
    rerender(<Barcode value="73513537" format="ean8" label="商品のバーコード" showText={false} />);
    expect(svg().querySelectorAll('path')[1]?.getAttribute('d')).not.toContain('v37');
  });

  it('U-81 棒の高さ（height）と、いちばん細い棒の幅（barWidth）を変えられる', () => {
    render(<Barcode value="ABC" label="番号" height={90} barWidth={3} />);
    // 棒は 90 ÷ 3 = 30。幅は 88 × 3
    expect(svg()).toHaveAttribute('viewBox', '0 0 88 42');
    expect(svg().style.getPropertyValue('--g-barcode-size')).toBe('264px');
  });

  it('U-81 バーコードにできない値では、何も描かず、開発時に 1 回だけ警告する', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container, rerender } = render(<Barcode value="5901234123458" format="ean13" label="商品" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Barcode value="12" format="ean13" label="商品" />);
    expect(container).toBeEmptyDOMElement();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('Barcode');
  });

  it('U-81 Barcode に data-* と className を渡せる', () => {
    render(<Barcode value="ABC" label="番号" className="mine" data-testid="code" />);
    expect(screen.getByTestId('code')).toHaveClass('g-barcode', 'mine');
  });

  it('U-81 絵は、器が狭ければ器の幅まで縮み、配色で塗り替えない（強制カラーでも）。字は等幅で、空白を詰めない', () => {
    expect(css).toMatch(/\.g-barcode \{[^}]*inline-size: var\(--g-barcode-size, auto\);[^}]*max-inline-size: 100%;[^}]*block-size: auto;[^}]*forced-color-adjust: none;/);
    expect(css).toMatch(/\.g-barcode text \{[^}]*font-family: ui-monospace[^}]*white-space: pre;/);
  });
});
