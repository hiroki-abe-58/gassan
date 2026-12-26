/**
 * ミキサー（U-71）、レベルメーター（U-72）、縦のスライダー（I-10）。
 *
 * 見た目（縦に立った線・棒の長さ・行のそろい方）と、本物のポインタとキーでの動きは、ヘッドレス Chrome で確かめる。
 * ここでは、役割・名前・読み上げる値・知らせる値を確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, LevelMeter, Mixer, Modal, englishLabels, mixerGain, type MixerChange, type MixerChannel } from '../src';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const forced = css.slice(css.indexOf('@media (forced-colors: active)'));

const CHANNELS: MixerChannel[] = [
  { id: 'voice', title: '声', volume: 0.8, pan: 0, muted: false, solo: false, level: 0.5 },
  { id: 'music', title: '音楽', volume: 0.5, pan: -0.5, muted: false, solo: false },
  { id: 'master', title: '全体', volume: 1 },
];

/** 知らせを受けて、channels を入れ替える（利用側の役）。 */
function Desk<T extends MixerChannel = MixerChannel>({ initial, onChange }: { initial?: readonly T[]; onChange?: (next: T[], change: MixerChange) => void }): ReactNode {
  const [channels, setChannels] = useState<readonly T[]>(initial ?? (CHANNELS as unknown as readonly T[]));
  return (
    <Mixer
      label="ミキサー"
      channels={channels}
      onChannelsChange={(next, change) => {
        onChange?.(next, change);
        setChannels(next);
      }}
    />
  );
}

const strip = (name: string): HTMLElement => screen.getByRole('group', { name });
const control = (channel: string, role: 'slider' | 'button' | 'meter', name: string): HTMLElement => within(strip(channel)).getByRole(role, { name });
/** スライダーの塗りの範囲（始まりと終わり）。 */
const fill = (input: HTMLElement): string[] => {
  const track = input.closest<HTMLElement>('.g-slider-track');
  return [track?.style.getPropertyValue('--g-fill-start') ?? '', track?.style.getPropertyValue('--g-fill-end') ?? ''];
};
const bars = (meter: HTMLElement): HTMLElement[] => [...meter.querySelectorAll<HTMLElement>('.g-level-bar')];
const length = (bar: HTMLElement | undefined): string => bar?.style.getPropertyValue('--g-level') ?? '';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('縦のスライダー / I-10', () => {
  it('I-10 orientation="vertical" は、器に縦の印、range に aria-orientation を付ける。横のときは付けない', () => {
    const { rerender } = render(<Modal.Slider aria-label="音量" min={0} max={1} step={0.01} defaultValue={0.3} orientation="vertical" />);
    const input = screen.getByRole('slider', { name: '音量' });
    expect(input).toHaveAttribute('aria-orientation', 'vertical');
    expect(input.closest('.g-slider')).toHaveAttribute('data-orientation', 'vertical');
    // 塗りは、横のときと同じ（下から値まで）
    expect(fill(input)).toEqual(['0%', '30%']);
    rerender(<Modal.Slider aria-label="音量" min={0} max={1} step={0.01} defaultValue={0.3} />);
    expect(screen.getByRole('slider', { name: '音量' })).not.toHaveAttribute('aria-orientation');
    expect(screen.getByRole('slider', { name: '音量' }).closest('.g-slider')).not.toHaveAttribute('data-orientation');
  });

  it('I-10 縦のスライダーは、線の器の書字方向を縦にして立て、下を最小にして、下から塗る', () => {
    expect(css).toMatch(/\.g-slider\[data-orientation="vertical"\] \{ --g-fill-dir: to top; flex-direction: column; inline-size: var\(--g-tap\); block-size: 10rem; \}/);
    expect(css).toMatch(/\.g-slider\[data-orientation="vertical"\] > \.g-slider-track \{ writing-mode: vertical-lr; direction: rtl; \}/);
    // 右から左の文書の規則（to left）より後ろに書いて、縦が勝つ
    expect(css.indexOf('.g-slider[data-orientation="vertical"] {')).toBeGreaterThan(css.indexOf('.g-slider:dir(rtl) {'));
  });

  it('I-10 範囲の外の値と、数でない値は、中に収めて、input・表示・読み上げ・塗りをそろえる', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const format = (value: number): string => `${String(value)} 個`;
    const shown = (input: HTMLElement): string => input.closest('.g-slider')?.querySelector('.g-slider-value')?.textContent ?? '';
    // 値を持つ（uncontrolled）間に、max が後から縮む
    const first = render(<Modal.Slider aria-label="量" defaultValue={80} showValue formatValue={format} />);
    first.rerender(<Modal.Slider aria-label="量" defaultValue={80} max={50} showValue formatValue={format} />);
    const amount = screen.getByRole('slider', { name: '量' });
    expect(amount).toHaveValue('50');
    expect(amount).toHaveAttribute('aria-valuetext', '50 個');
    expect(shown(amount)).toBe('50 個');
    expect(fill(amount)).toEqual(['0%', '100%']);
    first.unmount();
    const second = render(<Modal.Slider aria-label="比" min={10} max={20} value={Number.NaN} showValue />);
    const ratio = screen.getByRole('slider', { name: '比' });
    expect(ratio).toHaveValue('10');
    expect(shown(ratio)).toBe('10');
    expect(fill(ratio)).toEqual(['0%', '0%']);
    second.rerender(<Modal.Slider aria-label="比" min={10} max={20} value={-5} showValue />);
    expect(ratio).toHaveValue('10');
    expect(shown(ratio)).toBe('10');
    expect(error).not.toHaveBeenCalled();
  });

  it('I-10 2 つ摘みは、範囲の外の値と逆さの値を、中に収め、下限を上限より上にしないで描き、知らせる', () => {
    const onValueChange = vi.fn();
    const shown = (): string => document.querySelector('.g-slider-value')?.textContent ?? '';
    const first = render(<Modal.RangeSlider aria-label="価格" defaultValue={[-50, 200]} showValue onValueChange={onValueChange} />);
    const low = screen.getByRole('slider', { name: '下限' });
    expect(low).toHaveValue('0');
    expect(screen.getByRole('slider', { name: '上限' })).toHaveValue('100');
    expect(shown()).toBe('0 – 100');
    expect(fill(low)).toEqual(['0%', '100%']);
    fireEvent.change(low, { target: { value: '10' } });
    expect(onValueChange).toHaveBeenLastCalledWith([10, 100]);
    first.unmount();
    render(<Modal.RangeSlider aria-label="価格" value={[80, 20]} showValue />);
    expect(screen.getByRole('slider', { name: '下限' })).toHaveValue('80');
    expect(screen.getByRole('slider', { name: '上限' })).toHaveValue('80');
    expect(shown()).toBe('80 – 80');
    expect(fill(screen.getByRole('slider', { name: '下限' }))).toEqual(['80%', '80%']);
  });
});

describe('レベルメーター / U-72', () => {
  it('U-72 メーターは名前のある meter で、振れを dB（-60〜0）に直して読み、棒の長さにする', () => {
    render(<LevelMeter label="マイクの入力" level={0.5} />);
    const meter = screen.getByRole('meter', { name: 'マイクの入力' });
    expect(meter).toHaveAttribute('aria-valuemin', '-60');
    expect(meter).toHaveAttribute('aria-valuemax', '0');
    // 0.5 は約 -6 dB。棒は (60 - 6.02) / 60
    expect(meter).toHaveAttribute('aria-valuenow', '-6');
    expect(meter).toHaveAttribute('aria-valuetext', '-6 dB');
    expect(bars(meter)).toHaveLength(1);
    expect(length(bars(meter)[0])).toBe('0.8997');
    expect(meter).not.toHaveAttribute('data-over');
  });

  it('U-72 音が無い・負・数でない振れは、下の端（-60 dB）で、棒は空', () => {
    const { rerender } = render(<LevelMeter label="レベル" level={0} />);
    for (const level of [0, -1, Number.NaN, 0.0001]) {
      rerender(<LevelMeter label="レベル" level={level} />);
      const meter = screen.getByRole('meter', { name: 'レベル' });
      expect(meter).toHaveAttribute('aria-valuenow', '-60');
      expect(meter).toHaveAttribute('aria-valuetext', '-60 dB');
      expect(length(bars(meter)[0])).toBe('0');
    }
  });

  it('U-72 1 以上は「音割れ」と読み、印を付ける。棒は端まで届く', () => {
    const { rerender } = render(<LevelMeter label="レベル" level={0.99} />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '0 dB');
    expect(screen.getByRole('meter')).not.toHaveAttribute('data-over');
    rerender(<LevelMeter label="レベル" level={1.4} />);
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '0');
    expect(meter).toHaveAttribute('aria-valuetext', '音割れ');
    expect(meter).toHaveAttribute('data-over');
    expect(bars(meter)[0]).toHaveAttribute('data-over');
    expect(length(bars(meter)[0])).toBe('1');
  });

  it('U-72 2 つ渡すと左右の 2 本を描き、読む値は大きいほう。割れた印は、割れた側の棒にだけ付く', () => {
    render(<LevelMeter label="レベル" level={[0.1, 1]} />);
    const meter = screen.getByRole('meter');
    const [left, right] = bars(meter);
    expect(bars(meter)).toHaveLength(2);
    // 0.1 は -20 dB
    expect(length(left)).toBe('0.6667');
    expect(left).not.toHaveAttribute('data-over');
    expect(length(right)).toBe('1');
    expect(right).toHaveAttribute('data-over');
    expect(meter).toHaveAttribute('aria-valuetext', '音割れ');
  });

  it('U-72 左右の片方が数でなくても、読む値は、もう片方の大きさ', () => {
    const { rerender } = render(<LevelMeter label="レベル" level={[Number.NaN, 0.5]} />);
    const meter = screen.getByRole('meter');
    // 0.5 は -6 dB
    expect(meter).toHaveAttribute('aria-valuenow', '-6');
    expect(meter).toHaveAttribute('aria-valuetext', '-6 dB');
    expect(length(bars(meter)[0])).toBe('0');
    rerender(<LevelMeter label="レベル" level={[1.2, Number.NaN]} />);
    expect(meter).toHaveAttribute('aria-valuetext', '音割れ');
    expect(meter).toHaveAttribute('data-over');
  });

  it('U-72 向きは既定が横。縦を渡せ、data-* と className も渡せる', () => {
    const { rerender } = render(<LevelMeter label="レベル" level={0.5} data-testid="meter" className="mine" />);
    const meter = screen.getByTestId('meter');
    expect(meter).toHaveClass('g-level', 'mine');
    expect(meter).toHaveAttribute('data-orientation', 'horizontal');
    rerender(<LevelMeter label="レベル" level={0.5} data-testid="meter" orientation="vertical" />);
    expect(screen.getByTestId('meter')).toHaveAttribute('data-orientation', 'vertical');
  });

  it('U-72 音割れの読みは、英語にできる', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <LevelMeter label="Input" level={1} />
      </GassanProvider>,
    );
    expect(screen.getByRole('meter', { name: 'Input' })).toHaveAttribute('aria-valuetext', 'Clipping');
  });

  it('U-72 棒は --g-level のぶんだけ塗り、縦は下から伸びる。動きは付けず、強制カラーでも地と塗りが残る', () => {
    expect(css).toMatch(/\.g-level-bar::before \{[^}]*inset-inline-start: 0;[^}]*inline-size: calc\(var\(--g-level\) \* 100%\);[^}]*background: var\(--g-success\);/);
    expect(css).toMatch(/\.g-level\[data-orientation="vertical"\] > \.g-level-bar::before \{[^}]*inset-block: auto 0;[^}]*block-size: calc\(var\(--g-level\) \* 100%\);/);
    expect(css).toMatch(/\.g-level-bar\[data-over\]::before \{ background: var\(--g-danger\); \}/);
    // 地は --g-border（--g-border-strong だと、ダークで音割れの色との比が 3:1 に届かない）
    expect(css).toMatch(/\.g-level-bar \{[^}]*background: var\(--g-border\);/);
    expect(css).not.toMatch(/\.g-level[^{]*\{[^}]*(transition|animation)/);
    expect(forced).toMatch(/\.g-level-bar \{ forced-color-adjust: none; background: GrayText; \}/);
    expect(forced).toMatch(/\.g-level-bar::before \{ background: Highlight; \}/);
  });
});

describe('ミキサー / U-71', () => {
  it('U-71 名前のあるまとまりの中に、チャンネルごとの名前のあるまとまりを並べ、操作を「パン → 音量 → メーター → ミュート → ソロ」の順に置く', () => {
    render(<Desk />);
    const mixer = screen.getByRole('group', { name: 'ミキサー' });
    expect(mixer).toHaveClass('g-mixer');
    expect(
      within(mixer)
        .getAllByRole('group')
        .map((group) => document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent),
    ).toEqual(['声', '音楽', '全体']);
    const order = [...strip('声').querySelectorAll('input, button, [role="meter"]')].map((element) => element.getAttribute('aria-label') ?? element.textContent);
    expect(order).toEqual(['パン', '音量', 'レベル', 'ミュート', 'ソロ']);
    // 目に見せるパンの名前は飾り（名前は range が持つ）
    expect(strip('声').querySelector('.g-mixer-caption')).toHaveAttribute('aria-hidden', 'true');
  });

  it('U-71 値を渡した操作だけを出す（パン・ミュート・ソロ・メーターを渡さないチャンネルは、音量だけ）', () => {
    render(<Desk />);
    const master = within(strip('全体'));
    expect(master.getAllByRole('slider')).toHaveLength(1);
    expect(master.getByRole('slider', { name: '音量' })).toBeInTheDocument();
    expect(master.queryByRole('button')).toBeNull();
    expect(master.queryByRole('meter')).toBeNull();
    expect(strip('全体').querySelector('.g-mixer-toggles')).toBeNull();
    // メーターは、振れを渡したチャンネルにだけ
    expect(within(strip('音楽')).queryByRole('meter')).toBeNull();
    expect(control('声', 'meter', 'レベル')).toHaveAttribute('data-orientation', 'vertical');
    expect(control('声', 'meter', 'レベル')).toHaveAttribute('aria-valuetext', '-6 dB');
  });

  it('U-71 音量は縦のスライダーで、割合を読み、動かすと、変えた後の並びと、何を変えたかを知らせる', () => {
    const onChange = vi.fn<(next: MixerChannel[], change: MixerChange) => void>();
    render(<Desk onChange={onChange} />);
    const fader = control('声', 'slider', '音量');
    expect(fader).toHaveAttribute('aria-orientation', 'vertical');
    expect(fader).toHaveAttribute('min', '0');
    expect(fader).toHaveAttribute('max', '1');
    expect(fader).toHaveAttribute('step', '0.01');
    expect(fader).toHaveAttribute('aria-valuetext', '80%');
    expect(strip('声').querySelector('.g-mixer-value')).toHaveTextContent('80%');
    fireEvent.change(fader, { target: { value: '0.25' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[1]).toEqual({ id: 'voice', kind: 'volume' });
    expect(onChange.mock.calls[0]?.[0]).toEqual([{ ...CHANNELS[0], volume: 0.25 }, CHANNELS[1], CHANNELS[2]]);
    expect(control('声', 'slider', '音量')).toHaveAttribute('aria-valuetext', '25%');
    expect(strip('声').querySelector('.g-mixer-value')).toHaveTextContent('25%');
    expect(strip('声').querySelector('.g-mixer-value')).toHaveAttribute('aria-hidden', 'true');
  });

  it('U-71 パンは 0 を中心に塗り、左右と割合を読む。文の向きに関わらず、左が左', () => {
    const onChange = vi.fn<(next: MixerChannel[], change: MixerChange) => void>();
    render(<Desk onChange={onChange} />);
    const centre = control('声', 'slider', 'パン');
    expect(centre).toHaveAttribute('min', '-1');
    expect(centre).toHaveAttribute('max', '1');
    expect(centre).toHaveAttribute('aria-valuetext', '中央');
    expect(fill(centre)).toEqual(['50%', '50%']);
    expect(centre.closest('[dir]')).toHaveAttribute('dir', 'ltr');
    const left = control('音楽', 'slider', 'パン');
    expect(left).toHaveAttribute('aria-valuetext', '左 50%');
    expect(fill(left)).toEqual(['25%', '50%']);
    fireEvent.change(left, { target: { value: '0.3' } });
    expect(onChange.mock.calls[0]?.[1]).toEqual({ id: 'music', kind: 'pan' });
    expect(onChange.mock.calls[0]?.[0][1]).toEqual({ ...CHANNELS[1], pan: 0.3 });
    expect(control('音楽', 'slider', 'パン')).toHaveAttribute('aria-valuetext', '右 30%');
  });

  it('U-71 ミュートとソロは押したままになるボタンで、押すたびに入れ替わる', () => {
    const onChange = vi.fn<(next: MixerChannel[], change: MixerChange) => void>();
    render(<Desk onChange={onChange} />);
    const mute = control('声', 'button', 'ミュート');
    expect(mute).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(mute);
    expect(onChange.mock.calls[0]?.[1]).toEqual({ id: 'voice', kind: 'muted' });
    expect(onChange.mock.calls[0]?.[0][0]).toEqual({ ...CHANNELS[0], muted: true });
    expect(control('声', 'button', 'ミュート')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(control('声', 'button', 'ミュート'));
    expect(control('声', 'button', 'ミュート')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(control('音楽', 'button', 'ソロ'));
    expect(onChange.mock.calls[2]?.[1]).toEqual({ id: 'music', kind: 'solo' });
    expect(control('音楽', 'button', 'ソロ')).toHaveAttribute('aria-pressed', 'true');
    // ソロは 1 つに限らない
    fireEvent.click(control('声', 'button', 'ソロ'));
    expect(control('声', 'button', 'ソロ')).toHaveAttribute('aria-pressed', 'true');
    expect(control('音楽', 'button', 'ソロ')).toHaveAttribute('aria-pressed', 'true');
  });

  it('U-71 鳴っていないチャンネル（ミュート・ほかのソロ）に印を付ける。solo を渡さないチャンネルは、ほかのソロで黙らない', () => {
    render(<Desk />);
    expect(strip('声')).not.toHaveAttribute('data-silent');
    fireEvent.click(control('声', 'button', 'ミュート'));
    expect(strip('声')).toHaveAttribute('data-silent');
    fireEvent.click(control('声', 'button', 'ミュート'));
    fireEvent.click(control('音楽', 'button', 'ソロ'));
    expect(strip('声')).toHaveAttribute('data-silent');
    expect(strip('音楽')).not.toHaveAttribute('data-silent');
    expect(strip('全体')).not.toHaveAttribute('data-silent');
  });

  it('U-71 mixerGain は、ミュートなら 0、どれかがソロなら、ソロでないチャンネルは 0、ほかは音量をそのまま返す', () => {
    const [voice, music, master] = CHANNELS as [MixerChannel, MixerChannel, MixerChannel];
    expect(mixerGain(voice, CHANNELS)).toBe(0.8);
    expect(mixerGain({ ...voice, muted: true }, CHANNELS)).toBe(0);
    const soloed = [voice, { ...music, solo: true }, master];
    expect(mixerGain(voice, soloed)).toBe(0);
    expect(mixerGain({ ...music, solo: true }, soloed)).toBe(0.5);
    // ソロでも、ミュートが勝つ
    expect(mixerGain({ ...music, solo: true, muted: true }, soloed)).toBe(0);
    // solo を渡していないチャンネル（全体の音量）は、ソロに加わらない
    expect(mixerGain(master, soloed)).toBe(1);
  });

  it('U-71 範囲の外の値は、中に収めて描く。チャンネルに足した自分の値は、知らせにそのまま残る', () => {
    interface Sourced extends MixerChannel {
      source: string;
    }
    const onChange = vi.fn<(next: Sourced[], change: MixerChange) => void>();
    const initial: Sourced[] = [{ id: 'a', title: '効果音', volume: 1.5, pan: -3, source: 'fx.wav' }];
    render(<Desk<Sourced> initial={initial} onChange={onChange} />);
    expect(control('効果音', 'slider', '音量')).toHaveValue('1');
    expect(control('効果音', 'slider', '音量')).toHaveAttribute('aria-valuetext', '100%');
    expect(control('効果音', 'slider', 'パン')).toHaveValue('-1');
    expect(control('効果音', 'slider', 'パン')).toHaveAttribute('aria-valuetext', '左 100%');
    fireEvent.change(control('効果音', 'slider', '音量'), { target: { value: '0.4' } });
    expect(onChange.mock.calls[0]?.[0]).toEqual([{ id: 'a', title: '効果音', volume: 0.4, pan: -3, source: 'fx.wav' }]);
  });

  it('U-71 数でない音量とパン（NaN）は、音量 0 と中央として描く。mixerGain は 0〜1 に収めて返す', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<Desk initial={[{ id: 'a', title: '効果音', volume: Number.NaN, pan: Number.NaN }]} />);
    expect(control('効果音', 'slider', '音量')).toHaveValue('0');
    expect(control('効果音', 'slider', '音量')).toHaveAttribute('aria-valuetext', '0%');
    expect(fill(control('効果音', 'slider', '音量'))).toEqual(['0%', '0%']);
    expect(strip('効果音').querySelector('.g-mixer-value')).toHaveTextContent('0%');
    expect(control('効果音', 'slider', 'パン')).toHaveValue('0');
    expect(control('効果音', 'slider', 'パン')).toHaveAttribute('aria-valuetext', '中央');
    // 鳴らす音量が 0 なので、鳴っていない印が付く
    expect(strip('効果音')).toHaveAttribute('data-silent');
    expect(error).not.toHaveBeenCalled();
    expect(mixerGain({ volume: Number.NaN }, [])).toBe(0);
    expect(mixerGain({ volume: Infinity }, [])).toBe(1);
    expect(mixerGain({ volume: 1.5 }, [])).toBe(1);
    expect(mixerGain({ volume: -1 }, [])).toBe(0);
  });

  it('U-71 チャンネルの id の重複は、開発時に知らせる。data-* と className を渡せる', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const twice: MixerChannel[] = [
      { id: 'same', title: '一', volume: 1 },
      { id: 'same', title: '二', volume: 1 },
    ];
    render(<Mixer label="重複" channels={twice} onChannelsChange={() => undefined} data-testid="desk" className="mine" />);
    expect(warn.mock.calls.some(([message]) => String(message).includes('Mixer') && String(message).includes('same'))).toBe(true);
    expect(screen.getByTestId('desk')).toHaveClass('g-mixer', 'mine');
  });

  it('U-71 ミキサーの文言は、英語にできる', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Mixer label="Mixer" channels={[{ id: 'a', title: 'Voice', volume: 0.5, pan: 0.25, muted: false, solo: false, level: 2 }]} onChannelsChange={() => undefined} />
      </GassanProvider>,
    );
    expect(control('Voice', 'slider', 'Volume')).toHaveAttribute('aria-valuetext', '50%');
    expect(control('Voice', 'slider', 'Pan')).toHaveAttribute('aria-valuetext', 'Right 25%');
    expect(control('Voice', 'button', 'Mute')).toBeInTheDocument();
    expect(control('Voice', 'button', 'Solo')).toBeInTheDocument();
    expect(control('Voice', 'meter', 'Level')).toHaveAttribute('aria-valuetext', 'Clipping');
    expect(englishLabels.mixerPanValue(0)).toBe('Center');
    expect(englishLabels.mixerPanValue(-100)).toBe('Left 100%');
  });

  it('U-71 行を subgrid でそろえ、押したボタンと、鳴っていないチャンネルの見た目を持つ', () => {
    expect(css).toMatch(/\.g-mixer-strips \{[^}]*grid-auto-flow: column;[^}]*grid-template-rows: repeat\(5, auto\);/);
    expect(css).toMatch(/\.g-mixer-strip \{[^}]*grid-row: 1 \/ -1;[^}]*grid-template-rows: subgrid;/);
    // 行は、DOM の順のまま（名前 → パン → 音量 → 数字 → ボタン）
    for (const [name, row] of [['title', 1], ['pan', 2], ['fader', 3], ['value', 4], ['toggles', 5]] as const) {
      expect(css).toMatch(new RegExp(`\\.g-mixer-${name} \\{[^}]*grid-row: ${String(row)};`));
    }
    expect(css).toMatch(/:is\(\.g-toolbar, \.g-mixer-toggles\) :is\(\.g-btn, \.g-iconbtn\)\[aria-pressed="true"\] \{[^}]*background: color-mix\(in srgb, var\(--g-accent\) 14%, var\(--g-surface\)\);/);
    expect(forced).toMatch(/:is\(\.g-toolbar, \.g-mixer-toggles\) :is\(\.g-btn, \.g-iconbtn\)\[aria-pressed="true"\] \{ forced-color-adjust: none; background: Highlight; color: HighlightText; \}/);
    expect(css).toMatch(/\.g-mixer-strip\[data-silent\] \.g-mixer-fader > \.g-slider \{ --g-accent: var\(--g-fg-muted\); \}/);
    // 名前は 2 行まで出し、入らなければ省く（1 行だと「ナレーション」も欠ける）。1 行の名前は、操作の側へ寄せる
    // 2 行に分かれるときは、長さをそろえる（1 文字だけ次の行へ落とさない）
    expect(css).toMatch(/\.g-mixer-title \{[^}]*align-self: end;[^}]*line-clamp: 2;[^}]*overflow: hidden;[^}]*overflow-wrap: anywhere;[^}]*text-wrap: balance;/);
    expect(css).not.toMatch(/\.g-mixer-title \{[^}]*white-space: nowrap;/);
    // 幅の狭いボタンは、左右の余白を詰める（タイ語のミュートが 2 行に折れない）
    expect(css).toMatch(/\.g-mixer-toggles > \.g-btn\[data-size="sm"\] \{ padding-inline: 4px; \}/);
  });
});
