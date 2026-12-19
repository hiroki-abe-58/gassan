import type { ReactNode } from 'react';

import { VideoPlayer } from '@genelab/gassan';
import { useDemoText } from '../i18n';

// t:sources
const SOURCES = [
  { src: 'media/sample.webm', type: 'video/webm' },
  { src: 'media/sample.mp4', type: 'video/mp4' },
];

// t:tracks
const TRACKS = [
  { src: 'media/sample.ja.vtt', srcLang: 'ja', label: '日本語' },
  { src: 'media/sample.en.vtt', srcLang: 'en', label: 'English' },
];

export default function PlayerVideo(): ReactNode {
  const t = useDemoText('playerVideo');
  return (
    <div className="s-demo-wide">
      <VideoPlayer label={t.label} src={SOURCES} tracks={TRACKS} poster="media/sample.jpg" />
    </div>
  );
}
