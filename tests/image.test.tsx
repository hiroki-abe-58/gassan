/**
 * 画像の部品（U-48 ImageZoom・U-49 ImageViewer・U-50 ImageCompare）。
 *
 * jsdom はレイアウトを持たない（絵の大きさ・窓の送り・切り抜きの位置は測れない）。
 * ここでは、役割・名前・状態と、合図（ボタン・キー・ホイール・2 度押し・指・ドラッグ）が拡大率や位置をどう変えるかを見る。
 * 絵の下の点が動かないこと・指で送ること・仕切りを引くことは、ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { GassanProvider, ImageCompare, ImageViewer, ImageZoom, englishLabels, type ViewerImage } from '../src';
import { pressEscape } from './utils';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/* -------------------------------------------------------------------------- */
/* ImageZoom                                                                   */
/* -------------------------------------------------------------------------- */

const zoomRoot = (): HTMLElement => {
  const root = document.querySelector<HTMLElement>('.g-zoom');
  if (!root) throw new Error('器が無い');
  return root;
};
const view = (): HTMLElement => screen.getByRole('group', { name: '表示範囲' });
const level = (): string => zoomRoot().querySelector('.g-zoom-level [aria-hidden="true"]')?.textContent ?? '';
const zoomButton = (name: string): HTMLElement => screen.getByRole('button', { name });

/** 指の合図。jsdom は Touch を作れないので、touches だけを持つ合図を出す。 */
function touch(target: HTMLElement, type: string, points: [number, number][]): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = points.map(([clientX, clientY]) => ({ clientX, clientY }));
  Object.defineProperty(event, 'touches', { value: { length: touches.length, item: (index: number) => touches[index] ?? null } });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

function wheel(target: HTMLElement, init: WheelEventInit): WheelEvent {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

describe('拡大できる画像 / U-48', () => {
  it('U-48 絵は名前のある送れる窓の中にあり、縮小・拡大率・拡大・全体を表示が並ぶ。拡大率 1 では、縮小と全体を表示を押せない', () => {
    render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} />);
    const image = within(view()).getByRole('img', { name: '工場の全景' });
    expect(image).toHaveAttribute('draggable', 'false');
    expect(view()).toHaveAttribute('tabindex', '0');

    const names = within(zoomRoot())
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toEqual(['縮小', '拡大', '全体を表示']);
    expect(zoomButton('縮小')).toHaveAttribute('aria-disabled', 'true');
    expect(zoomButton('全体を表示')).toHaveAttribute('aria-disabled', 'true');
    expect(zoomButton('拡大')).not.toHaveAttribute('aria-disabled');

    // 見えている数は読み上げから隠し、読み上げには「拡大率」を添えて伝える
    expect(level()).toBe('100%');
    const spoken = zoomRoot().querySelector('.g-zoom-level .g-sr-only');
    expect(spoken).toHaveTextContent('拡大率 100%');
    expect(spoken).toHaveAttribute('aria-live', 'polite');

    expect(zoomRoot().style.getPropertyValue('--g-zoom-ratio')).toBe(String(1200 / 900));
    expect(zoomRoot().style.getPropertyValue('--g-zoom-scale')).toBe('1');
    expect(zoomRoot()).not.toHaveAttribute('data-zoomed');
  });

  it('U-48 拡大のボタンで 1.5 倍ずつ大きくなり、上限で止まって押せなくなる。全体を表示で戻る。変わるたびに onScaleChange を呼ぶ', () => {
    const onScaleChange = vi.fn();
    render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} onScaleChange={onScaleChange} />);

    fireEvent.click(zoomButton('拡大'));
    expect(level()).toBe('150%');
    expect(zoomRoot().style.getPropertyValue('--g-zoom-scale')).toBe('1.5');
    expect(zoomRoot()).toHaveAttribute('data-zoomed');
    expect(zoomButton('縮小')).not.toHaveAttribute('aria-disabled');

    fireEvent.click(zoomButton('拡大'));
    fireEvent.click(zoomButton('拡大'));
    fireEvent.click(zoomButton('拡大'));
    expect(level()).toBe('400%');
    expect(zoomButton('拡大')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(zoomButton('拡大'));
    expect(onScaleChange.mock.calls).toEqual([[1.5], [2.25], [3.375], [4]]);

    fireEvent.click(zoomButton('縮小'));
    expect(level()).toBe('267%');
    fireEvent.click(zoomButton('全体を表示'));
    expect(level()).toBe('100%');
    expect(zoomRoot()).not.toHaveAttribute('data-zoomed');
  });

  it('U-48 キー（+ / = / - / 0）で拡大と縮小ができ、修飾キーつきは取らない（ブラウザの拡大に任せる）', () => {
    render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} />);
    expect(fireEvent.keyDown(view(), { key: '+' })).toBe(false);
    expect(level()).toBe('150%');
    fireEvent.keyDown(zoomButton('拡大'), { key: '=' });
    expect(level()).toBe('225%');
    fireEvent.keyDown(view(), { key: '-' });
    expect(level()).toBe('150%');
    fireEvent.keyDown(view(), { key: '0' });
    expect(level()).toBe('100%');

    expect(fireEvent.keyDown(view(), { key: '+', ctrlKey: true })).toBe(true);
    expect(fireEvent.keyDown(view(), { key: '=', metaKey: true })).toBe(true);
    expect(level()).toBe('100%');
  });

  it('U-48 Ctrl / ⌘ とホイールで拡大と縮小をし、ふつうのホイールは取らない（窓とページを送る）', () => {
    render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} />);
    const plain = wheel(view(), { deltaY: -50 });
    expect(plain.defaultPrevented).toBe(false);
    expect(level()).toBe('100%');

    // 1 度に変える量は ±50px 分まで（e^0.5 倍）
    const zoomIn = wheel(view(), { deltaY: -400, ctrlKey: true });
    expect(zoomIn.defaultPrevented).toBe(true);
    expect(level()).toBe(`${String(Math.round(Math.exp(0.5) * 100))}%`);
    wheel(view(), { deltaY: 400, metaKey: true });
    expect(level()).toBe('100%');
    // 行で数えるホイール（deltaMode 1）は、1 行を 16px と数える
    wheel(view(), { deltaY: -1, deltaMode: 1, ctrlKey: true });
    expect(level()).toBe(`${String(Math.round(Math.exp(0.16) * 100))}%`);
  });

  it('U-48 2 度押しで、2 倍と器に収めた大きさを行き来する', () => {
    render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} />);
    fireEvent.dblClick(view(), { clientX: 40, clientY: 30 });
    expect(level()).toBe('200%');
    fireEvent.dblClick(view(), { clientX: 40, clientY: 30 });
    expect(level()).toBe('100%');
  });

  it('U-48 2 本指の間を広げると、その比で拡大する（ページの拡大は止める）。1 本指は取らない（窓を送るのに任せる）', () => {
    render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} />);
    touch(view(), 'touchstart', [[100, 100]]);
    expect(touch(view(), 'touchmove', [[60, 100]]).defaultPrevented).toBe(false);
    touch(view(), 'touchend', []);
    expect(level()).toBe('100%');

    touch(view(), 'touchstart', [
      [100, 100],
      [160, 100],
    ]);
    const moved = touch(view(), 'touchmove', [
      [70, 100],
      [190, 100],
    ]);
    expect(moved.defaultPrevented).toBe(true);
    expect(level()).toBe('200%');
    // 続けて広げても、掴んだときの拡大率からの比で決まる（積み重ねない）
    touch(view(), 'touchmove', [
      [55, 100],
      [205, 100],
    ]);
    expect(level()).toBe('250%');
    touch(view(), 'touchend', []);
    // 離した後の 1 本指は、拡大しない
    touch(view(), 'touchmove', [[10, 100]]);
    expect(level()).toBe('250%');
  });

  it('U-48 拡大している間、マウスで掴んで動かすと窓が送られ、離すと止まる（動きは window で受ける）。拡大率 1 と、指・ペンでは掴まない', () => {
    render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} />);
    const move = (clientX: number, clientY: number): void => {
      fireEvent(window, new PointerEvent('pointermove', { clientX, clientY, pointerType: 'mouse' }));
    };
    // 拡大率 1 では掴まない
    fireEvent.pointerDown(view(), { pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 });
    move(60, 80);
    expect([view().scrollLeft, view().scrollTop]).toEqual([0, 0]);
    fireEvent(window, new PointerEvent('pointerup'));

    fireEvent.click(zoomButton('拡大'));
    view().scrollLeft = 50;
    view().scrollTop = 30;
    fireEvent.pointerDown(view(), { pointerType: 'touch', button: 0, clientX: 100, clientY: 100 });
    move(60, 80);
    expect([view().scrollLeft, view().scrollTop]).toEqual([50, 30]);

    fireEvent.pointerDown(view(), { pointerType: 'mouse', button: 0, clientX: 100, clientY: 100 });
    move(60, 80);
    expect([view().scrollLeft, view().scrollTop]).toEqual([90, 50]);
    fireEvent(window, new PointerEvent('pointerup'));
    move(0, 0);
    expect([view().scrollLeft, view().scrollTop]).toEqual([90, 50]);
  });

  it('U-48 拡大している間、窓の上の矢印・Home・End・Space は外へ伝えない（外の「前へ・次へ」を動かさない）。拡大率 1 のときと、ボタンの上では伝える', () => {
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} />
      </div>,
    );
    fireEvent.keyDown(view(), { key: 'ArrowRight' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);

    fireEvent.click(zoomButton('拡大'));
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', ' ']) fireEvent.keyDown(view(), { key });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(view(), { key: 'Escape' });
    fireEvent.keyDown(zoomButton('拡大'), { key: 'ArrowRight' });
    expect(onKeyDown).toHaveBeenCalledTimes(3);
  });

  it('U-48 scale を渡すと利用側が持ち、1 と上限（maxScale）の間に丸めて描く', () => {
    const onScaleChange = vi.fn();
    const { rerender } = render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} scale={2} onScaleChange={onScaleChange} />);
    expect(level()).toBe('200%');
    fireEvent.click(zoomButton('拡大'));
    expect(onScaleChange).toHaveBeenLastCalledWith(3);
    expect(level()).toBe('200%');

    rerender(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} scale={9} maxScale={3} onScaleChange={onScaleChange} />);
    expect(level()).toBe('300%');
    expect(zoomButton('拡大')).toHaveAttribute('aria-disabled', 'true');
    rerender(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} scale={0.2} onScaleChange={onScaleChange} />);
    expect(level()).toBe('100%');
  });

  it('U-48 大きさを渡さないときは、読み込んだ絵の比率で窓の形を決める（読み込むまでは 4 : 3）', () => {
    render(<ImageZoom src="/a.jpg" alt="縦長の写真" />);
    expect(zoomRoot().style.getPropertyValue('--g-zoom-ratio')).toBe(String(4 / 3));
    const image = screen.getByRole('img', { name: '縦長の写真' });
    Object.defineProperty(image, 'naturalWidth', { configurable: true, value: 600 });
    Object.defineProperty(image, 'naturalHeight', { configurable: true, value: 800 });
    fireEvent.load(image);
    expect(zoomRoot().style.getPropertyValue('--g-zoom-ratio')).toBe('0.75');
  });

  it('U-48 利用側が受け入れなかった拡大は、積み上げない（次も、いまの拡大率から数える）。断られた回に覚えた位置も捨てる', () => {
    const onScaleChange = vi.fn();
    const { rerender } = render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} scale={1} onScaleChange={onScaleChange} />);
    fireEvent.click(zoomButton('拡大'));
    fireEvent.click(zoomButton('拡大'));
    fireEvent.keyDown(view(), { key: '+' });
    wheel(view(), { deltaY: -400, ctrlKey: true });
    wheel(view(), { deltaY: -400, ctrlKey: true });
    expect(onScaleChange.mock.calls).toEqual([[1.5], [1.5], [1.5], [Math.exp(0.5)], [Math.exp(0.5)]]);
    expect(level()).toBe('100%');

    // 後から外で拡大率が変わっても、断られた回の位置へは送らない
    Object.defineProperty(within(view()).getByRole('img'), 'offsetWidth', { configurable: true, value: 400 });
    view().scrollLeft = 10;
    rerender(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} scale={2} onScaleChange={onScaleChange} />);
    expect(level()).toBe('200%');
    expect(view().scrollLeft).toBe(10);
  });

  it('U-48 数でない拡大率は 1、数でない上限は既定の 4 として扱う。1 より小さい上限は 1 にする（器より小さくしない）', () => {
    const onScaleChange = vi.fn();
    const { unmount } = render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} defaultScale={Number.NaN} onScaleChange={onScaleChange} />);
    expect(level()).toBe('100%');
    expect(zoomRoot().style.getPropertyValue('--g-zoom-scale')).toBe('1');
    expect(zoomRoot().querySelector('[aria-live]')).toHaveTextContent('拡大率 100%');
    fireEvent.click(zoomButton('拡大'));
    expect(onScaleChange).toHaveBeenLastCalledWith(1.5);
    expect(level()).toBe('150%');
    unmount();

    const wide = render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} scale={9} maxScale={Number.NaN} />);
    expect(level()).toBe('400%');
    expect(zoomButton('拡大')).toHaveAttribute('aria-disabled', 'true');
    wide.unmount();

    render(<ImageZoom src="/a.jpg" alt="工場の全景" width={1200} height={900} maxScale={0.5} onScaleChange={onScaleChange} />);
    expect(level()).toBe('100%');
    expect(zoomRoot().style.getPropertyValue('--g-zoom-scale')).toBe('1');
    expect(zoomButton('拡大')).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-48 data-* と className を器へ渡し、文言は GassanProvider の言語に従う', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <ImageZoom src="/a.jpg" alt="Factory" width={1200} height={900} data-testid="zoom" className="mine" />
      </GassanProvider>,
    );
    expect(screen.getByTestId('zoom')).toHaveClass('g-zoom', 'mine');
    expect(screen.getByRole('group', { name: 'Image view' })).toBeInTheDocument();
    expect(
      within(zoomRoot())
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Zoom out', 'Zoom in', 'Fit to view']);
    expect(zoomRoot().querySelector('.g-zoom-level .g-sr-only')).toHaveTextContent('Zoom 100%');
  });

  it('U-48 CSS: 器に収めた大きさは container の単位で決め、拡大は幅に拡大率を掛けるだけ。絵は auto の margin で真ん中に置き、1 本指は窓を送る', () => {
    expect(css).toMatch(/\.g-zoom-view \{ container-type: size; aspect-ratio: var\(--g-zoom-ratio\);/);
    const image = /\.g-zoom-image \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(image).toContain('inline-size: calc(min(100cqi, 100cqb * var(--g-zoom-ratio)) * var(--g-zoom-scale));');
    expect(image).toContain('max-inline-size: none;');
    expect(image).toContain('margin: auto;');
    expect(css).toMatch(/\.g-zoom-view > \.g-zoom-canvas \{[^}]*touch-action: pan-x pan-y;/);
    expect(css).toContain('.g-zoom[data-zoomed] .g-zoom-canvas { cursor: grab; }');
  });
});

/* -------------------------------------------------------------------------- */
/* ImageViewer                                                                 */
/* -------------------------------------------------------------------------- */

const PHOTOS: ViewerImage[] = [
  { src: '/1.jpg', alt: '正面', caption: '正面から', width: 1200, height: 900 },
  { src: '/2.jpg', alt: '側面', width: 1200, height: 900 },
  { src: '/3.jpg', alt: '背面', width: 900, height: 1200 },
  { src: '/4.jpg', alt: '付属品', caption: '付属のケーブル', width: 1200, height: 900 },
];

const track = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.g-viewer-track');
  if (!element) throw new Error('列が無い');
  return element;
};
const slides = (): HTMLElement[] => [...track().children] as HTMLElement[];
const count = (): string => document.querySelector('.g-viewer-count [aria-hidden="true"]')?.textContent ?? '';
const slideLevel = (at: number): string => slides()[at]?.querySelector('.g-zoom-level [aria-hidden="true"]')?.textContent ?? '';
const navButton = (name: string): HTMLElement => {
  const nav = document.querySelector<HTMLElement>('.g-viewer-nav');
  if (!nav) throw new Error('前へ・次へが無い');
  return within(nav).getByRole('button', { name });
};

describe('画像のビューア / U-49', () => {
  it('U-49 窓いっぱいの表示のモーダルで、題は label。絵は位置の名前を持つ図で、読み込むのはいまの 1 枚と両隣だけ。見えていない絵は inert', () => {
    render(<ImageViewer open onOpenChange={() => {}} label="商品の写真" images={PHOTOS} index={1} data-testid="viewer" />);
    const dialog = screen.getByRole('dialog', { name: '商品の写真' });
    expect(dialog).toHaveAttribute('data-testid', 'viewer');
    expect(dialog).toHaveAttribute('data-kind', 'view');
    expect(dialog).toHaveAttribute('data-size', 'full');
    expect(screen.getByRole('heading', { name: '商品の写真' })).toBeInTheDocument();

    expect(track()).toHaveAttribute('tabindex', '0');
    expect(track()).toHaveAttribute('aria-label', '商品の写真');
    expect(slides().map((slide) => [slide.tagName, slide.getAttribute('role'), slide.getAttribute('aria-label')])).toEqual([
      ['FIGURE', 'group', '4件中1件目'],
      ['FIGURE', 'group', '4件中2件目'],
      ['FIGURE', 'group', '4件中3件目'],
      ['FIGURE', 'group', '4件中4件目'],
    ]);
    expect(slides().map((slide) => slide.querySelector('img')?.getAttribute('alt') ?? null)).toEqual(['正面', '側面', '背面', null]);
    expect(slides().map((slide) => slide.inert)).toEqual([true, false, true, true]);
    expect(slides()[0]?.querySelector('figcaption')).toHaveTextContent('正面から');

    expect(count()).toBe('2 / 4');
    const spoken = document.querySelector('.g-viewer-count .g-sr-only');
    expect(spoken).toHaveTextContent('4件中2件目');
    expect(spoken).toHaveAttribute('aria-live', 'polite');
  });

  it('U-49 次へ・前へ・矢印・Home・End で絵を送り、端では押せない。送ると拡大を解き、onIndexChange を呼ぶ（開いたときは呼ばない）', () => {
    const onIndexChange = vi.fn();
    render(<ImageViewer open onOpenChange={() => {}} label="商品の写真" images={PHOTOS} onIndexChange={onIndexChange} />);
    expect(count()).toBe('1 / 4');
    expect(onIndexChange).not.toHaveBeenCalled();
    expect(navButton('前へ')).toHaveAttribute('aria-disabled', 'true');

    const current = slides()[0];
    if (!current) throw new Error('絵が無い');
    fireEvent.click(within(current).getByRole('button', { name: '拡大' }));
    expect(slideLevel(0)).toBe('150%');

    fireEvent.click(navButton('次へ'));
    expect(count()).toBe('2 / 4');
    expect(slides().map((slide) => slide.inert)).toEqual([true, false, true, true]);
    expect([slideLevel(0), slideLevel(1)]).toEqual(['100%', '100%']);

    expect(fireEvent.keyDown(track(), { key: 'ArrowRight' })).toBe(false);
    expect(count()).toBe('3 / 4');
    fireEvent.keyDown(track(), { key: 'ArrowLeft' });
    expect(count()).toBe('2 / 4');
    fireEvent.keyDown(track(), { key: 'End' });
    expect(count()).toBe('4 / 4');
    expect(navButton('次へ')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.keyDown(track(), { key: 'ArrowRight' });
    expect(count()).toBe('4 / 4');
    fireEvent.keyDown(track(), { key: 'Home' });
    expect(count()).toBe('1 / 4');
    fireEvent.click(navButton('前へ'));
    expect(count()).toBe('1 / 4');
    // 修飾キーつきは取らない（ブラウザの「戻る」など）
    expect(fireEvent.keyDown(track(), { key: 'ArrowRight', altKey: true })).toBe(true);
    expect(count()).toBe('1 / 4');

    expect(onIndexChange.mock.calls).toEqual([[1], [2], [1], [3], [0]]);
  });

  it('U-49 利用側が index を変えると、その絵へ送る（onIndexChange は呼ばない）。知らせた値をそのまま渡し返しても、送り直さない', async () => {
    const onIndexChange = vi.fn();
    function Harness({ asked }: { asked?: number }): ReactNode {
      const [index, setIndex] = useState(0);
      return (
        <ImageViewer
          open
          onOpenChange={() => {}}
          label="商品の写真"
          images={PHOTOS}
          index={asked ?? index}
          onIndexChange={(next) => {
            onIndexChange(next);
            setIndex(next);
          }}
        />
      );
    }
    const { rerender } = render(<Harness asked={3} />);
    expect(count()).toBe('4 / 4');
    rerender(<Harness asked={1} />);
    expect(count()).toBe('2 / 4');
    expect(onIndexChange).not.toHaveBeenCalled();

    // 指で送った位置を読んで知らせ、利用側がその値を渡し返す。そこへ scrollTo を返すと、スクロールと綱引きになる
    rerender(<Harness />);
    expect(count()).toBe('1 / 4');
    const scrollTo = vi.fn();
    Object.defineProperty(track(), 'scrollTo', { configurable: true, value: scrollTo });
    Object.defineProperty(track(), 'clientWidth', { configurable: true, value: 500 });
    slides().forEach((slide, at) => {
      Object.defineProperty(slide, 'offsetLeft', { configurable: true, value: at * 500 });
      Object.defineProperty(slide, 'offsetWidth', { configurable: true, value: 500 });
    });
    track().scrollLeft = 1000;
    fireEvent.scroll(track());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40));
    });
    expect(count()).toBe('3 / 4');
    expect(onIndexChange.mock.calls).toEqual([[2]]);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('U-49 絵の数が減って位置が詰まるのと、利用側が index を変えるのが重なっても、頼まれた絵へ送るだけで、知らせ合いにならない', () => {
    const onIndexChange = vi.fn();
    function Harness({ images, asked }: { images: readonly ViewerImage[]; asked: number }): ReactNode {
      // 知らせを受けたら、その位置を渡し返す利用側（写真の組を替える商品のページと同じ持ち方）
      const [state, setState] = useState({ asked, index: asked });
      return (
        <ImageViewer
          open
          onOpenChange={() => {}}
          label="商品の写真"
          images={images}
          index={state.asked === asked ? state.index : asked}
          onIndexChange={(next) => {
            onIndexChange(next);
            // 直す前は、詰まった位置の知らせと、頼まれた位置への送りが、互いを起こし続けた。固まらせずに落とすために、回数で打ち切る
            if (onIndexChange.mock.calls.length < 20) setState({ asked, index: next });
          }}
        />
      );
    }
    const { rerender } = render(<Harness images={PHOTOS} asked={3} />);
    expect(count()).toBe('4 / 4');
    rerender(<Harness images={PHOTOS.slice(0, 2)} asked={0} />);
    expect(count()).toBe('1 / 2');
    expect(onIndexChange).not.toHaveBeenCalled();

    // 絵だけが減って位置が詰まったときは、詰まった位置を知らせる（利用側の知らない位置になった）
    rerender(<Harness images={PHOTOS.slice(0, 2)} asked={1} />);
    expect(count()).toBe('2 / 2');
    expect(onIndexChange).not.toHaveBeenCalled();
    rerender(<Harness images={PHOTOS.slice(0, 1)} asked={1} />);
    expect(onIndexChange.mock.calls).toEqual([[0]]);
  });

  it('U-49 開いたときのフォーカスは絵の列に置く。拡大している間の窓の上の矢印は、絵を送らない', () => {
    render(<ImageViewer open onOpenChange={() => {}} label="商品の写真" images={PHOTOS} />);
    expect(track()).toHaveFocus();

    const current = slides()[0];
    if (!current) throw new Error('絵が無い');
    const window = within(current).getByRole('group', { name: '表示範囲' });
    fireEvent.keyDown(window, { key: '+' });
    expect(slideLevel(0)).toBe('150%');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(count()).toBe('1 / 4');
    // 列そのものの上の矢印は、絵を送る
    fireEvent.keyDown(track(), { key: 'ArrowRight' });
    expect(count()).toBe('2 / 4');
  });

  it('U-49 絵が 1 枚なら「前へ・次へ」と数を出さず、絵が無ければ列を描かない。maxScale は絵へ渡す', () => {
    const { rerender } = render(<ImageViewer open onOpenChange={() => {}} label="商品の写真" images={PHOTOS.slice(0, 1)} maxScale={1.5} />);
    expect(document.querySelector('.g-viewer-nav')).toBeNull();
    expect(slides()).toHaveLength(1);
    fireEvent.keyDown(track(), { key: 'ArrowRight' });
    expect(slides()[0]?.inert).toBe(false);
    const only = slides()[0];
    if (!only) throw new Error('絵が無い');
    fireEvent.click(within(only).getByRole('button', { name: '拡大' }));
    expect(within(only).getByRole('button', { name: '拡大' })).toHaveAttribute('aria-disabled', 'true');

    rerender(<ImageViewer open onOpenChange={() => {}} label="商品の写真" images={[]} />);
    expect(document.querySelector('.g-viewer-stage')).toBeNull();
    expect(screen.getByRole('dialog', { name: '商品の写真' })).toBeInTheDocument();
  });

  it('U-49 Esc と閉じるボタンで閉じ、理由が届く。閉じ切ると作り直され、次に開くと、渡した index から拡大なしで始まる', async () => {
    const onOpenChange = vi.fn();
    function Harness(): ReactNode {
      const [open, setOpen] = useState(true);
      const [start, setStart] = useState(0);
      return (
        <>
          <button
            type="button"
            onClick={() => {
              setStart(2);
              setOpen(true);
            }}
          >
            3 枚目を開く
          </button>
          <ImageViewer
            open={open}
            onOpenChange={(next, reason) => {
              onOpenChange(next, reason);
              setOpen(next);
            }}
            label="商品の写真"
            images={PHOTOS}
            index={start}
          />
        </>
      );
    }
    render(<Harness />);
    const dialog = screen.getByRole<HTMLDialogElement>('dialog', { name: '商品の写真' });
    fireEvent.click(navButton('次へ'));
    const current = slides()[1];
    if (!current) throw new Error('絵が無い');
    fireEvent.click(within(current).getByRole('button', { name: '拡大' }));
    expect([count(), slideLevel(1)]).toEqual(['2 / 4', '150%']);

    act(() => {
      pressEscape(dialog);
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(false, 'esc');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 250));
    });

    fireEvent.click(screen.getByRole('button', { name: '3 枚目を開く', hidden: true }));
    expect([count(), slideLevel(2)]).toEqual(['3 / 4', '100%']);
    expect(slides().map((slide) => slide.inert)).toEqual([true, true, false, true]);

    fireEvent.click(within(dialog).getByRole('button', { name: '閉じる' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false, 'close-button');
  });

  it('U-49 開くまでは、絵を置かない（閉じた窓の中の絵も、ブラウザは読み込む）。開くと、いまの 1 枚と両隣を置き、閉じている途中は置いたまま、閉じ切ると、また置かない', async () => {
    function Harness(): ReactNode {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            開く
          </button>
          <ImageViewer open={open} onOpenChange={setOpen} label="商品の写真" images={PHOTOS} index={1} />
        </>
      );
    }
    render(<Harness />);
    const placed = (): (string | null)[] => slides().map((slide) => slide.querySelector('img')?.getAttribute('alt') ?? null);
    expect(placed()).toEqual([null, null, null, null]);

    fireEvent.click(screen.getByRole('button', { name: '開く' }));
    expect(placed()).toEqual(['正面', '側面', '背面', null]);

    act(() => {
      pressEscape(screen.getByRole<HTMLDialogElement>('dialog', { name: '商品の写真' }));
    });
    expect(placed()).toEqual(['正面', '側面', '背面', null]);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 250));
    });
    expect(placed()).toEqual([null, null, null, null]);
  });

  it('U-49 CSS: 絵の列は scroll-snap の横の列で、1 枚が列の幅を取る。舞台はパネルの本文の行に置き、絵の窓は比率ではなく残りの高さを取る', () => {
    const rule = /\.g-viewer-track \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toContain('grid-auto-columns: 100%;');
    expect(rule).toContain('scroll-snap-type: x mandatory;');
    expect(rule).toContain('overscroll-behavior-x: contain;');
    expect(rule).toContain('scrollbar-width: none;');
    expect(css).toMatch(/\.g-viewer-slide \{[^}]*scroll-snap-align: center;/);
    expect(css).toContain('.g-panel > .g-viewer-stage { grid-row: 2; grid-column: 1; }');
    expect(css).toContain('.g-viewer-slide > .g-zoom > .g-zoom-view { aspect-ratio: auto; }');
    expect(css).toContain('.g-viewer-track:focus-visible { outline: 2px solid var(--g-focus); outline-offset: -2px; }');
  });
});

/* -------------------------------------------------------------------------- */
/* ImageCompare                                                                */
/* -------------------------------------------------------------------------- */

const BEFORE = { src: '/before.jpg', alt: '補正する前の写真' };
const AFTER = { src: '/after.jpg', alt: '補正した後の写真' };
const compare = (name = '色の補正'): HTMLElement => screen.getByRole('group', { name });

describe('前後の比較 / U-50', () => {
  it('U-50 器は名前のあるまとまりで、前の絵・後の絵の順に並ぶ。仕切りは slider で、位置を「前 50%・後 50%」と読み上げる。札とつまみは飾り', () => {
    render(<ImageCompare label="色の補正" before={BEFORE} after={AFTER} />);
    expect(
      within(compare())
        .getAllByRole('img')
        .map((image) => image.getAttribute('alt')),
    ).toEqual(['補正する前の写真', '補正した後の写真']);

    const slider = within(compare()).getByRole('slider', { name: '仕切りの位置' });
    expect(slider).toHaveAttribute('type', 'range');
    expect(slider).toHaveValue('50');
    expect(slider).toHaveAttribute('aria-valuetext', '前 50%・後 50%');
    expect([slider.getAttribute('min'), slider.getAttribute('max'), slider.getAttribute('step')]).toEqual(['0', '100', '1']);

    const tags = [...compare().querySelectorAll('.g-image-compare-tag')];
    expect(tags.map((tag) => [tag.textContent, tag.getAttribute('aria-hidden')])).toEqual([
      ['前', 'true'],
      ['後', 'true'],
    ]);
    // 後の札は、後の絵と一緒に切り抜かれる
    expect(tags[1]?.parentElement).toHaveClass('g-image-compare-after');
    expect(compare().querySelector('.g-image-compare-grip')).toHaveAttribute('aria-hidden', 'true');
    expect(compare().style.getPropertyValue('--g-compare-at')).toBe('50%');
    expect(compare().style.getPropertyValue('--g-ratio')).toBe('');
  });

  it('U-50 仕切りを動かすと、切り抜きの位置と読み上げが付いてきて、onValueChange を呼ぶ。value を渡すと利用側が持つ', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ImageCompare label="色の補正" before={BEFORE} after={AFTER} defaultValue={40} onValueChange={onValueChange} />);
    const slider = (): HTMLElement => within(compare()).getByRole('slider');
    expect(slider()).toHaveAttribute('aria-valuetext', '前 40%・後 60%');
    fireEvent.change(slider(), { target: { value: '25' } });
    expect(onValueChange).toHaveBeenLastCalledWith(25);
    expect(compare().style.getPropertyValue('--g-compare-at')).toBe('25%');
    expect(slider()).toHaveAttribute('aria-valuetext', '前 25%・後 75%');

    rerender(<ImageCompare label="色の補正" before={BEFORE} after={AFTER} value={80} onValueChange={onValueChange} />);
    expect(compare().style.getPropertyValue('--g-compare-at')).toBe('80%');
    fireEvent.change(slider(), { target: { value: '10' } });
    expect(onValueChange).toHaveBeenLastCalledWith(10);
    expect(compare().style.getPropertyValue('--g-compare-at')).toBe('80%');
  });

  it('U-50 範囲の外の位置は 0〜100 に収め、数でない位置は 50 として扱う（切り抜き・つまみ・読み上げをそろえる）', () => {
    const { rerender } = render(<ImageCompare label="色の補正" before={BEFORE} after={AFTER} value={150} />);
    const slider = (): HTMLElement => within(compare()).getByRole('slider');
    const shown = (): (string | null)[] => [compare().style.getPropertyValue('--g-compare-at'), (slider() as HTMLInputElement).value, slider().getAttribute('aria-valuetext')];
    expect(shown()).toEqual(['100%', '100', '前 100%・後 0%']);
    rerender(<ImageCompare label="色の補正" before={BEFORE} after={AFTER} value={-20} />);
    expect(shown()).toEqual(['0%', '0', '前 0%・後 100%']);
    rerender(<ImageCompare label="色の補正" before={BEFORE} after={AFTER} value={Number.NaN} />);
    expect(shown()).toEqual(['50%', '50', '前 50%・後 50%']);
  });

  it('U-50 札の文言と比率を変えられ、data-* と className を器へ渡す。文言は GassanProvider の言語に従う', () => {
    const { rerender } = render(
      <ImageCompare label="ノイズの除去" before={{ ...BEFORE, label: '元の音' }} after={{ ...AFTER, label: '除去後' }} ratio="4 / 3" data-testid="compare" className="mine" />,
    );
    expect(screen.getByTestId('compare')).toHaveClass('g-image-compare', 'mine');
    expect(compare('ノイズの除去').style.getPropertyValue('--g-ratio')).toBe('4 / 3');
    expect(within(compare('ノイズの除去')).getByRole('slider')).toHaveAttribute('aria-valuetext', '元の音 50%・除去後 50%');
    expect([...compare('ノイズの除去').querySelectorAll('.g-image-compare-tag')].map((tag) => tag.textContent)).toEqual(['元の音', '除去後']);

    rerender(
      <GassanProvider labels={englishLabels}>
        <ImageCompare label="Color grading" before={BEFORE} after={AFTER} />
      </GassanProvider>,
    );
    const slider = within(compare('Color grading')).getByRole('slider', { name: 'Divider position' });
    expect(slider).toHaveAttribute('aria-valuetext', 'Before 50%, After 50%');
  });

  it('U-50 CSS: 後の絵は、仕切りから終わりの端までの切り抜きの中に、器と同じ幅で重ねる。range は全体に重ねて両側へつまみの半分ずつ広げ、つまみは器の高さ。フォーカスの輪はつまみの印に出す', () => {
    expect(css).toMatch(/\.g-image-compare \{[^}]*container-type: size;[^}]*aspect-ratio: var\(--g-ratio, 16 \/ 9\);[^}]*overflow: hidden;/);
    expect(css).toContain('.g-image-compare-after { position: absolute; inset-block: 0; inset-inline: var(--g-compare-at) 0; overflow: hidden; }');
    expect(css).toMatch(/\.g-image-compare-image \{[^}]*inset-inline-end: 0; inline-size: 100cqi; max-inline-size: none;[^}]*object-fit: cover;/);
    const range = /\.g-image-compare-range \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(range).toContain('inset-inline-start: calc(var(--g-tap) / -2);');
    expect(range).toContain('inline-size: calc(100% + var(--g-tap));');
    expect(range).toContain('opacity: 0;');
    // 縦に送る指は、ページへ渡す
    expect(range).toContain('touch-action: pan-y;');
    expect(css).toContain('.g-image-compare-range::-webkit-slider-thumb { appearance: none; inline-size: var(--g-tap); block-size: 100cqb; }');
    expect(css).toContain('.g-image-compare-range::-moz-range-thumb { inline-size: var(--g-tap); block-size: 100cqb; border: 0; }');
    expect(css).toContain('.g-image-compare:has(> .g-image-compare-range:focus-visible) > .g-image-compare-grip > svg { outline: 2px solid var(--g-focus); outline-offset: 2px; }');
    expect(css).toMatch(/\.g-image-compare-grip \{[^}]*inset-inline-start: var\(--g-compare-at\);[^}]*place-content: center;/);
  });
});
