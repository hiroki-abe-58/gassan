/** 音声から読んだ山と、長さ。 */
export interface AudioPeaks {
  /** 区切りごとの、いちばん大きい振れ（0〜1。左から右）。Waveform の peaks に渡す。 */
  peaks: number[];
  /** 長さ（秒）。 */
  duration: number;
}

export interface ReadAudioPeaksOptions {
  /** 区切りの数（山の数）。既定 512。 */
  count?: number;
}

const DEFAULT_COUNT = 512;

/**
 * 音声のデータから、波形の山を読む。U-69。
 *
 * ブラウザに音声を解かせて（Web Audio の decodeAudioData）、全体を count 個に区切り、区切りごとに、
 * すべてのチャンネルの中でいちばん大きい振れを取る。大きさは揃えない（小さい音は、小さいまま）。
 * 長い音声では時間がかかるので、山はサーバーで作って渡してもよい（Waveform は、数の並びを受け取るだけ）。
 *
 * ```ts
 * const { peaks, duration } = await readAudioPeaks(file);
 * ```
 */
export async function readAudioPeaks(source: Blob | ArrayBuffer, options: ReadAudioPeaksOptions = {}): Promise<AudioPeaks> {
  if (typeof OfflineAudioContext === 'undefined') throw new Error('[gassan] readAudioPeaks: Web Audio is not available in this environment.');
  // 数でない・有限でない数は、既定に戻す（その長さの配列は作れない）。小数は切り捨て、1 より小さければ 1 個
  const wanted = Math.floor(options.count ?? DEFAULT_COUNT);
  const count = Number.isFinite(wanted) ? Math.max(1, wanted) : DEFAULT_COUNT;
  // 解くだけなので、鳴らさない文脈を使う（音の出口を開かない。人の操作を待たない）。解くと渡した器は空になるので、写しを渡す
  const data = source instanceof Blob ? await source.arrayBuffer() : source.slice(0);
  const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(data);
  const peaks = new Array<number>(count).fill(0);
  for (let channel = 0; channel < audio.numberOfChannels; channel += 1) {
    const samples = audio.getChannelData(channel);
    for (let index = 0; index < count; index += 1) {
      const end = Math.floor(((index + 1) * samples.length) / count);
      let peak = peaks[index] ?? 0;
      for (let at = Math.floor((index * samples.length) / count); at < end; at += 1) {
        const level = Math.abs(samples[at] ?? 0);
        if (level > peak) peak = level;
      }
      peaks[index] = Math.min(1, peak);
    }
  }
  return { peaks, duration: audio.duration };
}
