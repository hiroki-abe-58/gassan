/**
 * 画像の切り抜き・回転・反転（U-60 ImageCropper）と、その書き出し（renderImage・cropPixels）。
 *
 * jsdom はレイアウトも絵の画素も持たない。絵の画素数（naturalWidth / naturalHeight）と舞台の箱は差し替えて、
 * 役割・名前と、合図（キー・ポインタ・ボタン・数値の欄）が値をどう変えるかを見る。
 * 枠とつまみが絵の上の正しい所に出ること・指で引くこと・書き出した絵の画素は、ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FULL_CROP, GassanProvider, ImageCropper, cropPixels, englishLabels, renderImage, type ImageCrop } from '../src';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** 絵の画素数。0 にすると、まだ読めていない絵になる。 */
let natural = { width: 400, height: 200 };

beforeEach(() => {
  natural = { width: 400, height: 200 };
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => natural.width });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => natural.height });
});

afterEach(() => {
  Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalWidth');
  Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalHeight');
  vi.restoreAllMocks();
});

const HALF: ImageCrop = { ...FULL_CROP, x: 0.25, y: 0.25, width: 0.5, height: 0.5 };

const root = (): HTMLElement => screen.getByRole('group', { name: '写真の切り抜き' });
const stage = (): HTMLElement => {
  const element = root().querySelector<HTMLElement>('.g-cropper-stage');
  if (!element) throw new Error('舞台が無い');
  return element;
};
const button = (name: string): HTMLElement => screen.getByRole('button', { name });
const field = (name: string): HTMLInputElement => screen.getByRole('spinbutton', { name });
/** 数値の欄に出ている、左・上・幅・高さ（画素）。 */
const pixels = (): number[] => ['左', '上', '幅', '高さ'].map((name) => field(name).valueAsNumber);
const status = (): string => root().querySelector('[role="status"]')?.textContent ?? '';
const last = (spy: ReturnType<typeof vi.fn>): ImageCrop => spy.mock.calls.at(-1)?.[0] as ImageCrop;

/** 舞台の箱を 400×200 にする（割合 0.1 が、横 40px・縦 20px）。 */
function layout(): void {
  stage().getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200, toJSON: () => ({}) });
}

describe('画像の切り抜き / U-60', () => {
  it('U-60 器は名前のあるまとまりで、絵・枠を動かすボタン・8 つのつまみ・ツールバー・数値の欄を出す', () => {
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="湖と山" defaultValue={HALF} />);
    expect(within(root()).getByRole('img', { name: '湖と山' })).toHaveAttribute('draggable', 'false');
    const move = button('切り抜く範囲');
    expect(move).toHaveAccessibleDescription('矢印キーで動かす。Shift を押しながらで、大きく動かす');
    const handles = [...root().querySelectorAll('.g-cropper-handle')];
    expect(handles.map((handle) => handle.getAttribute('aria-label'))).toEqual(['左上の角', '上の辺', '右上の角', '右の辺', '右下の角', '下の辺', '左下の角', '左の辺']);
    expect(handles.map((handle) => handle.getAttribute('data-edge'))).toEqual(['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']);
    expect(button('左上の角')).toHaveAccessibleDescription('矢印キーで動かす。Shift を押しながらで、大きく動かす');
    // 枠は、絵の左上からの割合で置く
    const frame = root().querySelector<HTMLElement>('.g-cropper-frame');
    expect(frame?.style.left).toBe('25%');
    expect(frame?.style.top).toBe('25%');
    expect(frame?.style.width).toBe('50%');
    expect(frame?.style.height).toBe('50%');
    const tools = screen.getByRole('toolbar', { name: '切り抜きの操作' });
    expect(within(tools).getAllByRole('button').map((item) => item.getAttribute('aria-label') ?? item.textContent)).toEqual(['左に 90 度回す', '右に 90 度回す', '左右に反転', '上下に反転', 'リセット']);
    expect(screen.getByRole('group', { name: '位置と大きさ（ピクセル）' })).toBeInTheDocument();
    expect(pixels()).toEqual([100, 50, 200, 100]);
    // 舞台は、絵の比率の箱
    expect(stage().style.getPropertyValue('--g-crop-ratio')).toBe('2');
  });

  it('U-60 絵が読めるまでは、枠も数値の欄も出さない。読めたら出す', () => {
    natural = { width: 0, height: 0 };
    const { rerender } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="湖と山" />);
    expect(stage()).toHaveAttribute('data-loading');
    expect(screen.queryByRole('button', { name: '切り抜く範囲' })).toBeNull();
    expect(screen.queryByRole('spinbutton')).toBeNull();
    natural = { width: 400, height: 200 };
    fireEvent.load(within(root()).getByRole('img'));
    expect(stage()).not.toHaveAttribute('data-loading');
    expect(button('切り抜く範囲')).toBeInTheDocument();
    // 初めは、絵の全体
    expect(pixels()).toEqual([0, 0, 400, 200]);
    // 絵を替えたら、新しい絵が読めるまで、前の絵の画素数で枠を出さない
    natural = { width: 0, height: 0 };
    rerender(<ImageCropper label="写真の切り抜き" src="/other.jpg" alt="湖と山" />);
    expect(stage()).toHaveAttribute('data-loading');
    expect(screen.queryByRole('button', { name: '切り抜く範囲' })).toBeNull();
    natural = { width: 300, height: 300 };
    fireEvent.load(within(root()).getByRole('img'));
    expect(pixels()).toEqual([0, 0, 300, 300]);
  });

  it('U-60 絵を替えた直後に、前の絵の画素数がまだ読めても、新しい絵が読めるまで枠を出さない。読めなかったら、出さないまま', () => {
    const { rerender } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="湖と山" />);
    expect(pixels()).toEqual([0, 0, 400, 200]);
    // ブラウザは、src を替えた同じタスクの中では、前の絵の画素数を返す（Chrome で測った）。画素数は 400 × 200 のまま
    rerender(<ImageCropper label="写真の切り抜き" src="/missing.jpg" alt="湖と山" />);
    expect(stage()).toHaveAttribute('data-loading');
    expect(screen.queryByRole('button', { name: '切り抜く範囲' })).toBeNull();
    expect(screen.queryByRole('spinbutton')).toBeNull();
    // 読めなかった絵は、画素数が 0 になって、error が来る
    natural = { width: 0, height: 0 };
    fireEvent.error(within(root()).getByRole('img'));
    expect(stage()).toHaveAttribute('data-loading');
    expect(screen.queryByRole('button', { name: '切り抜く範囲' })).toBeNull();
    // 読める絵に替えて、読めたら出す
    rerender(<ImageCropper label="写真の切り抜き" src="/other.jpg" alt="湖と山" />);
    natural = { width: 300, height: 300 };
    fireEvent.load(within(root()).getByRole('img'));
    expect(pixels()).toEqual([0, 0, 300, 300]);
  });

  it('U-60 枠を矢印キーで動かし、Shift で大きく動かす。絵の外へは出ない。結果を読み上げる', () => {
    const onValueChange = vi.fn();
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} onValueChange={onValueChange} />);
    const move = button('切り抜く範囲');
    // 矢印は、ページを送らせない
    expect(fireEvent.keyDown(move, { key: 'ArrowRight' })).toBe(false);
    expect(pixels()).toEqual([104, 50, 200, 100]);
    expect(status()).toBe('幅 200・高さ 100 ピクセル、左から 104・上から 50');
    fireEvent.keyDown(move, { key: 'ArrowDown', shiftKey: true });
    expect(pixels()).toEqual([104, 70, 200, 100]);
    for (let i = 0; i < 6; i += 1) fireEvent.keyDown(move, { key: 'ArrowLeft', shiftKey: true });
    for (let i = 0; i < 6; i += 1) fireEvent.keyDown(move, { key: 'ArrowUp', shiftKey: true });
    expect(pixels()).toEqual([0, 0, 200, 100]);
    expect(last(onValueChange)).toMatchObject({ x: 0, y: 0, width: 0.5, height: 0.5 });
    // ほかのキーと、修飾キーつきの矢印は、何もしない
    const calls = onValueChange.mock.calls.length;
    expect(fireEvent.keyDown(move, { key: 'a' })).toBe(true);
    expect(fireEvent.keyDown(move, { key: 'ArrowRight', altKey: true })).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(calls);
  });

  it('U-60 つまみを矢印キーで動かすと、その辺だけが動く。動かさない向きの矢印は何もしない。最小の大きさで止まる', () => {
    const onValueChange = vi.fn();
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} onValueChange={onValueChange} />);
    fireEvent.keyDown(button('右の辺'), { key: 'ArrowRight' });
    expect(pixels()).toEqual([100, 50, 204, 100]);
    // 右の辺は、上下には動かない（矢印は飲む）
    const calls = onValueChange.mock.calls.length;
    expect(fireEvent.keyDown(button('右の辺'), { key: 'ArrowUp' })).toBe(false);
    expect(onValueChange).toHaveBeenCalledTimes(calls);
    // 左上の角は、左と上の辺を動かす（反対の角は動かない）
    fireEvent.keyDown(button('左上の角'), { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(button('左上の角'), { key: 'ArrowUp', shiftKey: true });
    expect(pixels()).toEqual([60, 30, 244, 120]);
    // 既定の最小は 16 画素
    for (let i = 0; i < 8; i += 1) fireEvent.keyDown(button('右の辺'), { key: 'ArrowLeft', shiftKey: true });
    for (let i = 0; i < 12; i += 1) fireEvent.keyDown(button('下の辺'), { key: 'ArrowUp', shiftKey: true });
    expect(pixels()).toEqual([60, 30, 16, 16]);
    expect(status()).toBe('幅 16・高さ 16 ピクセル、左から 60・上から 30');
  });

  it('U-60 枠を掴んで引くと動き、つまみを引くと大きさが変わる。動きは、掴んだときの枠から計算する', () => {
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} />);
    layout();
    const move = button('切り抜く範囲');
    fireEvent.pointerDown(move, { pointerId: 1, button: 0, clientX: 200, clientY: 100 });
    expect(stage()).toHaveAttribute('data-dragging');
    fireEvent.pointerMove(move, { pointerId: 1, clientX: 240, clientY: 120 });
    expect(pixels()).toEqual([140, 70, 200, 100]);
    // 絵の外へ引いても、端で止まる
    fireEvent.pointerMove(move, { pointerId: 1, clientX: 1000, clientY: 1000 });
    expect(pixels()).toEqual([200, 100, 200, 100]);
    // 戻すと、掴んだ所へ戻る（端で止まったぶんのずれを残さない）
    fireEvent.pointerMove(move, { pointerId: 1, clientX: 200, clientY: 100 });
    expect(pixels()).toEqual([100, 50, 200, 100]);
    // ほかのポインタの合図は、聞かない
    fireEvent.pointerMove(move, { pointerId: 2, clientX: 300, clientY: 100 });
    expect(pixels()).toEqual([100, 50, 200, 100]);
    fireEvent.pointerUp(move, { pointerId: 1 });
    expect(stage()).not.toHaveAttribute('data-dragging');
    // 離した後の動きでは、動かない
    fireEvent.pointerMove(move, { pointerId: 1, clientX: 300, clientY: 100 });
    expect(pixels()).toEqual([100, 50, 200, 100]);

    const corner = button('右下の角');
    fireEvent.pointerDown(corner, { pointerId: 1, button: 0, clientX: 300, clientY: 150 });
    fireEvent.pointerMove(corner, { pointerId: 1, clientX: 340, clientY: 160 });
    expect(pixels()).toEqual([100, 50, 240, 110]);
    fireEvent.pointerUp(corner, { pointerId: 1 });
    // 主ボタンのほかでは、掴まない
    fireEvent.pointerDown(move, { pointerId: 1, button: 2, clientX: 200, clientY: 100 });
    expect(stage()).not.toHaveAttribute('data-dragging');
  });

  it('U-60 aspect を渡すと、比率を保つ。つまみは角の 4 つだけで、初めの枠は、その比率で収まる最大を中央に置いて知らせる', () => {
    const onValueChange = vi.fn();
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" aspect={1} onValueChange={onValueChange} />);
    // 400×200 の絵の正方形は、200×200
    expect(pixels()).toEqual([100, 0, 200, 200]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(last(onValueChange)).toMatchObject({ x: 0.25, y: 0, width: 0.5, height: 1 });
    expect([...root().querySelectorAll('.g-cropper-handle')].map((handle) => handle.getAttribute('aria-label'))).toEqual(['左上の角', '右上の角', '右下の角', '左下の角']);
    // 角を動かすと、幅と高さが一緒に変わる（反対の角は動かない）
    fireEvent.keyDown(button('左上の角'), { key: 'ArrowRight', shiftKey: true });
    expect(pixels()).toEqual([140, 40, 160, 160]);
    fireEvent.keyDown(button('左上の角'), { key: 'ArrowUp', shiftKey: true });
    expect(pixels()).toEqual([120, 20, 180, 180]);
    // 絵に収まる大きさより、大きくはならない
    for (let i = 0; i < 4; i += 1) fireEvent.keyDown(button('左上の角'), { key: 'ArrowLeft', shiftKey: true });
    expect(pixels()).toEqual([100, 0, 200, 200]);
  });

  it('U-60 知らせるときに、人が動かしたのか（input）、部品が比率に合わせて直したのか（conform）を添える', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" onValueChange={onValueChange} />);
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowRight' });
    fireEvent.click(button('右に 90 度回す'));
    expect(onValueChange.mock.calls.map((call) => call[1])).toEqual(['input', 'input']);
    // 比率を替えると、人が触らなくても値が変わる。元に戻す履歴を持つ側は、これを積まない
    rerender(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" aspect={1} onValueChange={onValueChange} />);
    expect(onValueChange.mock.calls.at(-1)?.[1]).toBe('conform');
    // 直した後に人が動かせば、また input
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowDown' });
    expect(onValueChange.mock.calls.at(-1)?.[1]).toBe('input');
  });

  it('U-60 aspect を替えると、新しい比率で収まる最大の枠に直して知らせる', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" aspect={1} onValueChange={onValueChange} />);
    rerender(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" aspect={4} onValueChange={onValueChange} />);
    // 400×200 の絵の 4:1 は、400×100
    expect(pixels()).toEqual([0, 50, 400, 100]);
    expect(last(onValueChange)).toMatchObject({ x: 0, y: 0.25, width: 1, height: 0.5 });
    const calls = onValueChange.mock.calls.length;
    // 比率を外すと、枠はそのままで、辺のつまみが戻る（知らせない）
    rerender(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" onValueChange={onValueChange} />);
    expect(pixels()).toEqual([0, 50, 400, 100]);
    expect(root().querySelectorAll('.g-cropper-handle')).toHaveLength(8);
    expect(onValueChange).toHaveBeenCalledTimes(calls);
  });

  it('U-60 回すと、絵の向きと枠が一緒に回り、同じ所を切り抜いたままにする', () => {
    const onValueChange = vi.fn();
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="湖と山" defaultValue={{ ...FULL_CROP, x: 0.25, y: 0.25, width: 0.5, height: 0.25 }} onValueChange={onValueChange} />);
    const image = within(root()).getByRole('img');
    expect(image.style.transform).toBe('translate(-50%, -50%) rotate(0deg) scale(1, 1)');
    expect(image.style.inlineSize).toBe('100%');
    fireEvent.click(button('右に 90 度回す'));
    expect(last(onValueChange)).toMatchObject({ rotate: 90, x: 0.5, y: 0.25, width: 0.25, height: 0.5 });
    // 回した後の絵は 200×400
    expect(pixels()).toEqual([100, 100, 50, 200]);
    expect(status()).toBe('幅 50・高さ 200 ピクセル、左から 100・上から 100');
    expect(stage().style.getPropertyValue('--g-crop-ratio')).toBe('0.5');
    expect(image.style.transform).toBe('translate(-50%, -50%) rotate(90deg) scale(1, 1)');
    // 90 度では、回す前の幅が、舞台の高さに当たる
    expect(image.style.inlineSize).toBe('200%');
    fireEvent.click(button('左に 90 度回す'));
    expect(last(onValueChange)).toMatchObject({ rotate: 0, x: 0.25, y: 0.25, width: 0.5, height: 0.25 });
    fireEvent.click(button('左に 90 度回す'));
    expect(last(onValueChange)).toMatchObject({ rotate: 270, x: 0.25, y: 0.25, width: 0.25, height: 0.5 });
  });

  it('U-60 反転は、見えている向きで左右・上下を返す。回っている間は、元の絵の反対の軸を返す', () => {
    const onValueChange = vi.fn();
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="湖と山" defaultValue={{ ...FULL_CROP, x: 0.1, y: 0.2, width: 0.5, height: 0.5 }} onValueChange={onValueChange} />);
    const image = within(root()).getByRole('img');
    fireEvent.click(button('左右に反転'));
    expect(last(onValueChange)).toMatchObject({ flipX: true, flipY: false, x: 0.4, y: 0.2 });
    expect(image.style.transform).toBe('translate(-50%, -50%) rotate(0deg) scale(-1, 1)');
    fireEvent.click(button('上下に反転'));
    expect(last(onValueChange).flipY).toBe(true);
    expect(last(onValueChange).y).toBeCloseTo(0.3);
    fireEvent.click(button('上下に反転'));
    fireEvent.click(button('左右に反転'));
    expect(last(onValueChange)).toMatchObject({ flipX: false, flipY: false });
    // 90 度に回っている間の「左右」は、元の絵の上下
    fireEvent.click(button('右に 90 度回す'));
    fireEvent.click(button('左右に反転'));
    expect(last(onValueChange)).toMatchObject({ rotate: 90, flipX: false, flipY: true });
    expect(image.style.transform).toBe('translate(-50%, -50%) rotate(90deg) scale(1, -1)');
  });

  it('U-60 リセットで、絵の全体・回転なし・反転なしに戻す。比率を固定している間は、その比率で収まる最大に戻す', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} onValueChange={onValueChange} />);
    fireEvent.click(button('右に 90 度回す'));
    fireEvent.click(button('左右に反転'));
    fireEvent.click(button('リセット'));
    expect(last(onValueChange)).toEqual(FULL_CROP);
    expect(pixels()).toEqual([0, 0, 400, 200]);
    expect(status()).toBe('幅 400・高さ 200 ピクセル、左から 0・上から 0');
    rerender(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} aspect={1} onValueChange={onValueChange} />);
    fireEvent.keyDown(button('右下の角'), { key: 'ArrowLeft', shiftKey: true });
    fireEvent.click(button('リセット'));
    expect(pixels()).toEqual([100, 0, 200, 200]);
  });

  it('U-60 数値の欄で、位置と大きさを画素で打てる。範囲に入らない値は欄に残して、枠は端に寄せる。欄を離れると、枠の値に戻る', () => {
    const onValueChange = vi.fn();
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} onValueChange={onValueChange} />);
    expect(field('幅').closest('.g-input')).toHaveTextContent('px');
    fireEvent.change(field('幅'), { target: { value: '120' } });
    expect(last(onValueChange).width).toBeCloseTo(0.3);
    expect(pixels()).toEqual([100, 50, 120, 100]);
    fireEvent.change(field('左'), { target: { value: '20' } });
    expect(pixels()).toEqual([20, 50, 120, 100]);
    // 打っている途中の「1」は、欄に残る（枠は、最小の 16 画素）
    fireEvent.change(field('高さ'), { target: { value: '1' } });
    expect(field('高さ').valueAsNumber).toBe(1);
    expect(last(onValueChange).height).toBeCloseTo(16 / 200);
    fireEvent.change(field('高さ'), { target: { value: '12' } });
    fireEvent.change(field('高さ'), { target: { value: '120' } });
    expect(pixels()).toEqual([20, 50, 120, 120]);
    // 絵の外になる値は、端に寄せる。欄には、打った値が残る
    fireEvent.change(field('上'), { target: { value: '500' } });
    expect(field('上').valueAsNumber).toBe(500);
    expect(last(onValueChange).y).toBeCloseTo(0.4);
    fireEvent.blur(field('上'));
    expect(pixels()).toEqual([20, 80, 120, 120]);
    // 空にしても、枠は変えない
    const calls = onValueChange.mock.calls.length;
    fireEvent.change(field('幅'), { target: { value: '' } });
    expect(onValueChange).toHaveBeenCalledTimes(calls);
    fireEvent.blur(field('幅'));
    expect(pixels()).toEqual([20, 80, 120, 120]);
  });

  it('U-60 比率を固定している間は、幅を打つと高さも変わり、高さを打つと幅も変わる', () => {
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" aspect={1} />);
    fireEvent.change(field('幅'), { target: { value: '100' } });
    expect(pixels()).toEqual([100, 0, 100, 100]);
    fireEvent.change(field('高さ'), { target: { value: '150' } });
    expect(pixels()).toEqual([100, 0, 150, 150]);
  });

  it('U-60 shape="round" は、正方形に固定して、丸く見せる', () => {
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" shape="round" aspect={2} />);
    expect(root()).toHaveAttribute('data-shape', 'round');
    expect(pixels()).toEqual([100, 0, 200, 200]);
    expect(root().querySelectorAll('.g-cropper-handle')).toHaveLength(4);
    expect(css).toMatch(/\.g-cropper\[data-shape="round"\] :is\(\.g-cropper-frame, \.g-cropper-move\) \{ border-radius: 50%; \}/);
  });

  it('U-60 rotate・flip・fields を false にすると、そのボタンと欄を出さない', () => {
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" rotate={false} flip={false} fields={false} />);
    const tools = screen.getByRole('toolbar', { name: '切り抜きの操作' });
    expect(within(tools).getAllByRole('button').map((item) => item.textContent)).toEqual(['リセット']);
    expect(screen.queryByRole('spinbutton')).toBeNull();
    expect(button('切り抜く範囲')).toBeInTheDocument();
  });

  it('U-60 value を渡すと利用側が持つ（知らせるだけで、自分では変えない）', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" value={HALF} onValueChange={onValueChange} />);
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowRight' });
    expect(last(onValueChange).x).toBeCloseTo(0.26);
    expect(pixels()).toEqual([100, 50, 200, 100]);
    rerender(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" value={{ ...HALF, x: 0.5 }} onValueChange={onValueChange} />);
    expect(pixels()).toEqual([200, 50, 200, 100]);
    // 合っている値は、直さない（描き直しのたびに知らせない）
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('U-60 利用側が受け入れなかった変更（キー・回す・リセット）は、読み上げない。受け入れられたら、いまの枠を読み上げる', () => {
    const onValueChange = vi.fn();
    const { unmount } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" value={HALF} onValueChange={onValueChange} />);
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowRight', shiftKey: true });
    fireEvent.click(button('右に 90 度回す'));
    fireEvent.click(button('リセット'));
    expect(onValueChange).toHaveBeenCalledTimes(3);
    expect(pixels()).toEqual([100, 50, 200, 100]);
    expect(status()).toBe('');
    unmount();

    // 頼んだ値と違う値で受け入れられたら、渡された（いまの）枠を読む
    function Half(): ReactNode {
      const [crop, setCrop] = useState(HALF);
      return <ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" value={crop} onValueChange={(next) => setCrop({ ...next, x: 0.3 })} />;
    }
    render(<Half />);
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowRight', shiftKey: true });
    expect(status()).toBe('幅 200・高さ 100 ピクセル、左から 120・上から 50');
  });

  it('U-60 同じ文の読み上げも、変えるたびに伝える（読み上げの節を作り直す）', () => {
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" />);
    const region = root().querySelector('[role="status"]') as HTMLElement;
    fireEvent.click(button('左右に反転'));
    const first = region.firstChild;
    expect(status()).toBe('幅 400・高さ 200 ピクセル、左から 0・上から 0');
    // 絵の全体のまま反転すると、位置も大きさも同じ（文が変わらない）
    fireEvent.click(button('左右に反転'));
    expect(status()).toBe('幅 400・高さ 200 ピクセル、左から 0・上から 0');
    expect(region.firstChild).not.toBe(first);
  });

  it('U-60 value を渡していないとき、絵を替えたら、枠・回転・反転を初めの値に戻して知らせる（conform）。value を渡していれば、戻さない', () => {
    const onValueChange = vi.fn();
    const { rerender, unmount } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="湖と山" defaultValue={HALF} onValueChange={onValueChange} />);
    fireEvent.click(button('右に 90 度回す'));
    fireEvent.click(button('左右に反転'));
    expect(within(root()).getByRole('img').style.transform).toContain('rotate(90deg)');
    rerender(<ImageCropper label="写真の切り抜き" src="/other.jpg" alt="湖と山" defaultValue={HALF} onValueChange={onValueChange} />);
    expect(onValueChange).toHaveBeenLastCalledWith(HALF, 'conform');
    natural = { width: 300, height: 300 };
    fireEvent.load(within(root()).getByRole('img'));
    expect(within(root()).getByRole('img').style.transform).toBe('translate(-50%, -50%) rotate(0deg) scale(1, 1)');
    expect(pixels()).toEqual([75, 75, 150, 150]);
    // 初めの値のままなら、知らせない
    const calls = onValueChange.mock.calls.length;
    rerender(<ImageCropper label="写真の切り抜き" src="/third.jpg" alt="湖と山" defaultValue={HALF} onValueChange={onValueChange} />);
    expect(onValueChange).toHaveBeenCalledTimes(calls);
    unmount();

    // 利用側が値を持っているときは、絵を替えても部品は触らない
    const turned: ImageCrop = { ...HALF, rotate: 90 };
    const controlled = vi.fn();
    const next = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" value={turned} onValueChange={controlled} />);
    next.rerender(<ImageCropper label="写真の切り抜き" src="/other.jpg" alt="" value={turned} onValueChange={controlled} />);
    expect(controlled).not.toHaveBeenCalled();
  });

  it('U-60 minSize が 0 や負の数なら 1 画素、数でなければ既定の 16 画素を下限にする。値に数でないものがあれば、絵の全体から直す', () => {
    const { unmount } = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} minSize={0} />);
    for (let i = 0; i < 8; i += 1) fireEvent.keyDown(button('右の辺'), { key: 'ArrowLeft', shiftKey: true });
    expect(pixels()).toEqual([100, 50, 1, 100]);
    // 枠も、1 画素ぶん（400 画素の 0.25%）で止まる（潰れない）
    expect(Number.parseFloat(root().querySelector<HTMLElement>('.g-cropper-frame')?.style.width ?? '')).toBeCloseTo(0.25);
    unmount();
    const negative = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} minSize={-50} />);
    for (let i = 0; i < 8; i += 1) fireEvent.keyDown(button('右の辺'), { key: 'ArrowLeft', shiftKey: true });
    expect(pixels()).toEqual([100, 50, 1, 100]);
    negative.unmount();
    const missing = render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={HALF} minSize={Number.NaN} />);
    for (let i = 0; i < 8; i += 1) fireEvent.keyDown(button('右の辺'), { key: 'ArrowLeft', shiftKey: true });
    expect(pixels()).toEqual([100, 50, 16, 100]);
    missing.unmount();

    // 数でない値は、絵の全体（比率を固定していれば、収まる最大）に直して知らせる
    const onValueChange = vi.fn();
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="" defaultValue={{ ...HALF, x: Number.NaN }} onValueChange={onValueChange} />);
    expect(pixels()).toEqual([0, 0, 400, 200]);
    expect(onValueChange).toHaveBeenLastCalledWith(FULL_CROP, 'conform');
    expect(root().querySelector<HTMLElement>('.g-cropper-frame')?.style.left).toBe('0%');
  });

  it('U-60 英語では、名前と読み上げを英語で出す', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <ImageCropper label="Crop photo" src="/photo.jpg" alt="" defaultValue={HALF} />
      </GassanProvider>,
    );
    expect(button('Crop area')).toHaveAccessibleDescription('Use the arrow keys to move. Hold Shift to move further');
    expect([...document.querySelectorAll('.g-cropper-handle')].map((handle) => handle.getAttribute('aria-label'))).toEqual([
      'Top left corner',
      'Top edge',
      'Top right corner',
      'Right edge',
      'Bottom right corner',
      'Bottom edge',
      'Bottom left corner',
      'Left edge',
    ]);
    expect(within(screen.getByRole('toolbar', { name: 'Crop tools' })).getByRole('button', { name: 'Rotate left 90 degrees' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Position and size (pixels)' })).toBeInTheDocument();
    expect(field('Width').valueAsNumber).toBe(200);
    fireEvent.keyDown(button('Crop area'), { key: 'ArrowRight' });
    expect(document.querySelector('.g-cropper [role="status"]')).toHaveTextContent('200 by 100 pixels, 104 from the left, 50 from the top');
    expect(button('Reset')).toBeInTheDocument();
  });

  it('U-60 data-* と className を器へ渡し、crossOrigin を絵へ渡す', () => {
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="湖と山" className="mine" data-testid="cropper" crossOrigin="anonymous" />);
    expect(screen.getByTestId('cropper')).toBe(root());
    expect(root()).toHaveClass('g-cropper', 'mine');
    expect(within(root()).getByRole('img')).toHaveAttribute('crossorigin', 'anonymous');
  });

  it('U-60 cropPixels は、割合を、回した後の絵の画素に直す', () => {
    expect(cropPixels(FULL_CROP, 400, 200)).toEqual({ x: 0, y: 0, width: 400, height: 200 });
    expect(cropPixels(HALF, 400, 200)).toEqual({ x: 100, y: 50, width: 200, height: 100 });
    // 90 度に回した絵は 200×400
    expect(cropPixels({ ...FULL_CROP, rotate: 90, x: 0.25, y: 0, width: 0.5, height: 1 }, 400, 200)).toEqual({ x: 50, y: 0, width: 100, height: 400 });
    // 丸めても、絵の外へ出ない。幅と高さは 1 画素より小さくならない
    expect(cropPixels({ ...FULL_CROP, x: 0.999, y: 0.999, width: 0.001, height: 0.001 }, 400, 200)).toEqual({ x: 399, y: 199, width: 1, height: 1 });
  });

  it('U-60 renderImage は、切り抜き・回転・反転を Canvas に適用して Blob を返す。長い辺を maxSize に縮め、JPEG は白い地を敷く', async () => {
    const calls: [string, ...unknown[]][] = [];
    const record =
      (name: string) =>
      (...args: unknown[]): void => {
        calls.push([name, ...args]);
      };
    const context = {
      fillStyle: '',
      imageSmoothingQuality: '',
      globalCompositeOperation: 'source-over',
      save: record('save'),
      restore: record('restore'),
      fillRect: record('fillRect'),
      scale: record('scale'),
      translate: record('translate'),
      rotate: record('rotate'),
      drawImage: record('drawImage'),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    const made: HTMLCanvasElement[] = [];
    const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, callback, type) {
      made.push(this);
      callback(new Blob(['x'], { type }));
    });
    const source = Object.assign(document.createElement('canvas'), { width: 400, height: 200 });
    const blob = await renderImage(source, { crop: { ...FULL_CROP, rotate: 90, flipX: true, x: 0.25, y: 0, width: 0.5, height: 1 }, type: 'image/jpeg', quality: 0.9, maxSize: 200 });
    expect(blob.type).toBe('image/jpeg');
    // 回した後の 200×400 から、100×400 を切り抜いて、長い辺を 200 に縮める
    expect(made[0]?.width).toBe(50);
    expect(made[0]?.height).toBe(200);
    expect(context.fillStyle).toBe('#fff');
    expect(context.imageSmoothingQuality).toBe('high');
    // 地は、変形を戻してから、絵の下に敷く
    expect(context.globalCompositeOperation).toBe('destination-over');
    expect(calls).toEqual([
      ['save'],
      ['scale', 0.5, 0.5],
      ['translate', 50, 200],
      ['rotate', Math.PI / 2],
      ['scale', -1, 1],
      ['drawImage', source, -200, -100, 400, 200],
      ['restore'],
      ['fillRect', 0, 0, 50, 200],
    ]);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.9);

    // 切り抜きを渡さなければ、絵の全体を PNG で。地は敷かない
    calls.length = 0;
    const whole = await renderImage(source);
    expect(whole.type).toBe('image/png');
    expect(made[1]?.width).toBe(400);
    expect(calls).toEqual([['save'], ['scale', 1, 1], ['translate', 200, 100], ['rotate', 0], ['scale', 1, 1], ['drawImage', source, -200, -100, 400, 200], ['restore']]);
  });

  it('U-60 renderImage は、キャンバスを使えないとき・書き出せないときに、理由つきで失敗する', async () => {
    const source = Object.assign(document.createElement('canvas'), { width: 400, height: 200 });
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await expect(renderImage(source)).rejects.toThrow('renderImage: 2D のキャンバスを使えない。');
    const context = { fillStyle: '', imageSmoothingQuality: '', save: vi.fn(), restore: vi.fn(), fillRect: vi.fn(), scale: vi.fn(), translate: vi.fn(), rotate: vi.fn(), drawImage: vi.fn() };
    getContext.mockReturnValue(context as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(null));
    await expect(renderImage(source)).rejects.toThrow('renderImage: 絵を書き出せなかった。');
  });

  it('U-60 CSS: 舞台は比率の箱で、枠の外を影で暗くする。つまみの当たりは 48px で、フォーカスの輪は枠の内側の印に出す', () => {
    // 幅は、器の幅と、高さの上限から決まる幅の小さい方。位置は絵の割合なので、文書の向きで入れ替えない
    expect(css).toMatch(/\.g-cropper-stage \{[^}]*direction: ltr;[^}]*overflow: hidden;[^}]*inline-size: min\(100%, calc\(var\(--g-cropper-max-block-size, 26rem\) \* var\(--g-crop-ratio, 1\)\)\);[^}]*aspect-ratio: var\(--g-crop-ratio, auto\);/);
    expect(css).toMatch(/\.g-cropper-stage:not\(\[data-loading\]\) > \.g-cropper-image \{ position: absolute; top: 50%; left: 50%; \}/);
    expect(css).toMatch(/\.g-cropper-frame \{ position: absolute; box-shadow: 0 0 0 100vmax rgb\(0 0 0 \/ 0\.55\); \}/);
    // 引いている間に、ページを送らせない
    expect(css).toMatch(/:is\(\.g-cropper-move, \.g-cropper-handle\) \{[^}]*touch-action: none;/);
    expect(css).toMatch(/\.g-cropper-handle \{ inline-size: 48px; block-size: 48px; \}/);
    expect(css).toMatch(/\.g-cropper-handle\[data-edge="nw"\] \{ --g-crop-corner: top left; top: -24px; left: -24px;/);
    // 印は、角から 3px 内側（当たりの中心 24px + 3px）
    expect(css).toMatch(/\.g-cropper-handle\[data-edge="nw"\]::before \{ top: 27px; left: 27px; \}/);
    // 辺の当たりは、角の当たりの間だけ
    expect(css).toMatch(/\.g-cropper-handle:is\(\[data-edge="n"\], \[data-edge="s"\]\) \{ right: 24px; left: 24px; inline-size: auto;/);
    expect(css).toMatch(/\.g-cropper-handle:focus-visible::before \{ outline: 2px solid var\(--g-focus\); outline-offset: 2px; \}/);
    expect(css).toMatch(/\.g-cropper-move:focus-visible \{ outline: 2px solid var\(--g-focus\); outline-offset: -3px; \}/);
    // 三分割の線は、引いている間と、フォーカスがある間だけ
    expect(css).toMatch(/\.g-cropper-stage\[data-dragging\] \.g-cropper-move::before,\s*\.g-cropper-frame:focus-within > \.g-cropper-move::before \{ opacity: 1; \}/);
    // 数値の欄は、5 桁が見える幅を保てるときだけ横に並べる（狭い器で 1 列、26rem から 2 列、52.5rem から 4 列）
    expect(css).toMatch(/\.g-cropper-fields \{ display: grid; grid-template-columns: minmax\(0, 1fr\); gap: 12px; \}/);
    expect(css).toMatch(/@container \(min-width: 26rem\) \{\s*\.g-cropper-fields \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}\s*\}/);
    expect(css).toMatch(/@container \(min-width: 52\.5rem\) \{\s*\.g-cropper-fields \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); \}\s*\}/);
  });
});
