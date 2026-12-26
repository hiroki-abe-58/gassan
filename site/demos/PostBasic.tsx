import { useState, type ReactNode } from 'react';

import { Post, toast } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function PostBasic(): ReactNode {
  const t = useDemoText('postBasic');
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  return (
    <div style={{ inlineSize: '100%', maxInlineSize: '34rem' }}>
      <Post
        author={{ name: t.name, handle: 'aoi', href: '#aoi' }}
        // t:date
        date={new Date(Date.now() - 12 * 60_000)}
        href="#post"
        images={[{ src: 'media/photo-1.jpg', alt: t.imageAlt }]}
        replyHref="#post"
        replyCount={3}
        // t:handlers
        liked={liked}
        likeCount={liked ? 13 : 12}
        onLikeChange={setLiked}
        bookmarked={bookmarked}
        onBookmarkChange={setBookmarked}
        // t:menu
        menu={[
          { value: 'copy', label: t.copy },
          { value: 'report', label: t.report, tone: 'danger' },
        ]}
        onMenuSelect={(value) => toast(value === 'copy' ? t.copied : t.reported)}
      >
        {t.body}
      </Post>
    </div>
  );
}
