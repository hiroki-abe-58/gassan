import { useEffect, useState, type ReactNode } from 'react';

import { Button, Mixer, Phrase, mixerGain, type MixerChannel } from '@genelab/gassan';
import { useDemoText } from '../i18n';

type Id = 'bass' | 'pad' | 'bell' | 'master';
/** 名前とメーターの値は、描くときに足す */
interface Strip extends Omit<MixerChannel, 'title' | 'level'> {
  id: Id;
}

const START: Strip[] = [
  { id: 'bass', volume: 0.8, pan: 0, muted: false, solo: false },
  { id: 'pad', volume: 0.6, pan: -0.5, muted: false, solo: false },
  { id: 'bell', volume: 0.5, pan: 0.5, muted: false, solo: false },
  // t:master
  { id: 'master', volume: 0.8, muted: false },
];

/** 見本の音。高さと、ゆれの速さを変えた 3 つ */
const TONES = { bass: { pitch: 110, wobble: 0.4 }, pad: { pitch: 277.18, wobble: 0.7 }, bell: { pitch: 659.25, wobble: 2.5 } };

interface Rig {
  context: AudioContext;
  strips: Record<string, { gain: GainNode; pan: StereoPannerNode; meter: AnalyserNode }>;
  master: GainNode;
  sides: [AnalyserNode, AnalyserNode];
}

function build(): Rig {
  const context = new AudioContext();
  const master = context.createGain();
  // t:sides
  const split = context.createChannelSplitter(2);
  const sides: Rig['sides'] = [context.createAnalyser(), context.createAnalyser()];
  master.connect(context.destination);
  master.connect(split);
  sides.forEach((side, index) => split.connect(side, index));
  const strips: Rig['strips'] = {};
  for (const [id, tone] of Object.entries(TONES)) {
    const source = context.createOscillator();
    const swell = context.createGain();
    const wobble = context.createOscillator();
    const depth = context.createGain();
    const gain = context.createGain();
    const pan = context.createStereoPanner();
    const meter = context.createAnalyser();
    source.frequency.value = tone.pitch;
    wobble.frequency.value = tone.wobble;
    swell.gain.value = 0.3;
    depth.gain.value = 0.15;
    wobble.connect(depth).connect(swell.gain);
    // t:chain
    source.connect(swell).connect(gain).connect(pan).connect(meter).connect(master);
    source.start();
    wobble.start();
    strips[id] = { gain, pan, meter };
  }
  return { context, strips, master, sides };
}

/** 鳴らす前のメーター。全体は、止まっていても左右の 2 本 */
const IDLE: Record<string, MixerChannel['level']> = { master: [0, 0] };

const samples = new Float32Array(1024);
/** いまの波の、いちばん大きい振れ */
function peakOf(meter: AnalyserNode): number {
  meter.getFloatTimeDomainData(samples);
  return samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);
}

export default function MixerLive(): ReactNode {
  const t = useDemoText('mixerLive');
  const [channels, setChannels] = useState(START);
  const [rig, setRig] = useState<Rig | null>(null);
  const [levels, setLevels] = useState(IDLE);
  const titles = { bass: t.channels.bass, pad: t.channels.pad, bell: t.channels.bell, master: t.channels.master };

  useEffect(() => {
    if (!rig) return;
    return () => {
      void rig.context.close();
      setLevels(IDLE);
    };
  }, [rig]);

  // t:apply
  useEffect(() => {
    if (!rig) return;
    for (const channel of channels) {
      const strip = rig.strips[channel.id];
      if (strip) {
        strip.gain.gain.value = mixerGain(channel, channels);
        strip.pan.pan.value = channel.pan ?? 0;
      } else {
        rig.master.gain.value = mixerGain(channel, channels);
      }
    }
  }, [rig, channels]);

  // t:meter
  useEffect(() => {
    if (!rig) return;
    let frame = requestAnimationFrame(function read() {
      const next: Record<string, MixerChannel['level']> = { master: [peakOf(rig.sides[0]), peakOf(rig.sides[1])] };
      for (const [id, strip] of Object.entries(rig.strips)) next[id] = peakOf(strip.meter);
      setLevels(next);
      frame = requestAnimationFrame(read);
    });
    return () => cancelAnimationFrame(frame);
  }, [rig]);

  return (
    <div className="s-demo-wide">
      <Mixer
        label={t.label}
        // t:shown
        channels={channels.map((channel) => ({ ...channel, title: titles[channel.id], level: levels[channel.id] ?? 0 }))}
        // t:change
        onChannelsChange={setChannels}
      />
      <div>
        <Button onClick={() => setRig(rig ? null : build())}>{rig ? t.stop : t.play}</Button>
      </div>
      <p className="s-demo-note">
        <Phrase>{t.note}</Phrase>
      </p>
    </div>
  );
}
