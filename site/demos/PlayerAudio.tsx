import type { ReactNode } from 'react';

import { AudioPlayer, Card } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function PlayerAudio(): ReactNode {
  const t = useDemoText('playerAudio');
  return (
    <div className="s-demo-wide">
      <Card title={t.title} description={t.description}>
        {/* t:rates */}
        <AudioPlayer label={t.title} src="media/sample.mp3" playbackRates={[1, 1.25, 1.5, 2]} />
      </Card>
    </div>
  );
}
