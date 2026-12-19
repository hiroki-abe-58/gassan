import { useRef, useState, type ReactNode } from 'react';

import { Button, VideoPlayer } from '@genelab/gassan';
import { useDemoText } from '../i18n';

// t:starts
const STARTS = [0, 5, 10];

export default function PlayerChapters(): ReactNode {
  const t = useDemoText('playerChapters');
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const current = STARTS.filter((start) => time >= start).length - 1;

  return (
    <div className="s-demo-wide">
      {/* t:state */}
      <VideoPlayer label={t.label} src="media/sample.mp4" poster="media/sample.jpg" mediaRef={video} onTimeUpdate={setTime} />
      <ol className="s-chapters" aria-label={t.chapters}>
        {t.titles.map((title, index) => (
          <li key={title}>
            <Button
              variant={index === current ? 'secondary' : 'tertiary'}
              aria-current={index === current ? 'true' : undefined}
              onClick={() => {
                // t:seek
                if (video.current) video.current.currentTime = STARTS[index] ?? 0;
              }}
            >
              {title}
            </Button>
          </li>
        ))}
      </ol>
    </div>
  );
}
