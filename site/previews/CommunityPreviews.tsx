import { useState, type ReactNode } from 'react';

import {
  Badge,
  Button,
  EmptyState,
  FeedPage,
  PostDetailPage,
  ProfilePage,
  toast,
  type CommunityPost,
  type MenuEntry,
  type PostAuthor,
  type PostHandlers,
  type ThreadComment,
} from '@genelab/gassan';

import { useT, type Messages } from '../i18n';
import { minutesAgo, preview, wait } from './shared';

type Samples = Messages['community']['samples'];
type UserKey = keyof Samples['users'];
interface Entry {
  key: keyof Samples['posts'];
  user: UserKey;
  /** いまから何分前か。 */
  minutes: number;
  replies?: number;
  likes?: number;
  reposts?: number;
  liked?: boolean;
  photo?: number;
}

const HOUR = 60;
const DAY = 24 * HOUR;

/** 見本の投稿（新しい順）。 */
const FEED: readonly Entry[] = [
  { key: 'slots', user: 'aoi', minutes: 5, replies: 6, likes: 12, reposts: 2, photo: 1 },
  { key: 'toast', user: 'haru', minutes: 40, replies: 1, likes: 4 },
  { key: 'contrast', user: 'mio', minutes: 3 * HOUR, likes: 31, reposts: 5, liked: true },
  { key: 'release', user: 'ren', minutes: 26 * HOUR, likes: 8 },
  { key: 'table', user: 'aoi', minutes: 3 * DAY, replies: 2, likes: 1240 },
  { key: 'birth', user: 'haru', minutes: 9 * DAY, likes: 3 },
];
/** 開いた後に届いたことにする投稿と、「さらに読み込む」で足す投稿。 */
const FRESH: readonly Entry[] = [
  { key: 'fresh1', user: 'mio', minutes: 1 },
  { key: 'fresh2', user: 'ren', minutes: 2 },
];
const OLDER: readonly Entry[] = [
  { key: 'old1', user: 'mio', minutes: 12 * DAY, likes: 6 },
  { key: 'old2', user: 'ren', minutes: 20 * DAY, likes: 2 },
];
const FOLLOWING: readonly string[] = ['aoi', 'haru'];
/** 自分が書いた投稿とコメントの id の頭。 */
const MINE = 'mine-';

/** 見本の人と投稿を、いまの言語の文言で作る。自分（me）は、アプリの枠の右上に出ている人。 */
function useSamples(): { s: Samples; me: PostAuthor; user: (key: UserKey) => PostAuthor; post: (entry: Entry) => CommunityPost } {
  const { community, templateSamples } = useT();
  const s = community.samples;
  const me: PostAuthor = { name: templateSamples.app.user };
  const user = (key: UserKey): PostAuthor => ({ name: s.users[key], handle: key, href: key === 'aoi' ? preview('app-profile') : undefined });
  const post = (entry: Entry): CommunityPost => ({
    id: entry.key,
    author: user(entry.user),
    date: minutesAgo(entry.minutes),
    content: s.posts[entry.key],
    href: preview('app-post'),
    images: entry.photo === undefined ? undefined : [{ src: `media/photo-${String(entry.photo)}.jpg`, alt: s.imageAlt }],
    replyCount: entry.replies,
    likeCount: entry.likes,
    repostCount: entry.reposts,
    liked: entry.liked,
  });
  return { s, me, user, post };
}

/** 投稿の値を持ち、いいね・リポスト・ブックマーク・メニューを受ける。 */
function usePosts(initial: () => CommunityPost[]): { posts: CommunityPost[]; setPosts: (next: (current: CommunityPost[]) => CommunityPost[]) => void; handlers: PostHandlers } {
  const s = useT().community.samples;
  const [posts, setPosts] = useState(initial);
  const change = (id: string, next: (post: CommunityPost) => CommunityPost): void => setPosts((current) => current.map((post) => (post.id === id ? next(post) : post)));
  const menu: MenuEntry[] = [{ value: 'copy', label: s.menu.copy }, { value: 'mute', label: s.menu.mute }, { type: 'separator' }, { value: 'report', label: s.menu.report, tone: 'danger' }];
  return {
    posts,
    setPosts,
    handlers: {
      onLikeChange: (id, liked) => change(id, (post) => ({ ...post, liked, likeCount: (post.likeCount ?? 0) + (liked ? 1 : -1) })),
      onRepostChange: (id, reposted) => change(id, (post) => ({ ...post, reposted, repostCount: (post.repostCount ?? 0) + (reposted ? 1 : -1) })),
      onBookmarkChange: (id, bookmarked) => change(id, (post) => ({ ...post, bookmarked })),
      menuFor: () => menu,
      onMenuSelect: (_id, value) => toast(value === 'copy' ? s.copied : value === 'mute' ? s.muted : s.reported),
    },
  };
}

/** フィード。投稿する・新しい投稿を出す・続きを読み込む、が動く。 */
export function FeedContent(): ReactNode {
  const { s, me, post } = useSamples();
  const { posts, setPosts, handlers } = usePosts(() => FEED.map(post));
  const [view, setView] = useState('for-you');
  const [fresh, setFresh] = useState(FRESH.length);
  const [hasMore, setHasMore] = useState(true);
  return (
    <FeedPage
      currentUser={me}
      maxLength={280}
      onPost={(text) => setPosts((current) => [{ id: `${MINE}${String(Date.now())}`, author: me, date: new Date(), content: text, href: preview('app-post') }, ...current])}
      views={[
        { value: 'for-you', label: s.views.forYou },
        { value: 'following', label: s.views.following },
      ]}
      view={view}
      onViewChange={setView}
      newCount={fresh}
      onShowNew={() => {
        setPosts((current) => [...FRESH.map(post), ...current]);
        setFresh(0);
      }}
      posts={view === 'following' ? posts.filter((item) => item.id.startsWith(MINE) || FOLLOWING.includes(item.author.handle ?? '')) : posts}
      hasMore={hasMore}
      onLoadMore={async () => {
        await wait(600);
        setPosts((current) => [...current, ...OLDER.map(post)]);
        setHasMore(false);
      }}
      {...handlers}
    />
  );
}

/** id のコメントを替えた、新しい木を返す。 */
const changeComment = (list: readonly ThreadComment[], id: string, next: (comment: ThreadComment) => ThreadComment): ThreadComment[] =>
  list.map((comment) => (comment.id === id ? next(comment) : { ...comment, replies: comment.replies && changeComment(comment.replies, id, next) }));

/** 投稿の詳細。コメントを書く・返信する・いいね・残りの返信の読み込み、が動く。 */
export function PostContent(): ReactNode {
  const { s, me, user, post } = useSamples();
  const { posts, handlers } = usePosts(() => [post(FEED[0] as Entry)]);
  const c = s.comments;
  const [comments, setComments] = useState<ThreadComment[]>(() => [
    {
      id: 'c1',
      author: user('haru'),
      date: minutesAgo(4),
      content: c.question,
      likeCount: 2,
      // 直の返信は 3 件。1 件だけ出しておき、残りは「ほかの返信を表示」で読み込む
      replyCount: 3,
      replies: [
        {
          id: 'c1-1',
          author: user('aoi'),
          date: minutesAgo(3),
          content: c.answer,
          badge: <Badge>{s.author}</Badge>,
          replies: [{ id: 'c1-1-1', author: user('haru'), date: minutesAgo(2), content: c.thanks }],
        },
      ],
    },
    { id: 'c2', author: user('mio'), date: minutesAgo(3), content: c.agree, likeCount: 5, liked: true },
    { id: 'c3', author: user('ren'), date: minutesAgo(2), content: '', deleted: true, replies: [{ id: 'c3-1', author: user('mio'), date: minutesAgo(1), content: c.kept }] },
  ]);
  const mine = (text: string): ThreadComment => ({ id: `${MINE}${String(Date.now())}`, author: me, date: new Date(), content: text });
  /** コメントの総数。出ている返信と、まだ読み込んでいない返信（replyCount との差）も数える。 */
  const count = (list: readonly ThreadComment[]): number =>
    list.reduce((sum, comment) => sum + 1 + count(comment.replies ?? []) + Math.max(0, (comment.replyCount ?? 0) - (comment.replies?.length ?? 0)), 0);
  return (
    <PostDetailPage
      backHref={preview('app-feed')}
      post={{ ...(posts[0] as CommunityPost), replyCount: count(comments) }}
      comments={comments}
      commentCount={count(comments)}
      currentUser={me}
      maxLength={280}
      onComment={(text) => setComments((current) => [...current, mine(text)])}
      onReply={(parentId, text) =>
        setComments((current) =>
          changeComment(current, parentId, (parent) => ({ ...parent, replyCount: parent.replyCount === undefined ? undefined : parent.replyCount + 1, replies: [...(parent.replies ?? []), mine(text)] })),
        )
      }
      onCommentLikeChange={(id, liked) => setComments((current) => changeComment(current, id, (comment) => ({ ...comment, liked, likeCount: (comment.likeCount ?? 0) + (liked ? 1 : -1) })))}
      onLoadReplies={async (id) => {
        await wait(600);
        setComments((current) =>
          changeComment(current, id, (parent) => ({
            ...parent,
            replyCount: undefined,
            replies: [...(parent.replies ?? []), { id: 'c1-2', author: user('aoi'), date: minutesAgo(2), content: c.more1, badge: <Badge>{s.author}</Badge> }, { id: 'c1-3', author: user('mio'), date: minutesAgo(1), content: c.more2 }],
          })),
        );
      }}
      commentMenuFor={() => [
        { value: 'copy', label: s.commentMenu.copy },
        { value: 'report', label: s.commentMenu.report, tone: 'danger' },
      ]}
      onCommentMenuSelect={(_id, value) => toast(value === 'copy' ? s.copied : s.reported)}
      {...handlers}
    />
  );
}

/** プロフィール。フォローする・表示を切り替える、が動く。 */
export function ProfileContent(): ReactNode {
  const { s, user, post } = useSamples();
  const p = s.profile;
  const { posts, handlers } = usePosts(() => FEED.filter((entry) => entry.user === 'aoi').map((entry, index) => ({ ...post(entry), badge: index === 0 ? <Badge>{p.pinned}</Badge> : undefined })));
  const [following, setFollowing] = useState(false);
  const [view, setView] = useState('posts');
  return (
    <ProfilePage
      user={{ ...user('aoi'), href: undefined, cover: 'media/photo-3.jpg', bio: p.bio }}
      details={[
        { label: p.details.location, value: p.details.locationValue },
        { label: p.details.web, value: 'example.com', href: 'https://example.com' },
        { label: p.details.joined, value: p.details.joinedValue },
      ]}
      stats={[
        { label: p.stats.posts, value: 128 },
        { label: p.stats.following, value: 86 },
        { label: p.stats.followers, value: 12_300 + (following ? 1 : 0) },
      ]}
      following={following}
      onFollowChange={(next) => setFollowing(next)}
      actions={<Button onClick={() => toast(p.messageSent)}>{p.message}</Button>}
      views={[
        { value: 'posts', label: p.views.posts },
        { value: 'media', label: p.views.media },
      ]}
      view={view}
      onViewChange={setView}
      posts={posts}
      {...handlers}
    >
      {view === 'media' ? <EmptyState title={p.mediaEmpty} /> : undefined}
    </ProfilePage>
  );
}
