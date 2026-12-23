import { useState, type ReactNode } from 'react';

import { ReactionButton } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function ReactionButtonsBasic(): ReactNode {
  const t = useDemoText('reactionButtonsBasic');
  const [liked, setLiked] = useState(true);
  const [reposted, setReposted] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {/* t:count */}
      <ReactionButton label={t.like} pressed={liked} count={liked ? 1240 : 1239} onPressedChange={setLiked} />
      <ReactionButton kind="repost" label={t.repost} pressed={reposted} count={reposted ? 3 : 2} onPressedChange={setReposted} />
      {/* t:noCount */}
      <ReactionButton kind="bookmark" label={t.bookmark} pressed={bookmarked} onPressedChange={setBookmarked} />
    </div>
  );
}
