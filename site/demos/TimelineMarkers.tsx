import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button, Field, Input, MediaTimeline, NumberField, Phrase, type MediaMarker, type MediaTrack } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const LENGTH = 30;

export default function TimelineMarkers(): ReactNode {
  const t = useDemoText('timelineMarkers');
  const tracks: MediaTrack[] = [
    {
      id: 'video',
      title: t.tracks.video,
      clips: [
        { id: 'opening', title: t.clips.opening, start: 0, duration: 5 },
        { id: 'interview', title: t.clips.interview, start: 6, duration: 12 },
        { id: 'ending', title: t.clips.ending, start: 20, duration: 6 },
      ],
    },
    {
      id: 'voice',
      title: t.tracks.voice,
      clips: [
        { id: 'voice-1', title: t.clips.voice1, start: 1, duration: 4 },
        { id: 'voice-2', title: t.clips.voice2, start: 19, duration: 5 },
      ],
    },
  ];
  const [markers, setMarkers] = useState<MediaMarker[]>(() => [
    { id: 'm1', time: 6, title: t.names.main },
    { id: 'm2', time: 14.5, title: t.names.retake, color: 'var(--g-danger)' },
    { id: 'm3', time: 20, title: t.names.ending },
  ]);
  const [time, setTime] = useState(10);
  const [openId, setOpenId] = useState<string | null>(null);
  const serial = useRef(3);
  const note = useRef<HTMLParagraphElement>(null);
  const removed = useRef(false);

  const change = (id: string, patch: Partial<MediaMarker>): void => setMarkers((current) => current.map((marker) => (marker.id === id ? { ...marker, ...patch } : marker)));

  // t:add
  const add = (at: number): void => {
    serial.current += 1;
    const id = `m${String(serial.current)}`;
    setMarkers((current) => [...current, { id, time: at, title: `${t.fresh} ${String(serial.current)}` }]);
    setOpenId(id);
  };

  // t:remove
  const remove = (id: string): void => {
    removed.current = true;
    setMarkers((current) => current.filter((marker) => marker.id !== id));
    setOpenId(null);
  };
  useEffect(() => {
    if (!removed.current) return;
    removed.current = false;
    note.current?.focus();
  });

  const open = markers.find((marker) => marker.id === openId);

  return (
    <div className="s-demo-wide">
      <MediaTimeline
        label={t.label}
        tracks={tracks}
        duration={LENGTH}
        currentTime={time}
        onSeek={setTime}
        markers={markers}
        // t:select
        onMarkerSelect={(marker) => {
          setTime(marker.time);
          setOpenId(marker.id);
        }}
        // t:move
        onMarkerChange={({ marker, time: next }) => change(marker.id, { time: next })}
        onMarkerAdd={add}
      />
      {/* t:fields */}
      {open ? (
        <>
          <div className="s-timeline-fields">
            <Field label={t.name} required requiredBadge={false}>
              {(control) => <Input {...control} value={open.title} onChange={(event) => change(open.id, { title: event.target.value })} />}
            </Field>
            <Field label={t.time} required requiredBadge={false}>
              {(control) => (
                <NumberField
                  {...control}
                  value={open.time}
                  onValueChange={(next) => {
                    if (next !== null) change(open.id, { time: next });
                  }}
                  min={0}
                  max={LENGTH}
                  step={0.1}
                  unit={t.unit}
                />
              )}
            </Field>
          </div>
          <div className="s-demo-row">
            <Button variant="tertiary" onClick={() => remove(open.id)}>
              {t.remove}
            </Button>
          </div>
        </>
      ) : (
        <p ref={note} tabIndex={-1} className="s-demo-note">
          <Phrase>{t.pick}</Phrase>
        </p>
      )}
    </div>
  );
}
