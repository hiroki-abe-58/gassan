import { useState, type ReactNode } from 'react';

import { Badge, CommentThread, type ThreadComment } from '@genelab/gassan';
import { useDemoText } from '../i18n';

const minutesAgo = (minutes: number): Date => new Date(Date.now() - minutes * 60_000);

/** id のコメントを替えた、新しい木を返す。 */
const change = (list: readonly ThreadComment[], id: string, next: (comment: ThreadComment) => ThreadComment): ThreadComment[] =>
  list.map((comment) => (comment.id === id ? next(comment) : { ...comment, replies: comment.replies && change(comment.replies, id, next) }));

export default function CommentThreadBasic(): ReactNode {
  const t = useDemoText('commentThreadBasic');
  const [comments, setComments] = useState<ThreadComment[]>(() => [
    {
      id: 'c1',
      author: { name: t.names.mori },
      date: minutesAgo(42),
      content: t.texts.question,
      likeCount: 2,
      // t:replyCount
      replyCount: 3,
      replies: [{ id: 'c1-1', author: { name: t.names.sato }, date: minutesAgo(30), content: t.texts.answer, badge: <Badge>{t.author}</Badge> }],
    },
    // t:deleted
    { id: 'c2', author: { name: t.names.hayashi }, date: minutesAgo(20), content: '', deleted: true, replies: [{ id: 'c2-1', author: { name: t.names.mori }, date: minutesAgo(8), content: t.texts.kept }] },
  ]);

  return (
    <div style={{ inlineSize: '100%', maxInlineSize: '36rem' }}>
      <CommentThread
        label={t.label}
        comments={comments}
        maxLength={200}
        // t:reply
        onReply={(parentId, text) =>
          setComments((current) =>
            change(current, parentId, (parent) => ({
              ...parent,
              replyCount: (parent.replyCount ?? parent.replies?.length ?? 0) + 1,
              replies: [...(parent.replies ?? []), { id: `mine-${String(Date.now())}`, author: { name: t.names.you }, date: new Date(), content: text }],
            })),
          )
        }
        onLikeChange={(id, liked) => setComments((current) => change(current, id, (comment) => ({ ...comment, liked, likeCount: (comment.likeCount ?? 0) + (liked ? 1 : -1) })))}
        // t:load
        onLoadReplies={(id) =>
          setComments((current) =>
            change(current, id, (parent) => ({
              ...parent,
              replies: [
                ...(parent.replies ?? []),
                { id: 'c1-2', author: { name: t.names.hayashi }, date: minutesAgo(25), content: t.texts.more1 },
                { id: 'c1-3', author: { name: t.names.mori }, date: minutesAgo(22), content: t.texts.more2 },
              ],
            })),
          )
        }
      />
    </div>
  );
}
