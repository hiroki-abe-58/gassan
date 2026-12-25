import { useState, type ReactNode } from 'react';

import { CaptionEditor, CodeBlock, Modal, formatCaptions, type CaptionCue } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const DURATION = 12;
/** 見本の行の時間。文は、言語ごとの表から足す */
const TIMES = [
  { id: 'c1', start: 0.5, end: 3 },
  { id: 'c2', start: 3.4, end: 6.2 },
  { id: 'c3', start: 7, end: 10.5 },
];

export default function CaptionEdit(): ReactNode {
  const t = useDemoText('captionEdit');
  const [cues, setCues] = useState<CaptionCue[]>(() => TIMES.map((time, index) => ({ ...time, text: t.lines[index] ?? '' })));
  const [time, setTime] = useState(4);

  return (
    <div className="s-demo-wide">
      <Modal.Field label={t.position}>
        {(control) => (
          // t:position
          <Modal.Slider {...control} min={0} max={DURATION} step={0.1} value={time} onValueChange={setTime} formatValue={(seconds) => `${seconds.toFixed(1)} ${t.seconds}`} />
        )}
      </Modal.Field>
      <CaptionEditor
        label={t.label}
        cues={cues}
        // t:change
        onCuesChange={setCues}
        duration={DURATION}
        // t:current
        currentTime={time}
        // t:seek
        onSeek={setTime}
      />
      {/* t:file */}
      <CodeBlock title={t.file} code={formatCaptions(cues)} />
    </div>
  );
}
