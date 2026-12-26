import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Button, IconButton } from './button';
import { Avatar } from './display';
import { ModalTextarea } from './inputs';
import { submitOnModEnter } from './internal/dom';
import { useFocusAdded } from './internal/focus-after';
import { Icon, PathIcon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { relativeTime } from './internal/relative-time';
import { useLabels } from './labels';
import { Menu, type MenuEntry } from './overlay';
import { usePhrase } from './phrase';
import { FormError, formatDateTime, runAction, type SubmitResult } from './templates/form';
import { useTimeZone } from './templates/site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 印。この部品だけが使うので、共有の ICONS には入れない。 */
const REACTION_ICONS = {
  like: 'M10 16.5s-6-3.6-6-8a3.4 3.4 0 0 1 6-2.1 3.4 3.4 0 0 1 6 2.1c0 4.4-6 8-6 8Z',
  repost: 'M5 9V7a2 2 0 0 1 2-2h8m0 0-2.5-2.5M15 5l-2.5 2.5M15 11v2a2 2 0 0 1-2 2H5m0 0 2.5 2.5M5 15l2.5-2.5',
  bookmark: 'M6 3.5h8v13l-4-3-4 3v-13Z',
} as const;
const REPLY_ICON = 'M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v6a1.5 1.5 0 0 1-1.5 1.5H9l-3.5 3v-3A1.5 1.5 0 0 1 4 11.5v-6Z';

type LinkRenderer = (link: { className?: string; href: string; children: ReactNode }) => ReactNode;

/** 数を短く書く（1.2万・1.2K）。0 以下は出さない。 */
function compactCount(count: number | undefined, locale: string): string | null {
  if (count === undefined || count <= 0) return null;
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(count);
}

/** 印の横の、読み上げにだけ出す名前と、見える数。間に空白を置いて、「いいね 12」と区切って読ませる（並べるだけだと「Like12」になる）。 */
function ReactionText({ label, count }: { label: string; count: string | null }): ReactNode {
  return (
    <>
      <span className="g-sr-only">{label}</span>
      {count === null ? null : (
        <>
          {' '}
          <span className="g-reaction-count">{count}</span>
        </>
      )}
    </>
  );
}

export interface ReactionButtonProps extends DataAttributes {
  /** ボタンの名前（「いいね」）。押した状態は aria-pressed で伝えるので、状態で変えない。 */
  label: string;
  /** 印の種類。既定 'like'。 */
  kind?: keyof typeof REACTION_ICONS;
  /** 印を差し替える（20×20 の svg）。 */
  icon?: ReactNode;
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  /** 横に出す数。0 か渡さなければ出さない。 */
  count?: number;
  className?: string;
}

/**
 * 押して切り替える、数つきのボタン（いいね・リポスト・ブックマーク）。U-56。
 *
 * 状態は aria-pressed で伝え、名前（label）は変えない。数は名前に続けて読まれる（「いいね 12」）。
 * 押した状態は、色だけでなく、印の塗り（リポストは線の太さ）と数の太さでも示す。値は利用側が持つ（押したら onPressedChange）。
 */
export function ReactionButton({ label, kind = 'like', icon, pressed, onPressedChange, count, className, ...rest }: ReactionButtonProps): ReactNode {
  const labels = useLabels();
  const shown = compactCount(count, labels.locale);
  return (
    <button
      {...domPassthrough(rest, 'ReactionButton')}
      type="button"
      className={cx('g-reaction', className)}
      data-kind={kind}
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
    >
      {icon ?? <PathIcon d={REACTION_ICONS[kind]} />}
      <ReactionText label={label} count={shown} />
    </button>
  );
}

export interface PostAuthor {
  name: string;
  /** @ を除いた ID（「aoi」）。 */
  handle?: string;
  /** アバターの画像。無ければ名前の頭文字。 */
  avatar?: string;
  /** プロフィールへのリンク。 */
  href?: string;
}

export interface PostImage {
  src: string;
  alt: string;
  /** 渡すと、絵をリンクにする（大きい絵へ）。 */
  href?: string;
}

/** 書いた人の名前・ID・印・日時の 1 行。投稿とコメントで共有する。 */
function Byline({
  prefix,
  author,
  date,
  href,
  badge,
  edited,
  nameId,
  timeId,
  renderLink,
}: {
  prefix: 'g-post' | 'g-comment';
  author: PostAuthor;
  date: Date | string;
  href?: string;
  badge?: ReactNode;
  edited?: boolean;
  nameId: string;
  timeId: string;
  renderLink?: LinkRenderer;
}): ReactNode {
  const labels = useLabels();
  const timeZone = useTimeZone();
  const absolute = formatDateTime(date, labels.locale, timeZone);
  const link = (target: string, children: ReactNode): ReactNode => (renderLink ? renderLink({ href: target, children }) : <a href={target}>{children}</a>);
  const time = (
    // 相対の時刻は、サーバーとブラウザで分単位がずれうる
    <time id={timeId} dateTime={absolute.iso} title={absolute.text} suppressHydrationWarning>
      {relativeTime(date, labels.locale, timeZone)}
    </time>
  );
  return (
    <p className={`${prefix}-byline`}>
      <span id={nameId} className={`${prefix}-name`}>
        {author.href ? link(author.href, author.name) : author.name}
      </span>
      {author.handle ? <span className={`${prefix}-handle`}>@{author.handle}</span> : null}
      {badge}
      <span className={`${prefix}-time`}>{href ? link(href, time) : time}</span>
      {edited ? <span className={`${prefix}-edited`}>{labels.edited}</span> : null}
    </p>
  );
}

export interface PostProps extends DataAttributes {
  author: PostAuthor;
  /** 投稿した日時（Date か ISO 8601 の文字列）。「5 分前」のように書き、7 日より前は日付。 */
  date: Date | string;
  /** 投稿のページへのリンク。渡すと、日時がリンクになる。 */
  href?: string;
  /** 本文。改行はそのまま出る。 */
  children: ReactNode;
  images?: readonly PostImage[];
  /** 名前の横に置く印（「固定」など）。 */
  badge?: ReactNode;
  edited?: boolean;
  /** 返信のリンク（投稿のページのコメントの所）。渡したときだけ出す。 */
  replyHref?: string;
  replyCount?: number;
  /** 渡したときだけ、いいねのボタンを出す。 */
  onLikeChange?: (liked: boolean) => void;
  liked?: boolean;
  likeCount?: number;
  onRepostChange?: (reposted: boolean) => void;
  reposted?: boolean;
  repostCount?: number;
  onBookmarkChange?: (bookmarked: boolean) => void;
  bookmarked?: boolean;
  /** 渡すと、右上にメニューのボタンを出す。 */
  menu?: readonly MenuEntry[];
  onMenuSelect?: (value: string) => void;
  /** ルーターのリンクで送るときの描き方。 */
  renderLink?: LinkRenderer;
  className?: string;
}

/**
 * 投稿。U-57。
 *
 * article（名前は、書いた人と日時）の中に、アバター → 名前・ID・日時 → 本文 → 絵 → 返信・リポスト・いいね・ブックマークの順に並べる。
 * アバターは飾り（名前は横に出ている）。日時は time 要素で、相対の書き方（「5 分前」）にし、絶対の日時を title に持つ。
 * ボタンは、渡したものだけを出す。カード全体は押せない（中に押せるものがあるため）。投稿のページへは、日時のリンクで行く。
 */
export function Post({
  author,
  date,
  href,
  children,
  images,
  badge,
  edited,
  replyHref,
  replyCount,
  onLikeChange,
  liked = false,
  likeCount,
  onRepostChange,
  reposted = false,
  repostCount,
  onBookmarkChange,
  bookmarked = false,
  menu,
  onMenuSelect,
  renderLink,
  className,
  ...rest
}: PostProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const id = useId();
  const nameId = `${id}-name`;
  const timeId = `${id}-time`;
  const replies = compactCount(replyCount, labels.locale);
  const reply = replyHref
    ? {
        className: 'g-reaction',
        href: replyHref,
        children: (
          <>
            <PathIcon d={REPLY_ICON} />
            <ReactionText label={labels.reply} count={replies} />
          </>
        ),
      }
    : null;
  const hasActions = reply !== null || onLikeChange !== undefined || onRepostChange !== undefined || onBookmarkChange !== undefined;
  return (
    <article {...domPassthrough(rest, 'Post')} className={cx('g-post', className)} aria-labelledby={`${nameId} ${timeId}`}>
      <span className="g-post-avatar" aria-hidden="true">
        <Avatar name={author.name} src={author.avatar} />
      </span>
      <div className="g-post-main">
        <div className="g-post-head">
          <Byline prefix="g-post" author={author} date={date} href={href} badge={badge} edited={edited} nameId={nameId} timeId={timeId} renderLink={renderLink} />
          {menu && menu.length > 0 ? (
            <Menu
              align="end"
              trigger={
                <IconButton label={labels.moreActionsFor(author.name)} size="sm">
                  <Icon name="more" />
                </IconButton>
              }
              items={menu}
              onSelect={onMenuSelect}
            />
          ) : null}
        </div>
        <div className="g-post-body">{phrase(children)}</div>
        {images && images.length > 0 ? (
          <ul className="g-post-images" role="list">
            {images.map((image, index) => {
              const img = <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />;
              return <li key={index}>{image.href ? renderLink ? renderLink({ href: image.href, children: img }) : <a href={image.href}>{img}</a> : img}</li>;
            })}
          </ul>
        ) : null}
        {hasActions ? (
          <div className="g-post-actions">
            {reply ? renderLink ? renderLink(reply) : <a {...reply} /> : null}
            {onRepostChange ? <ReactionButton kind="repost" label={labels.repost} pressed={reposted} count={repostCount} onPressedChange={onRepostChange} /> : null}
            {onLikeChange ? <ReactionButton label={labels.like} pressed={liked} count={likeCount} onPressedChange={onLikeChange} /> : null}
            {onBookmarkChange ? <ReactionButton kind="bookmark" label={labels.bookmark} pressed={bookmarked} onPressedChange={onBookmarkChange} /> : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export interface ThreadComment {
  id: string;
  author: PostAuthor;
  date: Date | string;
  content: ReactNode;
  /** 名前の横に置く印（「投稿者」など）。 */
  badge?: ReactNode;
  edited?: boolean;
  /** 消されたコメント。本文の代わりに「このコメントは削除されました」と書き、返信だけを残す。 */
  deleted?: boolean;
  liked?: boolean;
  likeCount?: number;
  replies?: readonly ThreadComment[];
  /** 返信の総数。replies より多ければ、残りを出すボタンを置く（onLoadReplies を渡したとき）。 */
  replyCount?: number;
}

export interface CommentThreadProps extends DataAttributes {
  /** コメントの一覧の名前（「コメント」）。 */
  label: string;
  comments: readonly ThreadComment[];
  /** 渡したときだけ、返信のボタンを出す。返した error は、欄の下に出す。 */
  onReply?: (parentId: string, text: string) => SubmitResult | Promise<SubmitResult>;
  /** 渡したときだけ、いいねのボタンを出す。 */
  onLikeChange?: (id: string, liked: boolean) => void;
  /** まだ読み込んでいない返信を出す。Promise を返すと、済むまでボタンを処理中にする。 */
  onLoadReplies?: (id: string) => void | Promise<void>;
  /** コメントごとのメニュー。空なら、ボタンを出さない。 */
  menuFor?: (comment: ThreadComment) => readonly MenuEntry[];
  onMenuSelect?: (id: string, value: string) => void;
  /** 字下げする深さ。これより深い返信は、同じ位置に並べる。既定 3。 */
  maxDepth?: number;
  /** 返信の字数の上限。 */
  maxLength?: number;
  renderLink?: LinkRenderer;
  className?: string;
}

/**
 * 返信の欄。開いたら欄へフォーカスを移す。送れなかったら、書いた文を残して理由を出す。
 * 送っている間（pending。スレッドが持つ）は、キャンセルも押せない（欄を外すと、失敗の理由の行き場が無くなる）。
 */
function ReplyForm({
  name,
  maxLength,
  pending,
  onSubmit,
  onCancel,
}: {
  name: string;
  maxLength?: number;
  pending: boolean;
  onSubmit: (text: string) => Promise<ReactNode>;
  onCancel: () => void;
}): ReactNode {
  const labels = useLabels();
  const [text, setText] = useState('');
  const [failure, setFailure] = useState<ReactNode>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => field.current?.focus(), []);
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = text.trim();
    if (pending) return;
    if (value === '') {
      field.current?.focus();
      return;
    }
    setFailure(null);
    // 送れたら、親がこの欄を外す
    void onSubmit(value).then(setFailure);
  };
  return (
    <form className="g-comment-reply" onSubmit={submit}>
      <ModalTextarea
        ref={field}
        aria-label={labels.replyTo(name)}
        rows={2}
        maxLength={maxLength}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={submitOnModEnter}
      />
      <FormError>{failure}</FormError>
      <div className="g-comment-reply-actions">
        <Button variant="tertiary" size="sm" aria-disabled={pending ? true : undefined} onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button variant="primary" size="sm" type="submit" loading={pending}>
          {labels.sendReply}
        </Button>
      </div>
    </form>
  );
}

/**
 * コメントのスレッド。U-58。
 *
 * コメントは一覧（ul）の項目で、返信は項目の中の一覧にする（入れ子が、そのまま返信の関係になる）。字下げは maxDepth まで。
 * 返信のボタンで、そのコメントの下に欄を開く（開くのは 1 つだけ）。送れたら欄を閉じて、ボタンへフォーカスを戻し、送ったことを読み上げる。
 * 返信のある項目は、「返信 3件」のボタン（aria-expanded）で畳める。値は利用側が持つ（送る・いいね・読み込みは、呼ばれたら props を替える）。
 */
export function CommentThread({
  label,
  comments,
  onReply,
  onLikeChange,
  onLoadReplies,
  menuFor,
  onMenuSelect,
  maxDepth = 3,
  maxLength,
  renderLink,
  className,
  ...rest
}: CommentThreadProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const baseId = useId();
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  /** 返信を送っている間。開く欄は 1 つなので、済むまで欄を開け閉めさせない（遅れて済んだ返信が、別の欄を閉じないように）。 */
  const [sending, setSending] = useState(false);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [status, setStatus] = useState('');
  const replyButtons = useRef(new Map<string, HTMLButtonElement>());
  const lastReplying = useRef<string | null>(null);
  // 欄を閉じたら、開いたボタンへフォーカスを戻す
  useEffect(() => {
    if (replyingTo === null && lastReplying.current !== null) replyButtons.current.get(lastReplying.current)?.focus();
    lastReplying.current = replyingTo;
  }, [replyingTo]);
  /** 「ほかの返信を表示」を押した返信の一覧の id。残りを全部読み込むとボタンが消えるので、足した最初の返信へ移す。 */
  const moreListId = useRef('');
  const holdMore = useFocusAdded(() => document.getElementById(moreListId.current));

  const send = async (comment: ThreadComment, text: string): Promise<ReactNode> => {
    if (!onReply) return null;
    setSending(true);
    const failure = await runAction(() => onReply(comment.id, text), labels.sendFailed);
    setSending(false);
    if (failure) return failure;
    // 畳んだままだと、送った返信が見えない
    setCollapsed((current) => {
      if (!current.has(comment.id)) return current;
      const next = new Set(current);
      next.delete(comment.id);
      return next;
    });
    // 閉じるのは、送った欄だけ
    setReplyingTo((current) => (current === comment.id ? null : current));
    setStatus(labels.replySent);
    return null;
  };

  const item = (comment: ThreadComment, depth: number, path: string): ReactNode => {
    const nameId = `${baseId}-${path}-name`;
    const timeId = `${baseId}-${path}-time`;
    const repliesId = `${baseId}-${path}-replies`;
    const formId = `${baseId}-${path}-form`;
    const replies = comment.replies ?? [];
    const total = Math.max(comment.replyCount ?? 0, replies.length);
    const open = !collapsed.has(comment.id);
    const replying = replyingTo === comment.id;
    const menu = comment.deleted ? [] : (menuFor?.(comment) ?? []);
    const canLike = onLikeChange !== undefined && !comment.deleted;
    const canReply = onReply !== undefined && !comment.deleted;
    const hasActions = canLike || canReply || replies.length > 0 || menu.length > 0;
    return (
      // tabIndex は、読み込んだ続きの最初の項目へフォーカスを移すため（Tab の順には入らない）
      <li key={comment.id} className="g-comment-item" tabIndex={-1}>
        <article className="g-comment" aria-labelledby={`${nameId} ${timeId}`}>
          <span className="g-comment-avatar" aria-hidden="true">
            <Avatar name={comment.author.name} src={comment.author.avatar} size="sm" />
          </span>
          <div className="g-comment-main">
            <Byline prefix="g-comment" author={comment.author} date={comment.date} badge={comment.badge} edited={comment.edited && !comment.deleted} nameId={nameId} timeId={timeId} renderLink={renderLink} />
            {comment.deleted ? <p className="g-comment-deleted">{phrase(labels.deletedComment)}</p> : <div className="g-comment-body">{phrase(comment.content)}</div>}
            {hasActions ? (
              <div className="g-comment-actions">
                {canLike ? <ReactionButton label={labels.like} pressed={comment.liked === true} count={comment.likeCount} onPressedChange={(next) => onLikeChange(comment.id, next)} /> : null}
                {canReply ? (
                  <button
                    ref={(node) => {
                      if (node) replyButtons.current.set(comment.id, node);
                      else replyButtons.current.delete(comment.id);
                    }}
                    type="button"
                    className="g-comment-action"
                    aria-expanded={replying}
                    aria-controls={replying ? formId : undefined}
                    aria-disabled={sending ? true : undefined}
                    onClick={() => {
                      if (sending) return;
                      setStatus('');
                      setReplyingTo(replying ? null : comment.id);
                    }}
                  >
                    {labels.reply}
                  </button>
                ) : null}
                {replies.length > 0 ? (
                  <button
                    type="button"
                    className="g-comment-action"
                    aria-expanded={open}
                    aria-controls={open ? repliesId : undefined}
                    onClick={() =>
                      setCollapsed((current) => {
                        const next = new Set(current);
                        if (open) next.add(comment.id);
                        else next.delete(comment.id);
                        return next;
                      })
                    }
                  >
                    {labels.replyCount(total)}
                    <Icon name="chevronDown" className="g-comment-chevron" />
                  </button>
                ) : null}
                {menu.length > 0 ? (
                  <Menu
                    align="end"
                    trigger={
                      <IconButton label={labels.moreActionsFor(comment.author.name)} size="sm">
                        <Icon name="more" />
                      </IconButton>
                    }
                    items={menu}
                    onSelect={(value) => onMenuSelect?.(comment.id, value)}
                  />
                ) : null}
              </div>
            ) : null}
            {replying ? (
              <div id={formId}>
                <ReplyForm name={comment.author.name} maxLength={maxLength} pending={sending} onSubmit={(text) => send(comment, text)} onCancel={() => setReplyingTo(null)} />
              </div>
            ) : null}
          </div>
        </article>
        {replies.length > 0 && open ? (
          <ul id={repliesId} className={depth < maxDepth ? 'g-comment-replies' : 'g-comment-replies g-comment-replies-flat'} role="list">
            {replies.map((reply, index) => item(reply, depth + 1, `${path}-${String(index)}`))}
          </ul>
        ) : null}
        {onLoadReplies && open && total > replies.length ? (
          <div className={depth < maxDepth ? 'g-comment-more' : 'g-comment-more g-comment-replies-flat'}>
            <Button
              variant="tertiary"
              size="sm"
              onAction={() => {
                moreListId.current = repliesId;
                holdMore();
                return onLoadReplies(comment.id);
              }}
            >
              {labels.moreReplies(total - replies.length)}
            </Button>
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <div {...domPassthrough(rest, 'CommentThread')} className={cx('g-comments', className)}>
      <ul className="g-comment-list" role="list" aria-label={label}>
        {comments.map((comment, index) => item(comment, 1, String(index)))}
      </ul>
      <p className="g-sr-only" role="status">
        {status}
      </p>
    </div>
  );
}
