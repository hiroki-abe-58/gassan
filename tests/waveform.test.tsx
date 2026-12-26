/**
 * 波形（U-69）と、音声から山を読む関数（readAudioPeaks）。
 *
 * 見た目（山の形・線の位置・摘みの位置）は CSS と SVG なので、ヘッドレス Chrome で確かめる。
 * ここでは、役割・名前・読み上げる値・渡す値と、山の計算を確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, Waveform, englishLabels, readAudioPeaks } from '../src';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const PEAKS = [0.1, 0.5, 1, 0.25, 0, 0.8];
const stageOf = (root: HTMLElement): HTMLElement => {
  const stage = root.querySelector<HTMLElement>('.g-waveform-stage');
  if (!stage) throw new Error('stage not found');
  return stage;
};

describe('Waveform（U-69）', () => {
  it('U-69 山だけなら 1 枚の絵で、名前を持ち、山ごとに 1 本の棒を描く', () => {
    render(<Waveform label="インタビューの音声" peaks={PEAKS} duration={60} />);
    const root = screen.getByRole('img', { name: 'インタビューの音声' });
    expect(root).toHaveClass('g-waveform');
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    const svg = root.querySelector('svg.g-waveform-peaks');
    expect(svg).toHaveAttribute('viewBox', '0 0 6 2');
    expect(svg).toHaveAttribute('preserveAspectRatio', 'none');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    const d = svg?.querySelector('path')?.getAttribute('d') ?? '';
    expect(d.match(/M/g)).toHaveLength(6);
    // 山 1 は面いっぱい（上の端 0 から高さ 2）、山 0.5 は真ん中の半分
    expect(d).toContain('M2.15 0h0.7v2h-0.7z');
    expect(d).toContain('M1.15 0.5h0.7v1h-0.7z');
    expect(root.querySelector('.g-waveform-playhead')).not.toBeInTheDocument();
    expect(root.querySelector('.g-waveform-times')).not.toBeInTheDocument();
    expect(root).not.toHaveAttribute('data-range');
  });

  it('U-69 無音の所にも細い線を残し、1 を越える山は面の中に収める', () => {
    const { container } = render(<Waveform label="音声" peaks={[0, 1.6]} duration={10} />);
    const d = container.querySelector('path')?.getAttribute('d') ?? '';
    expect(d).toContain('M0.15 0.98h0.7v0.04h-0.7z');
    expect(d).toContain('M1.15 0h0.7v2h-0.7z');
  });

  it('U-69 数でない山（NaN）は無音と同じ細い線にし、後ろの山を描き続ける', () => {
    // 無音の音声を「いちばん大きい山」で割って均すと、0 / 0 で全部が NaN になる。path の中に NaN が入ると、そこから先が描かれない
    const { container } = render(<Waveform label="音声" peaks={[Number.NaN, 0.5]} duration={10} />);
    const d = container.querySelector('path')?.getAttribute('d') ?? '';
    expect(d).not.toContain('NaN');
    expect(d).toBe('M0.15 0.98h0.7v0.04h-0.7zM1.15 0.5h0.7v1h-0.7z');
  });

  it('U-69 山が無い間は、平らな線を出す印を付ける', () => {
    const { container, rerender } = render(<Waveform label="音声" peaks={[]} duration={10} />);
    expect(stageOf(container)).toHaveAttribute('data-empty');
    expect(container.querySelector('path')).toHaveAttribute('d', '');
    rerender(<Waveform label="音声" peaks={PEAKS} duration={10} />);
    expect(stageOf(container)).not.toHaveAttribute('data-empty');
  });

  it('U-69 再生位置を渡すと、位置の線と、そこまでの塗りを出す（動かせないので、絵のまま）', () => {
    const { container } = render(<Waveform label="音声" peaks={PEAKS} duration={60} currentTime={15} />);
    expect(screen.getByRole('img', { name: '音声' })).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(stageOf(container).style.getPropertyValue('--g-wave-at')).toBe('25%');
    expect(container.querySelector('.g-waveform-playhead')).toHaveAttribute('aria-hidden', 'true');
    // 塗りは、同じ形をもう一度使う（形は 1 つだけ持つ）
    const id = container.querySelector('path')?.getAttribute('id') ?? '';
    expect(id).not.toBe('');
    expect(container.querySelector('.g-waveform-played use')).toHaveAttribute('href', `#${id}`);
    expect(container.querySelectorAll('path')).toHaveLength(1);
  });

  it('U-69 再生位置が長さの外でも、線は面の中に収める', () => {
    const { container, rerender } = render(<Waveform label="音声" peaks={PEAKS} duration={60} currentTime={90} />);
    expect(stageOf(container).style.getPropertyValue('--g-wave-at')).toBe('100%');
    rerender(<Waveform label="音声" peaks={PEAKS} duration={60} currentTime={-3} />);
    expect(stageOf(container).style.getPropertyValue('--g-wave-at')).toBe('0%');
  });

  it('U-69 onSeek を渡すと、波形の全体が再生位置のスライダーになり、動かした秒を知らせる', () => {
    const onSeek = vi.fn();
    render(<Waveform label="音声" peaks={PEAKS} duration={90} currentTime={15} onSeek={onSeek} />);
    expect(screen.getByRole('group', { name: '音声' })).toBeInTheDocument();
    const seek = screen.getByRole('slider', { name: '再生位置' });
    expect(seek).toHaveClass('g-waveform-seek');
    expect(seek).toHaveAttribute('min', '0');
    expect(seek).toHaveAttribute('max', '90');
    expect(seek).toHaveAttribute('step', '0.1');
    expect(seek).toHaveValue('15');
    expect(seek).toHaveAttribute('aria-valuetext', '1 分 30 秒のうち 15 秒');
    fireEvent.change(seek, { target: { value: '42.5' } });
    expect(onSeek).toHaveBeenCalledExactlyOnceWith(42.5);
  });

  it('U-69 範囲を渡すと 2 つの摘みを出し、時間を読み上げて、動かした範囲を知らせる', () => {
    const onSelectionChange = vi.fn();
    const { container } = render(<Waveform label="音声" peaks={PEAKS} duration={60} defaultSelection={[12.5, 45]} onSelectionChange={onSelectionChange} />);
    expect(screen.getByRole('group', { name: '音声' })).toBeInTheDocument();
    const start = screen.getByRole('slider', { name: '範囲の始め' });
    const end = screen.getByRole('slider', { name: '範囲の終わり' });
    expect(start).toHaveValue('12.5');
    expect(start).toHaveAttribute('aria-valuetext', '12.5 秒');
    expect(end).toHaveAttribute('aria-valuetext', '45 秒');
    expect(start).toHaveAttribute('max', '60');
    expect(start.parentElement).toHaveClass('g-waveform-selection');
    const stage = stageOf(container);
    expect(Number.parseFloat(stage.style.getPropertyValue('--g-wave-start'))).toBeCloseTo(20.8333, 3);
    expect(stage.style.getPropertyValue('--g-wave-end')).toBe('75%');
    expect(container.querySelector('.g-waveform-region')).toHaveAttribute('aria-hidden', 'true');
    // 目に見せる時間。摘みが読み上げるので、読み上げからは外す
    const times = container.querySelector('.g-waveform-times');
    expect(times).toHaveTextContent('0:12.5 – 0:45.0');
    expect(times).toHaveAttribute('aria-hidden', 'true');

    fireEvent.change(end, { target: { value: '50' } });
    expect(onSelectionChange).toHaveBeenLastCalledWith([12.5, 50]);
    expect(times).toHaveTextContent('0:12.5 – 0:50.0');
    fireEvent.change(start, { target: { value: '20' } });
    expect(onSelectionChange).toHaveBeenLastCalledWith([20, 50]);
  });

  it('U-69 始めの摘みは終わりを越えず、終わりの摘みは始めより前へ行かない', () => {
    const onSelectionChange = vi.fn();
    render(<Waveform label="音声" peaks={PEAKS} duration={60} defaultSelection={[20, 30]} onSelectionChange={onSelectionChange} />);
    fireEvent.change(screen.getByRole('slider', { name: '範囲の始め' }), { target: { value: '40' } });
    expect(onSelectionChange).toHaveBeenLastCalledWith([30, 30]);
    fireEvent.change(screen.getByRole('slider', { name: '範囲の終わり' }), { target: { value: '10' } });
    expect(onSelectionChange).toHaveBeenLastCalledWith([30, 30]);
    // 後ろ半分で重なったら、後ろの摘みに押下を素通りさせて、前の摘みを掴ませる
    expect(screen.getByRole('slider', { name: '範囲の終わり' })).not.toHaveAttribute('data-pass');
    fireEvent.change(screen.getByRole('slider', { name: '範囲の終わり' }), { target: { value: '50' } });
    fireEvent.change(screen.getByRole('slider', { name: '範囲の始め' }), { target: { value: '50' } });
    expect(screen.getByRole('slider', { name: '範囲の終わり' })).toHaveAttribute('data-pass');
    expect(screen.getByRole('slider', { name: '範囲の始め' })).not.toHaveAttribute('data-pass');
  });

  it('U-69 selection を渡している間は、利用側が値を変えるまで動かない（長さの外の値は、中に収めて描く）', () => {
    const onSelectionChange = vi.fn();
    function Held(): ReactNode {
      const [selection, setSelection] = useState<[number, number]>([10, 80]);
      return (
        <>
          <Waveform label="音声" peaks={PEAKS} duration={60} selection={selection} onSelectionChange={onSelectionChange} />
          <button type="button" onClick={() => setSelection([5, 15])}>
            変える
          </button>
        </>
      );
    }
    render(<Held />);
    const start = screen.getByRole('slider', { name: '範囲の始め' });
    const end = screen.getByRole('slider', { name: '範囲の終わり' });
    expect(end).toHaveValue('60');
    fireEvent.change(start, { target: { value: '30' } });
    expect(onSelectionChange).toHaveBeenLastCalledWith([30, 60]);
    expect(start).toHaveValue('10');
    fireEvent.click(screen.getByRole('button', { name: '変える' }));
    expect(start).toHaveValue('5');
    expect(end).toHaveValue('15');
  });

  it('U-69 onSelectionChange だけを渡すと、はじめは全体を選んでいる', () => {
    const { container } = render(<Waveform label="音声" peaks={PEAKS} duration={75} onSelectionChange={vi.fn()} />);
    expect(screen.getByRole('slider', { name: '範囲の始め' })).toHaveValue('0');
    expect(screen.getByRole('slider', { name: '範囲の終わり' })).toHaveValue('75');
    expect(container.querySelector('.g-waveform-times')).toHaveTextContent('0:00.0 – 1:15.0');
  });

  it('U-69 長さが後から分かっても、利用者が範囲を動かすまでは、全体を選んでいる', () => {
    const onSelectionChange = vi.fn();
    const { container, rerender } = render(<Waveform label="音声" peaks={[]} duration={0} onSelectionChange={onSelectionChange} />);
    rerender(<Waveform label="音声" peaks={PEAKS} duration={120} onSelectionChange={onSelectionChange} />);
    expect(screen.getByRole('slider', { name: '範囲の始め' })).toHaveValue('0');
    expect(screen.getByRole('slider', { name: '範囲の終わり' })).toHaveValue('120');
    expect(container.querySelector('.g-waveform-times')).toHaveTextContent('0:00.0 – 2:00.0');
    expect(onSelectionChange).not.toHaveBeenCalled();
    // 動かした後は、長さが変わっても、動かした範囲のまま
    fireEvent.change(screen.getByRole('slider', { name: '範囲の始め' }), { target: { value: '30' } });
    expect(onSelectionChange).toHaveBeenLastCalledWith([30, 120]);
    rerender(<Waveform label="音声" peaks={PEAKS} duration={300} onSelectionChange={onSelectionChange} />);
    expect(container.querySelector('.g-waveform-times')).toHaveTextContent('0:30.0 – 2:00.0');
  });

  it('U-69 長さが有限でない（Infinity・NaN）間は、長さが分からないのと同じで、操作を出さない', () => {
    const { container, rerender } = render(<Waveform label="音声" peaks={PEAKS} duration={Infinity} currentTime={30} onSeek={vi.fn()} onSelectionChange={vi.fn()} />);
    expect(screen.getByRole('img', { name: '音声' })).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(container.querySelector('.g-waveform-times')).not.toBeInTheDocument();
    expect(stageOf(container).getAttribute('style')).toBe('--g-wave-at: 0%;');
    rerender(<Waveform label="音声" peaks={PEAKS} duration={Number.NaN} currentTime={30} onSeek={vi.fn()} onSelectionChange={vi.fn()} />);
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(stageOf(container).getAttribute('style')).toBe('--g-wave-at: 0%;');
  });

  it('U-69 再生位置や範囲が数でなくても、面の中に収めて描き、読み上げる', () => {
    const { container } = render(<Waveform label="音声" peaks={PEAKS} duration={60} currentTime={Number.NaN} onSeek={vi.fn()} selection={[Number.NaN, Infinity]} onSelectionChange={vi.fn()} />);
    expect(stageOf(container).style.getPropertyValue('--g-wave-at')).toBe('0%');
    expect(stageOf(container).style.getPropertyValue('--g-wave-start')).toBe('0%');
    expect(stageOf(container).style.getPropertyValue('--g-wave-end')).toBe('100%');
    expect(screen.getByRole('slider', { name: '再生位置' })).toHaveAttribute('aria-valuetext', '1 分 0 秒のうち 0 秒');
    expect(screen.getByRole('slider', { name: '範囲の始め' })).toHaveAttribute('aria-valuetext', '0 秒');
    expect(screen.getByRole('slider', { name: '範囲の終わり' })).toHaveAttribute('aria-valuetext', '1 分 0 秒');
    expect(container.querySelector('.g-waveform-times')).toHaveTextContent('0:00.0 – 1:00.0');
  });

  it('U-69 再生位置と範囲は一緒に使え、Tab の順は「再生位置 → 始め → 終わり」', () => {
    render(<Waveform label="音声" peaks={PEAKS} duration={60} currentTime={5} onSeek={vi.fn()} defaultSelection={[10, 20]} />);
    expect(screen.getAllByRole('slider').map((slider) => slider.getAttribute('aria-label'))).toEqual(['再生位置', '範囲の始め', '範囲の終わり']);
  });

  it('U-69 長さが分かるまでは、操作を出さない', () => {
    const { container } = render(<Waveform label="音声" peaks={[]} duration={0} currentTime={0} onSeek={vi.fn()} defaultSelection={[0, 0]} />);
    expect(screen.getByRole('img', { name: '音声' })).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(container.querySelector('.g-waveform-region')).not.toBeInTheDocument();
    expect(container.querySelector('.g-waveform-times')).not.toBeInTheDocument();
    // 範囲を使う波形は、長さが分かる前から、摘みの半径ぶん内側へ寄せておく（後で動かさない）
    expect(screen.getByRole('img', { name: '音声' })).toHaveAttribute('data-range');
    expect(css).toMatch(/\.g-waveform\[data-range\] \{ padding-inline: calc\(var\(--g-thumb\) \/ 2\); \}/);
  });

  it('U-69 刻みが整数なら小数を出さず、1 時間以上なら時間から書く', () => {
    const { container } = render(<Waveform label="音声" peaks={PEAKS} duration={7200} step={1} currentTime={3725} onSeek={vi.fn()} defaultSelection={[65, 3725]} />);
    expect(container.querySelector('.g-waveform-times')).toHaveTextContent('0:01:05 – 1:02:05');
    expect(screen.getByRole('slider', { name: '再生位置' })).toHaveAttribute('aria-valuetext', '2 時間 0 分 0 秒のうち 1 時間 2 分 5 秒');
    expect(screen.getByRole('slider', { name: '範囲の始め' })).toHaveAttribute('aria-valuetext', '1 分 5 秒');
    expect(screen.getByRole('slider', { name: '範囲の始め' })).toHaveAttribute('step', '1');
  });

  it('U-69 足し重ねた小数の誤差を、時間の表記に出さない', () => {
    const { container } = render(<Waveform label="音声" peaks={PEAKS} duration={60} defaultSelection={[0.1 + 0.2, 12.3]} />);
    expect(container.querySelector('.g-waveform-times')).toHaveTextContent('0:00.3 – 0:12.3');
    expect(screen.getByRole('slider', { name: '範囲の始め' })).toHaveAttribute('aria-valuetext', '0.3 秒');
    expect(screen.getByRole('slider', { name: '範囲の終わり' })).toHaveAttribute('aria-valuetext', '12.3 秒');
  });

  it('U-69 時間の向きは文の向きに従わない（dir="ltr"）。data-* と className を渡せる', () => {
    render(
      <div dir="rtl">
        <Waveform label="音声" peaks={PEAKS} duration={60} className="mine" data-testid="wave" />
      </div>,
    );
    const root = screen.getByTestId('wave');
    expect(root).toHaveAttribute('dir', 'ltr');
    expect(root).toHaveClass('g-waveform', 'mine');
  });

  it('U-69 文言は英語にできる', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Waveform label="Interview" peaks={PEAKS} duration={90} currentTime={1} onSeek={vi.fn()} defaultSelection={[1.5, 61]} />
      </GassanProvider>,
    );
    expect(screen.getByRole('slider', { name: 'Seek' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Selection start' })).toHaveAttribute('aria-valuetext', '1.5 seconds');
    expect(screen.getByRole('slider', { name: 'Selection end' })).toHaveAttribute('aria-valuetext', '1 minute 1 second');
  });

  it('U-69 範囲の 2 本は摘みだけが押せ、再生位置のリングは面に描き、強制カラーでも山と線が残る', () => {
    expect(css).toMatch(/:is\(\.g-range-slider, \.g-waveform-selection, [^)]*\) \.g-range \{ pointer-events: none; \}/);
    expect(css).toMatch(/:is\(\.g-range-slider, \.g-waveform-selection, [^)]*\) \.g-range:not\(\[data-pass\]\)::-webkit-slider-thumb \{ pointer-events: auto; \}/);
    expect(css).toMatch(/\.g-waveform-stage:has\(> \.g-waveform-seek:focus-visible\) \{ outline: 2px solid var\(--g-focus\)/);
    expect(css).toMatch(/\.g-waveform-played \{[^}]*clip-path: inset\(0 calc\(100% - var\(--g-wave-at\)\) 0 0\)/);
    expect(css).toMatch(/\.g-waveform-selection \{[^}]*inset-inline: calc\(var\(--g-thumb\) \/ -2\)/);
    expect(css).toMatch(/\.g-waveform-peaks \{ fill: CanvasText; \}/);
    expect(css).toMatch(/\.g-waveform-played \{ fill: Highlight; \}/);
    // 位置の線と範囲の端も残す。擬似要素は :is() の中に書けない（その分だけ黙って落ちる）ので、並べて書いてあること
    expect(css).toMatch(/\.g-waveform-playhead,\s+\.g-waveform-region::before,\s+\.g-waveform-region::after \{ forced-color-adjust: none; background: Highlight; \}/);
    expect(css).not.toMatch(/:is\([^)]*::(before|after)/);
  });
});

describe('readAudioPeaks（U-69）', () => {
  /** 解いた音声の代わり。チャンネルごとの値を、そのまま返す。 */
  function stubAudio(channels: number[][], duration: number): { decoded: ArrayBuffer[] } {
    const seen: ArrayBuffer[] = [];
    class FakeContext {
      decodeAudioData(data: ArrayBuffer): Promise<unknown> {
        seen.push(data);
        return Promise.resolve({
          numberOfChannels: channels.length,
          duration,
          getChannelData: (index: number) => Float32Array.from(channels[index] ?? []),
        });
      }
    }
    vi.stubGlobal('OfflineAudioContext', FakeContext);
    return { decoded: seen };
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('U-69 readAudioPeaks は、区切りごとに、すべてのチャンネルでいちばん大きい振れを取る', async () => {
    stubAudio(
      [
        [0.1, -0.5, 0.2, 0.25, 0, 0, 0.5, -2],
        [0, 0, -0.75, 0.1, 0, 0, 0, 0],
      ],
      4,
    );
    const result = await readAudioPeaks(new ArrayBuffer(8), { count: 4 });
    expect(result.duration).toBe(4);
    // 0〜1 に収める（-2 は 1）。無音の区切りは 0 のまま
    expect(result.peaks).toEqual([0.5, 0.75, 0, 1]);
  });

  it('U-69 readAudioPeaks は、既定で 512 個の山を返し、渡した器を空にしない（写しを解かせる）', async () => {
    const { decoded } = stubAudio([Array.from({ length: 2048 }, (_, index) => (index % 2 === 0 ? 0.5 : -0.25))], 12);
    const source = new ArrayBuffer(16);
    const result = await readAudioPeaks(source);
    expect(result.peaks).toHaveLength(512);
    expect(new Set(result.peaks)).toEqual(new Set([0.5]));
    expect(decoded[0]).not.toBe(source);
    expect(decoded[0]?.byteLength).toBe(16);
  });

  it('U-69 readAudioPeaks は、ファイル（Blob）も受け取り、音声より多い山を頼まれても落ちない', async () => {
    const { decoded } = stubAudio([[0.5, 1]], 1);
    // jsdom の Blob は arrayBuffer() を持たないので、ここで足す（ブラウザの Blob は持っている）
    const file = Object.assign(new Blob([new Uint8Array([1, 2, 3])]), { arrayBuffer: () => Promise.resolve(new Uint8Array([1, 2, 3]).buffer) });
    const result = await readAudioPeaks(file, { count: 4 });
    expect(decoded[0]?.byteLength).toBe(3);
    expect(result.peaks).toEqual([0, 0.5, 0, 1]);
  });

  it('U-69 readAudioPeaks は、count が数でない・有限でないなら既定の 512 個にし、小数は切り捨て、1 より小さければ 1 個にする', async () => {
    stubAudio([Array.from({ length: 2048 }, () => 0.5)], 12);
    const lengthFor = async (count: number): Promise<number> => (await readAudioPeaks(new ArrayBuffer(8), { count })).peaks.length;
    expect(await lengthFor(Number.NaN)).toBe(512);
    expect(await lengthFor(Infinity)).toBe(512);
    expect(await lengthFor(2.9)).toBe(2);
    expect(await lengthFor(0)).toBe(1);
    expect(await lengthFor(-5)).toBe(1);
  });

  it('U-69 readAudioPeaks は、Web Audio の無い所では、理由を言って断る', async () => {
    vi.stubGlobal('OfflineAudioContext', undefined);
    await expect(readAudioPeaks(new ArrayBuffer(4))).rejects.toThrow(/Web Audio is not available/);
  });
});
