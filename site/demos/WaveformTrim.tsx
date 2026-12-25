import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button, Waveform, readAudioPeaks, type AudioPeaks } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const AUDIO = 'media/sample.mp3';

export default function WaveformTrim(): ReactNode {
  const t = useDemoText('waveformTrim');
  const audio = useRef<HTMLAudioElement>(null);
  const [wave, setWave] = useState<AudioPeaks | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selection, setSelection] = useState<[number, number]>([3, 9]);

  useEffect(() => {
    let stale = false;
    // t:read
    void fetch(AUDIO)
      .then((response) => response.arrayBuffer())
      .then((data) => readAudioPeaks(data, { count: 240 }))
      // t:scale
      .then(({ peaks, duration }) => {
        const top = Math.max(...peaks, 0.01);
        return { duration, peaks: peaks.map((peak) => peak / top) };
      })
      .then((next) => {
        if (!stale) setWave(next);
      });
    return () => {
      stale = true;
    };
  }, []);

  // t:follow
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function follow() {
      const element = audio.current;
      if (element) {
        if (element.currentTime >= selection[1]) element.pause();
        setTime(element.currentTime);
      }
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, selection]);

  const seek = (next: number): void => {
    if (audio.current) audio.current.currentTime = next;
    setTime(next);
  };

  const toggle = (): void => {
    const element = audio.current;
    if (!element) return;
    if (playing) {
      element.pause();
      return;
    }
    seek(selection[0]);
    void element.play();
  };

  return (
    <div className="s-demo-wide">
      <audio ref={audio} src={AUDIO} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <Waveform
        label={t.label}
        // t:peaks
        peaks={wave?.peaks ?? []}
        duration={wave?.duration ?? 0}
        currentTime={time}
        // t:seek
        onSeek={seek}
        selection={selection}
        onSelectionChange={setSelection}
      />
      <div>
        <Button onClick={toggle} disabled={!wave}>
          {playing ? t.stop : t.play}
        </Button>
      </div>
    </div>
  );
}
