/**
 * scroll-snap の横の列の、位置の読み取りと移動（useSnapTrack。カルーセル U-28 とモーダルのギャラリー B-12 が共有）。
 *
 * jsdom はレイアウトを持たないので、列の幅・項目の位置・scrollTo を与えて、
 * 「いつ動かすか・いつ位置を読むか」だけを見る。実際の送り方は、ブラウザで確かめる（VERIFICATION.md）。
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Carousel, Modal } from '../src';
import { emitResize, renderModal } from './utils';

const ITEMS = [
  { id: 'a', content: <p>A</p> },
  { id: 'b', content: <p>B</p> },
  { id: 'c', content: <p>C</p> },
];

const SLIDE = 500;

interface Layout {
  track: HTMLElement;
  scrollTo: ReturnType<typeof vi.fn>;
  /** 列の幅を変える（0 は、測れない間）。 */
  resize: (width: number) => void;
  /** 列をその位置まで送り、位置の読み取り（次のフレーム）が済むまで待つ。 */
  scroll: (left: number) => Promise<void>;
}

/** 列に、幅 SLIDE の項目が横に並んだ幾何を与える。 */
function layout(track: HTMLElement, width: number): Layout {
  const size = { width };
  Object.defineProperty(track, 'clientWidth', { configurable: true, get: () => size.width });
  [...track.children].forEach((child, at) => {
    Object.defineProperty(child, 'offsetLeft', { configurable: true, get: () => at * SLIDE });
    Object.defineProperty(child, 'offsetWidth', { configurable: true, get: () => SLIDE });
  });
  const scrollTo = vi.fn();
  Object.defineProperty(track, 'scrollTo', { configurable: true, value: scrollTo });
  return {
    track,
    scrollTo,
    resize: (next) => {
      size.width = next;
      act(() => {
        emitResize(track);
      });
    },
    scroll: async (left) => {
      track.scrollLeft = left;
      fireEvent.scroll(track);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 40));
      });
    },
  };
}

const carouselTrack = (): HTMLElement => {
  const track = screen.getByRole('region', { name: 'お知らせ' }).querySelector<HTMLElement>('.g-carousel-track');
  if (!track) throw new Error('列が無い');
  return track;
};
const currentDot = (): number =>
  within(screen.getByRole('group', { name: 'スライドを選ぶ' }))
    .getAllByRole('button')
    .findIndex((dot) => dot.getAttribute('aria-current') === 'true');

describe('横の列の位置 / U-28 B-12', () => {
  it('U-28 指示で滑らかに送っている途中の位置は読まず、今の点と onIndexChange が行き戻りしない。着いた後と、行き先から遠ざかったとき（指の割り込み）は、位置を読む', async () => {
    const onIndexChange = vi.fn();
    render(<Carousel label="お知らせ" items={ITEMS} onIndexChange={onIndexChange} />);
    const { scrollTo, scroll } = layout(carouselTrack(), SLIDE);
    const next = screen.getByRole('button', { name: '次へ' });

    fireEvent.click(next);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: SLIDE, behavior: 'smooth' });
    // 出発点の近くと、半分の手前。ここを「いまの位置」と読むと、今の点が 0 へ戻ってから 1 へ進む
    await scroll(20);
    await scroll(240);
    expect(currentDot()).toBe(1);
    expect(onIndexChange.mock.calls).toEqual([[1]]);
    await scroll(SLIDE);
    expect(currentDot()).toBe(1);
    expect(onIndexChange.mock.calls).toEqual([[1]]);

    // 着いた後は、指で送った位置を読む
    await scroll(0);
    expect(currentDot()).toBe(0);
    expect(onIndexChange.mock.calls).toEqual([[1], [0]]);

    // 送っている途中で指が割り込み、行き先から遠ざかる
    fireEvent.click(next);
    await scroll(200);
    expect(currentDot()).toBe(1);
    await scroll(120);
    expect(currentDot()).toBe(0);
    expect(onIndexChange.mock.calls).toEqual([[1], [0], [1], [0]]);
  });

  it('U-28 測れない間（幅 0。閉じた窓の中など）の指示は動かさずに置き、測れるようになったら、いまの位置へ置き直す。幅が変わっただけでは置き直さない', () => {
    render(<Carousel label="お知らせ" items={ITEMS} defaultIndex={2} />);
    const { scrollTo, resize } = layout(carouselTrack(), 0);

    fireEvent.click(screen.getByRole('button', { name: '前へ' }));
    expect(currentDot()).toBe(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: SLIDE, behavior: 'auto' });

    scrollTo.mockClear();
    resize(SLIDE);
    expect(scrollTo.mock.calls).toEqual([[{ left: SLIDE, behavior: 'auto' }]]);

    scrollTo.mockClear();
    resize(SLIDE * 2);
    expect(scrollTo).not.toHaveBeenCalled();

    // 測れる間の指示は、滑らかに送る
    fireEvent.click(screen.getByRole('button', { name: '次へ' }));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: SLIDE * 2, behavior: 'smooth' });
  });

  it('B-12 閉じた窓の中で作られたギャラリーは、開いて測れるようになったときに、initialIndex の位置へ置く', () => {
    const { setOpen } = renderModal({
      label: 'テスト',
      initialOpen: false,
      children: (
        <Modal.Body>
          <Modal.Gallery label="作品の写真" items={ITEMS} initialIndex={2} />
        </Modal.Body>
      ),
    });
    const track = document.querySelector<HTMLElement>('.g-gallery-track');
    if (!track) throw new Error('列が無い');
    const { scrollTo, resize } = layout(track, 0);

    act(() => setOpen(true));
    // 開いただけでは、まだ測れていない（位置は、数の上だけで 3 枚目）
    expect(scrollTo).not.toHaveBeenCalled();
    resize(SLIDE);
    expect(scrollTo.mock.calls).toEqual([[{ left: SLIDE * 2, behavior: 'auto' }]]);
    expect(screen.getByRole('group', { name: '3件中3件目' })).toHaveAttribute('aria-current', 'true');
  });
});
