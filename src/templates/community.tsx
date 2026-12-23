import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Button } from '../button';
import { CommentThread, Post, type CommentThreadProps, type PostAuthor, type PostImage, type ThreadComment } from '../community';
import { Avatar, EmptyState } from '../display';
import { Skeleton } from '../feedback';
import { ModalTextarea } from '../inputs';
import { submitOnModEnter } from '../internal/dom';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import type { MenuEntry } from '../overlay';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { Tabs } from '../tabs';
import { FormError, runAction, type SubmitResult } from './form';
import { commonLabels, feedLabels, postDetailLabels, postsLabels, profileLabels } from './labels';
import { useNotice } from './page-parts';
import { SiteButtonLink, SiteLink, useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface CommunityPost {
  id: string;
  author: PostAuthor;
  /** 投稿した日時（Date か ISO 8601 の文字列）。 */
  date: Date | string;
  content: ReactNode;
  images?: readonly PostImage[];
  /** 投稿のページへのリンク。日時と返信のリンクの行き先になる。 */
  href?: string;
  /** 名前の横に置く印（「固定」など）。 */
  badge?: ReactNode;
  edited?: boolean;
  replyCount?: number;
  liked?: boolean;
  likeCount?: number;
  reposted?: boolean;
  repostCount?: number;
  bookmarked?: boolean;
}

/** 投稿への操作。渡したものだけ、ボタンを出す。値は利用側が持つ（呼ばれたら、投稿の値を替えて渡し直す）。 */
export interface PostHandlers {
  onLikeChange?: (id: string, liked: boolean) => void;
  onRepostChange?: (id: string, reposted: boolean) => void;
  onBookmarkChange?: (id: string, bookmarked: boolean) => void;
  /** 投稿ごとのメニュー。空なら、ボタンを出さない。 */
  menuFor?: (post: CommunityPost) => readonly MenuEntry[];
  onMenuSelect?: (id: string, value: string) => void;
}

/** 表示の切り替え（タブ）の 1 つ。 */
export interface CommunityView {
  value: string;
  label: ReactNode;
}

interface PostListProps extends PostHandlers {
  posts: readonly CommunityPost[];
  /** 最初の読み込みの間。投稿が無ければ、形だけを出す。 */
  loading?: boolean;
  /** 続きがある。onLoadMore と一緒に渡すと、「さらに読み込む」のボタンを出す。 */
  hasMore?: boolean;
  /** Promise を返すと、済むまでボタンを処理中にする。 */
  onLoadMore?: () => void | Promise<void>;
}

const renderLink = (link: { className?: string; href: string; children: ReactNode }): ReactNode => <SiteLink {...link} />;

/** 投稿 1 つを、ページの操作に結んで描く。 */
function PostOf({ post, onLikeChange, onRepostChange, onBookmarkChange, menuFor, onMenuSelect }: PostHandlers & { post: CommunityPost }): ReactNode {
  return (
    <Post
      author={post.author}
      date={post.date}
      href={post.href}
      images={post.images}
      badge={post.badge}
      edited={post.edited}
      replyHref={post.href}
      replyCount={post.replyCount}
      liked={post.liked}
      likeCount={post.likeCount}
      onLikeChange={onLikeChange && ((next) => onLikeChange(post.id, next))}
      reposted={post.reposted}
      repostCount={post.repostCount}
      onRepostChange={onRepostChange && ((next) => onRepostChange(post.id, next))}
      bookmarked={post.bookmarked}
      onBookmarkChange={onBookmarkChange && ((next) => onBookmarkChange(post.id, next))}
      menu={menuFor?.(post)}
      onMenuSelect={(value) => onMenuSelect?.(post.id, value)}
      renderLink={renderLink}
    >
      {post.content}
    </Post>
  );
}

const POSTS_LABELS = { posts: postsLabels } as const;

/** 投稿の一覧。読み込みの間の形・空の状態・続きのボタンを持つ。フィードとプロフィールで共有する。 */
function PostList({ posts, loading = false, hasMore = false, onLoadMore, ...handlers }: PostListProps): ReactNode {
  const { posts: l } = useTemplateLabels(POSTS_LABELS);
  if (posts.length === 0) {
    return loading ? (
      <div className="g-feed-loading" aria-busy="true">
        <p className="g-sr-only" role="status">
          {l.loading}
        </p>
        {[0, 1, 2].map((index) => (
          <div key={index} className="g-feed-skeleton">
            <Skeleton shape="circle" width={40} height={40} />
            <Skeleton lines={3} />
          </div>
        ))}
      </div>
    ) : (
      <EmptyState title={l.emptyTitle} description={l.emptyDescription} />
    );
  }
  return (
    <>
      <ul className="g-feed-list" role="list" aria-label={l.list}>
        {posts.map((post) => (
          <li key={post.id}>
            <PostOf post={post} {...handlers} />
          </li>
        ))}
      </ul>
      {hasMore && onLoadMore ? (
        <div className="g-feed-more">
          <Button onAction={onLoadMore}>{l.loadMore}</Button>
        </div>
      ) : null}
    </>
  );
}

const COMMON_LABELS = { common: commonLabels } as const;

/**
 * 投稿・コメントを書く欄。アバター（飾り）・欄・送るボタン。空のまま送ったら、欄へフォーカスを戻す。
 * 送れたら欄を空にし、送れなかったら、書いた文を残して理由を出す。⌘ / Ctrl + Enter でも送れる。
 */
function Composer({
  user,
  label,
  placeholder,
  submitLabel,
  maxLength,
  onSubmit,
  onDone,
}: {
  user?: PostAuthor;
  label: string;
  placeholder?: string;
  submitLabel: string;
  maxLength?: number;
  onSubmit: (text: string) => SubmitResult | Promise<SubmitResult>;
  onDone: () => void;
}): ReactNode {
  const { common } = useTemplateLabels(COMMON_LABELS);
  const [text, setText] = useState('');
  const [failure, setFailure] = useState<ReactNode>(null);
  const [pending, setPending] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = text.trim();
    if (pending) return;
    if (value === '') {
      field.current?.focus();
      return;
    }
    setPending(true);
    setFailure(null);
    void runAction(() => onSubmit(value), common.submitFailed).then((error) => {
      setPending(false);
      setFailure(error);
      if (error) return;
      setText('');
      onDone();
    });
  };
  return (
    <form className="g-feed-composer" onSubmit={submit}>
      {user ? (
        <span className="g-feed-composer-avatar" aria-hidden="true">
          <Avatar name={user.name} src={user.avatar} />
        </span>
      ) : null}
      <div className="g-feed-composer-main">
        <ModalTextarea
          ref={field}
          aria-label={label}
          placeholder={placeholder}
          rows={2}
          maxLength={maxLength}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={submitOnModEnter}
        />
        <FormError>{failure}</FormError>
        <div className="g-feed-composer-actions">
          <Button variant="primary" type="submit" loading={pending}>
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

/** 表示の切り替え。タブの並びだけを出し、中身はページが描き直す。 */
function Views({ label, views, view, onViewChange }: { label: string; views?: readonly CommunityView[]; view?: string; onViewChange?: (view: string) => void }): ReactNode {
  return views && views.length > 0 ? <Tabs label={label} items={views} value={view ?? views[0]?.value} onValueChange={onViewChange} /> : null;
}

export interface FeedPageProps extends DataAttributes, PostListProps {
  /** ページの題。既定は「ホーム」。 */
  title?: ReactNode;
  description?: ReactNode;
  /** 渡したときだけ、投稿の欄を出す。返した error は、欄の下に出す。 */
  onPost?: (text: string) => SubmitResult | Promise<SubmitResult>;
  /** 投稿の欄の横に出す、自分。 */
  currentUser?: PostAuthor;
  /** 投稿の字数の上限。 */
  maxLength?: number;
  /** 表示の切り替え（「おすすめ」「フォロー中」）。 */
  views?: readonly CommunityView[];
  view?: string;
  onViewChange?: (view: string) => void;
  /** 開いた後に届いた投稿の数。onShowNew と一緒に渡すと、「新しい投稿を表示」のボタンを出す。 */
  newCount?: number;
  onShowNew?: () => void;
  className?: string;
}

const FEED_LABELS = { feed: feedLabels } as const;

/**
 * フィード。P-57。
 *
 * 題 → 表示の切り替え → 投稿の欄 → 「新しい投稿を表示」→ 投稿の一覧 → 「さらに読み込む」。
 * 開いた後に届いた投稿は、勝手に差し込まない（読んでいる所が動く）。数を知らせるボタンを出し、押されたら利用側が差し込む。
 * 続きは、ボタンで読み込む（勝手に読み込み続けない。フッターへ行けなくなる）。
 */
export function FeedPage({
  title,
  description,
  onPost,
  currentUser,
  maxLength,
  views,
  view,
  onViewChange,
  newCount = 0,
  onShowNew,
  posts,
  loading,
  hasMore,
  onLoadMore,
  onLikeChange,
  onRepostChange,
  onBookmarkChange,
  menuFor,
  onMenuSelect,
  className,
  ...rest
}: FeedPageProps): ReactNode {
  const { feed: f } = useTemplateLabels(FEED_LABELS);
  const { notice, show } = useNotice();
  return (
    <div {...domPassthrough(rest, 'FeedPage')} className={cx('g-feed', className)}>
      <PageHeader title={title ?? f.title} description={description}>
        <Views label={f.views} views={views} view={view} onViewChange={onViewChange} />
      </PageHeader>
      {notice}
      {onPost ? <Composer user={currentUser} label={f.compose} placeholder={f.placeholder} submitLabel={f.post} maxLength={maxLength} onSubmit={onPost} onDone={() => show(f.posted)} /> : null}
      {newCount > 0 && onShowNew ? (
        <div className="g-feed-new">
          <Button size="sm" onClick={onShowNew}>
            {f.newPosts(newCount)}
          </Button>
        </div>
      ) : null}
      <PostList posts={posts} loading={loading} hasMore={hasMore} onLoadMore={onLoadMore} onLikeChange={onLikeChange} onRepostChange={onRepostChange} onBookmarkChange={onBookmarkChange} menuFor={menuFor} onMenuSelect={onMenuSelect} />
    </div>
  );
}

export interface PostDetailPageProps extends DataAttributes, PostHandlers {
  /** ページの題。既定は「投稿」。 */
  title?: ReactNode;
  /** フィードへ戻るリンク。 */
  backHref?: string;
  post: CommunityPost;
  comments: readonly ThreadComment[];
  /** コメントの総数（返信も含む）。見出しの横に出す。 */
  commentCount?: number;
  /** 渡したときだけ、コメントの欄を出す。 */
  onComment?: (text: string) => SubmitResult | Promise<SubmitResult>;
  currentUser?: PostAuthor;
  /** コメントと返信の字数の上限。 */
  maxLength?: number;
  onReply?: CommentThreadProps['onReply'];
  onCommentLikeChange?: CommentThreadProps['onLikeChange'];
  onLoadReplies?: CommentThreadProps['onLoadReplies'];
  commentMenuFor?: CommentThreadProps['menuFor'];
  onCommentMenuSelect?: CommentThreadProps['onMenuSelect'];
  hasMoreComments?: boolean;
  onLoadMoreComments?: () => void | Promise<void>;
  className?: string;
}

const POST_DETAIL_LABELS = { postDetail: postDetailLabels } as const;

/**
 * 投稿の詳細。P-58。
 *
 * 戻るリンク → 題 → 投稿 → コメント（見出しと数 → 書く欄 → スレッド → 続きのボタン）。
 * 投稿の日時は、ここではリンクにしない（いまいるページ）。コメントが無ければ、空の状態を出す。
 */
export function PostDetailPage({
  title,
  backHref,
  post,
  comments,
  commentCount,
  onComment,
  currentUser,
  maxLength,
  onReply,
  onCommentLikeChange,
  onLoadReplies,
  commentMenuFor,
  onCommentMenuSelect,
  hasMoreComments = false,
  onLoadMoreComments,
  onLikeChange,
  onRepostChange,
  onBookmarkChange,
  menuFor,
  onMenuSelect,
  className,
  ...rest
}: PostDetailPageProps): ReactNode {
  const { postDetail: d } = useTemplateLabels(POST_DETAIL_LABELS);
  const phrase = usePhrase();
  const { notice, show } = useNotice();
  const headingId = `${useId()}-comments`;
  return (
    <div {...domPassthrough(rest, 'PostDetailPage')} className={cx('g-post-detail', className)}>
      {backHref ? (
        <p className="g-post-detail-back">
          <SiteLink href={backHref} className="g-auth-link">
            {phrase(d.back)}
          </SiteLink>
        </p>
      ) : null}
      <PageHeader title={title ?? d.title} />
      {notice}
      <PostOf post={{ ...post, href: undefined }} onLikeChange={onLikeChange} onRepostChange={onRepostChange} onBookmarkChange={onBookmarkChange} menuFor={menuFor} onMenuSelect={onMenuSelect} />
      <section className="g-post-detail-comments" aria-labelledby={headingId}>
        <h2 id={headingId} className="g-post-detail-heading">
          {phrase(d.comments)}
          {commentCount === undefined ? null : <span className="g-post-detail-count">{d.commentCount(commentCount)}</span>}
        </h2>
        {onComment ? <Composer user={currentUser} label={d.compose} placeholder={d.compose} submitLabel={d.send} maxLength={maxLength} onSubmit={onComment} onDone={() => show(d.sent)} /> : null}
        {comments.length === 0 ? (
          <EmptyState title={d.emptyTitle} description={onComment ? d.emptyDescription : undefined} headingLevel={3} />
        ) : (
          <CommentThread
            label={d.comments}
            comments={comments}
            onReply={onReply}
            onLikeChange={onCommentLikeChange}
            onLoadReplies={onLoadReplies}
            menuFor={commentMenuFor}
            onMenuSelect={onCommentMenuSelect}
            maxLength={maxLength}
            renderLink={renderLink}
          />
        )}
        {hasMoreComments && onLoadMoreComments ? (
          <div className="g-feed-more">
            <Button onAction={onLoadMoreComments}>{d.loadMore}</Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

export interface ProfileUser extends PostAuthor {
  /** 上の帯の絵（飾り）。 */
  cover?: string;
  /** 自己紹介。 */
  bio?: ReactNode;
}

/** プロフィールの情報の 1 行（場所・Web サイト・登録日）。 */
export interface ProfileDetail {
  label: string;
  value: ReactNode;
  href?: string;
}

/** 投稿・フォローの数。href を渡すと、一覧へのリンクになる。 */
export interface ProfileStat {
  label: string;
  value: number;
  href?: string;
}

export interface ProfilePageProps extends DataAttributes, PostHandlers {
  user: ProfileUser;
  details?: readonly ProfileDetail[];
  stats?: readonly ProfileStat[];
  /** フォローしているか。onFollowChange と一緒に渡すと、ボタンを出す。 */
  following?: boolean;
  onFollowChange?: (following: boolean) => SubmitResult | Promise<SubmitResult>;
  /** 自分のプロフィールのとき、編集のページへのリンク。 */
  editHref?: string;
  /** ボタンの横に足す操作（メッセージを送る、など）。 */
  actions?: ReactNode;
  /** 表示の切り替え（「投稿」「返信」「メディア」）。 */
  views?: readonly CommunityView[];
  view?: string;
  onViewChange?: (view: string) => void;
  /** 投稿の一覧。children を渡した表示では、使わない。 */
  posts?: readonly CommunityPost[];
  loading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void | Promise<void>;
  /** 投稿の一覧の代わりに出すもの（投稿ではない表示）。 */
  children?: ReactNode;
  className?: string;
}

const PROFILE_LABELS = { common: commonLabels, profile: profileLabels } as const;

/**
 * プロフィール。P-59。
 *
 * 上の帯の絵（飾り）→ アバター（飾り）と操作 → 名前（ページの見出し）と ID → 自己紹介 → 情報（場所など）→ 数 → 表示の切り替え → 投稿の一覧。
 * フォローのボタンは、押すと起きることを言葉で伝える（前は「フォローする」。後は「フォロー中」で、「押すと、フォローをやめます」を説明に添える）。
 * 結果は、ページの上の帯で読み上げる。数は短く書く（1.2万）。
 */
export function ProfilePage({
  user,
  details = [],
  stats = [],
  following = false,
  onFollowChange,
  editHref,
  actions,
  views,
  view,
  onViewChange,
  posts = [],
  loading,
  hasMore,
  onLoadMore,
  children,
  onLikeChange,
  onRepostChange,
  onBookmarkChange,
  menuFor,
  onMenuSelect,
  className,
  ...rest
}: ProfilePageProps): ReactNode {
  const { common, profile: p, locale } = useTemplateLabels(PROFILE_LABELS);
  const phrase = usePhrase();
  const { notice, report } = useNotice();
  const hintId = `${useId()}-unfollow`;
  const compact =new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
  return (
    <div {...domPassthrough(rest, 'ProfilePage')} className={cx('g-profile', className)}>
      <div className="g-profile-cover">{user.cover ? <img src={user.cover} alt="" /> : null}</div>
      <div className="g-profile-top">
        <span className="g-profile-avatar" aria-hidden="true">
          <Avatar name={user.name} src={user.avatar} size="lg" />
        </span>
        {onFollowChange || editHref || actions ? (
          <div className="g-profile-actions">
            {actions}
            {editHref ? <SiteButtonLink href={editHref}>{p.edit}</SiteButtonLink> : null}
            {onFollowChange ? (
              <>
                <Button
                  variant={following ? 'secondary' : 'primary'}
                  aria-describedby={following ? hintId : undefined}
                  onAction={async () => report(await runAction(() => onFollowChange(!following), common.submitFailed), following ? p.unfollowed(user.name) : p.followed(user.name))}
                >
                  {following ? p.following : p.follow}
                </Button>
                {/* 説明としてだけ読ませる（aria-describedby は、隠した要素の文も読む） */}
                {following ? (
                  <span id={hintId} hidden>
                    {p.unfollowHint}
                  </span>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="g-profile-identity">
        <h1 className="g-profile-name">{user.name}</h1>
        {user.handle ? <p className="g-profile-handle">@{user.handle}</p> : null}
      </div>
      {user.bio ? <div className="g-profile-bio">{phrase(user.bio)}</div> : null}
      {details.length > 0 ? (
        <ul className="g-profile-details" role="list" aria-label={p.details}>
          {details.map((detail) => (
            <li key={detail.label}>
              <span className="g-profile-detail-label">{detail.label}</span> {detail.href ? <SiteLink href={detail.href}>{detail.value}</SiteLink> : detail.value}
            </li>
          ))}
        </ul>
      ) : null}
      {stats.length > 0 ? (
        <ul className="g-profile-stats" role="list" aria-label={p.stats}>
          {stats.map((stat) => {
            const body = (
              <>
                <strong>{compact.format(stat.value)}</strong> {stat.label}
              </>
            );
            return <li key={stat.label}>{stat.href ? <SiteLink href={stat.href}>{body}</SiteLink> : body}</li>;
          })}
        </ul>
      ) : null}
      {notice}
      <Views label={p.views} views={views} view={view} onViewChange={onViewChange} />
      {children ?? (
        <PostList posts={posts} loading={loading} hasMore={hasMore} onLoadMore={onLoadMore} onLikeChange={onLikeChange} onRepostChange={onRepostChange} onBookmarkChange={onBookmarkChange} menuFor={menuFor} onMenuSelect={onMenuSelect} />
      )}
    </div>
  );
}
