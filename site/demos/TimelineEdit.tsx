import { useRef, useState, type ReactNode } from 'react';

import { Field, MediaTimeline, NumberField, Phrase, type MediaClip, type MediaClipSplit, type MediaTrack } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const LENGTH = 30;
// t:peaks
const BGM_PEAKS = Array.from({ length: 112 }, (_, index) => 0.25 + 0.55 * Math.abs(Math.sin(index * 0.37)) * (0.6 + 0.4 * Math.sin(index * 1.7)));

export default function TimelineEdit(): ReactNode {
  const t = useDemoText('timelineEdit');
  const [tracks, setTracks] = useState<MediaTrack[]>(() => [
    {
      id: 'video',
      title: t.tracks.video,
      // t:group
      group: 'video',
      clips: [
        { id: 'opening', title: t.clips.opening, start: 0, duration: 5 },
        { id: 'interview', title: t.clips.interview, start: 6, duration: 12 },
        { id: 'ending', title: t.clips.ending, start: 20, duration: 6 },
      ],
    },
    {
      id: 'voice',
      title: t.tracks.voice,
      group: 'audio',
      clips: [
        { id: 'voice-1', title: t.clips.voice1, start: 1, duration: 4 },
        { id: 'voice-2', title: t.clips.voice2, start: 19, duration: 5 },
      ],
    },
    // t:locked
    { id: 'music', title: t.tracks.music, group: 'audio', locked: true, clips: [{ id: 'bgm', title: t.clips.bgm, start: 0, duration: 28, peaks: BGM_PEAKS }] },
  ]);
  const [time, setTime] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>('interview');
  const serial = useRef(0);

  // t:place
  const place = (clip: MediaClip, trackId: string, start: number, duration: number): void =>
    setTracks((current) =>
      current.map((track) => {
        const rest = track.clips.filter((item) => item.id !== clip.id);
        return { ...track, clips: track.id === trackId ? [...rest, { ...clip, start, duration }] : rest };
      }),
    );

  // t:split
  const split = ({ clip, trackId, at }: MediaClipSplit): void => {
    serial.current += 1;
    const tail: MediaClip = { ...clip, id: `${clip.id}-${String(serial.current)}`, start: at, duration: clip.start + clip.duration - at };
    setTracks((current) =>
      current.map((track) =>
        track.id === trackId ? { ...track, clips: track.clips.flatMap((item) => (item.id === clip.id ? [{ ...clip, duration: at - clip.start }, tail] : [item])) } : track,
      ),
    );
  };

  // t:remove
  const remove = (id: string): void => setTracks((current) => current.map((track) => ({ ...track, clips: track.clips.filter((item) => item.id !== id) })));

  const track = tracks.find((item) => item.clips.some((clip) => clip.id === selectedId));
  const selected = track?.clips.find((clip) => clip.id === selectedId);
  const editable = track && selected && track.locked !== true ? { track, clip: selected } : null;
  // t:bounds
  const others = editable ? editable.track.clips.filter((clip) => clip.id !== editable.clip.id) : [];
  const floor = editable ? Math.max(0, ...others.filter((clip) => clip.start < editable.clip.start).map((clip) => clip.start + clip.duration)) : 0;
  const ceiling = editable ? Math.min(LENGTH, ...others.filter((clip) => clip.start > editable.clip.start).map((clip) => clip.start)) : LENGTH;

  return (
    <div className="s-demo-wide">
      <MediaTimeline
        label={t.label}
        tracks={tracks}
        duration={LENGTH}
        currentTime={time}
        onSeek={setTime}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onClipChange={({ clip, trackId, start, duration }) => place(clip, trackId, start, duration)}
        onClipSplit={split}
        onClipRemove={({ clip }) => remove(clip.id)}
      />
      {/* t:fields */}
      {editable ? (
        <div className="s-timeline-fields">
          <Field label={t.start} required requiredBadge={false}>
            {(control) => (
              <NumberField
                {...control}
                value={editable.clip.start}
                onValueChange={(next) => {
                  if (next !== null) place(editable.clip, editable.track.id, next, editable.clip.duration);
                }}
                min={floor}
                max={Math.round((ceiling - editable.clip.duration) * 10) / 10}
                step={0.1}
                unit={t.unit}
              />
            )}
          </Field>
          <Field label={t.length} required requiredBadge={false}>
            {(control) => (
              <NumberField
                {...control}
                value={editable.clip.duration}
                onValueChange={(next) => {
                  if (next !== null) place(editable.clip, editable.track.id, editable.clip.start, next);
                }}
                min={0.1}
                max={Math.round((ceiling - editable.clip.start) * 10) / 10}
                step={0.1}
                unit={t.unit}
              />
            )}
          </Field>
        </div>
      ) : (
        <p className="s-demo-note">
          <Phrase>{t.pick}</Phrase>
        </p>
      )}
    </div>
  );
}
