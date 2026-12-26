import { useId, type ReactNode } from 'react';

import { Button } from './button';
import { warnDuplicateKeys } from './internal/dom';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { LevelMeter } from './level-meter';
import { ScrollArea } from './scroll-area';
import { ModalSlider } from './slider';

/** ミキサーの 1 本（チャンネル）。値を渡した操作だけを出す。 */
export interface MixerChannel {
  id: string;
  /** チャンネルの名前。 */
  title: string;
  /** 音量。0〜1（`HTMLMediaElement.volume`・`GainNode.gain` と同じ向き）。 */
  volume: number;
  /** 左右の位置。-1（左）〜 1（右）。渡したチャンネルにだけ、パンの摘みを出す。 */
  pan?: number;
  /** ミュート。渡したチャンネルにだけ、ボタンを出す（押していない間は false）。 */
  muted?: boolean;
  /** ソロ。渡したチャンネルにだけ、ボタンを出す（押していない間は false）。渡さないチャンネル（全体の音量など）は、ほかのソロで黙らない。 */
  solo?: boolean;
  /** いまの音の大きさ（山の振れ。0〜1）。2 つ渡すと左右。渡したチャンネルにだけ、メーターを出す。 */
  level?: number | readonly [number, number];
}

/** 何を変えたか。 */
export interface MixerChange {
  id: string;
  kind: 'volume' | 'pan' | 'muted' | 'solo';
}

export interface MixerProps<T extends MixerChannel = MixerChannel> extends DataAttributes {
  /** ミキサーの名前（読み上げ。「ミキサー」など）。 */
  label: string;
  /** チャンネルの並び。MixerChannel に、自分の値（音源など）を足した型でもよい。 */
  channels: readonly T[];
  /** 変えたとき。next は変えた後の並び。受け取って channels を更新する（部品は値を持たない）。音量とパンは、引いている間も動くたびに呼ぶ。 */
  onChannelsChange: (next: T[], change: MixerChange) => void;
  className?: string;
}

/** mixerGain が見る値（音量・ミュート・ソロ）。 */
type MixerGainInput = Pick<MixerChannel, 'volume' | 'muted' | 'solo'>;

/** 範囲の中に収める。数でない値（NaN）は 0（音量なら無音、パンなら中央）。描く値と、鳴らす値を、同じにする。 */
const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, Number.isNaN(value) ? 0 : value));

/**
 * 実際に鳴らす音量（0〜1 に収める）。ミュートなら 0。どれかがソロなら、ソロでないチャンネルは 0
 * （solo を渡していないチャンネルは、ソロに加わらないので、そのまま）。
 */
export function mixerGain(channel: MixerGainInput, channels: readonly MixerGainInput[]): number {
  if (channel.muted === true) return 0;
  if (channel.solo === false && channels.some((other) => other.solo === true)) return 0;
  return clamp(channel.volume, 0, 1);
}

const percent = (value: number): string => `${String(Math.round(value * 100))}%`;

/**
 * ミキサー。U-71。
 *
 * チャンネルを横に並べ、それぞれに、左右の位置（パン）・音量（縦のフェーダー）・メーター・ミュート・ソロを持たせる。
 * 摘みはどれもネイティブの range（Modal.Slider）、ミュートとソロは押したままになるボタン（aria-pressed）で、
 * チャンネルごとに、名前のあるまとまりにする。DOM の順は、見た目の上から下（名前 → パン → 音量 → ミュート → ソロ）。
 * 部品は音を鳴らさず、値も持たない。変えた後の並びを知らせるので、利用側が channels を更新し、音に当てる（mixerGain）。
 */
export function Mixer<T extends MixerChannel>({ label, channels, onChannelsChange, className, ...rest }: MixerProps<T>): ReactNode {
  const labels = useLabels();
  const base = useId();
  warnDuplicateKeys(
    'Mixer',
    'channels の id',
    channels.map((channel) => channel.id),
  );

  const change = (id: string, kind: MixerChange['kind'], values: Partial<MixerChannel>): void => {
    onChannelsChange(
      channels.map((channel) => (channel.id === id ? { ...channel, ...values } : channel)),
      { id, kind },
    );
  };

  return (
    <div {...domPassthrough(rest, 'Mixer')} className={className ? `g-mixer ${className}` : 'g-mixer'} role="group" aria-label={label}>
      <ScrollArea orientation="horizontal" viewportClassName="g-mixer-strips">
        {channels.map((channel, index) => {
          const titleId = `${base}-${String(index)}`;
          const volume = clamp(channel.volume, 0, 1);
          return (
            <div key={channel.id} className="g-mixer-strip" role="group" aria-labelledby={titleId} data-silent={mixerGain(channel, channels) === 0 ? '' : undefined}>
              <span id={titleId} className="g-mixer-title">
                {channel.title}
              </span>
              {channel.pan === undefined ? null : (
                <div className="g-mixer-pan">
                  <span className="g-mixer-caption" aria-hidden="true">
                    {labels.mixerPan}
                  </span>
                  {/* 左は、文の向きに関わらず左（塗りの向きは :dir() で決まるので、属性で渡す） */}
                  <div dir="ltr">
                    <ModalSlider
                      aria-label={labels.mixerPan}
                      min={-1}
                      max={1}
                      step={0.05}
                      origin={0}
                      value={clamp(channel.pan, -1, 1)}
                      onValueChange={(pan) => change(channel.id, 'pan', { pan })}
                      formatValue={(pan) => labels.mixerPanValue(Math.round(pan * 100) + 0)}
                    />
                  </div>
                </div>
              )}
              <div className="g-mixer-fader">
                <ModalSlider
                  orientation="vertical"
                  aria-label={labels.mediaVolume}
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onValueChange={(next) => change(channel.id, 'volume', { volume: next })}
                  formatValue={percent}
                />
                {channel.level === undefined ? null : <LevelMeter orientation="vertical" label={labels.mixerLevel} level={channel.level} />}
              </div>
              <span className="g-mixer-value" aria-hidden="true">
                {percent(volume)}
              </span>
              {channel.muted === undefined && channel.solo === undefined ? null : (
                <div className="g-mixer-toggles">
                  {channel.muted === undefined ? null : (
                    <Button size="sm" block aria-pressed={channel.muted} onClick={() => change(channel.id, 'muted', { muted: !channel.muted })}>
                      {labels.mediaMute}
                    </Button>
                  )}
                  {channel.solo === undefined ? null : (
                    <Button size="sm" block aria-pressed={channel.solo} onClick={() => change(channel.id, 'solo', { solo: !channel.solo })}>
                      {labels.mixerSolo}
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </ScrollArea>
    </div>
  );
}
