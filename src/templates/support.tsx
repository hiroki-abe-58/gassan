import { useId, useRef, type ReactNode } from 'react';

import { Button } from '../button';
import { Avatar, Badge, DescriptionList, EmptyState, type DescriptionItem, type StatusTone } from '../display';
import { Skeleton } from '../feedback';
import { useFocusAdded, useFocusAfterGone } from '../internal/focus-after';
import { relativeTime } from '../internal/relative-time';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { Tabs, type TabItem } from '../tabs';
import { formatDateTime, runAction, type SubmitResult } from './form';
import { commonLabels, helpCenterLabels, ticketDetailLabels, ticketsLabels } from './labels';
import { CtaSection } from './landing';
import { Composer, SearchForm, useNotice } from './page-parts';
import { WithSiteLayout, type PublicPage } from './site-layout';
import { SiteButtonLink, SiteLink, useSiteConfig, useTemplateLabels, useTimeZone } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/* -------------------------------------------------------------------------- */
/* HelpCenterPage                                                              */
/* -------------------------------------------------------------------------- */

export interface HelpCategory {
  /** 省略すると、行き先を key にする。 */
  id?: string;
  /** 飾りの印（読み上げない）。 */
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  /** カテゴリーの記事の一覧。題がリンクになる。 */
  href: string;
  /** 記事の数。渡すと「12 件の記事」と出す。 */
  count?: number;
}

export interface HelpArticleLink {
  title: string;
  href: string;
}

export interface HelpCenterPageProps extends PublicPage {
  /** 検索を送ったとき（前後の空白は除いて渡す）。渡さなければ、検索の欄を出さない。結果のページへ移るのは利用側。 */
  onSearch?: (text: string) => void;
  categories: readonly HelpCategory[];
  /** よく読まれている記事。渡すと、カテゴリーの下に一覧を出す。 */
  popular?: readonly HelpArticleLink[];
  /** 問い合わせの行き先。省略すると SiteProvider の links.contact。どちらも無ければ、問い合わせの節を出さない。 */
  contactHref?: string;
  /** カテゴリーと問い合わせの間に置くもの（お知らせなど）。 */
  children?: ReactNode;
}

const HELP_CENTER_LABELS = { helpCenter: helpCenterLabels } as const;

/**
 * ヘルプセンターの入口。P-65。
 *
 * 見出し → 検索 → カテゴリー → よく読まれている記事 → 問い合わせ の順に、自分で解決できる道を先に並べる。
 * 検索は、打つたびではなく、送ったときに知らせる（結果は検索のページ P-33 で出す）。
 * カテゴリーは一覧で、題がリンクになる（カードの全体は押せない。印は飾り）。
 */
export function HelpCenterPage({ onSearch, categories, popular, contactHref, children, title, description, layout = true, className, ...rest }: HelpCenterPageProps): ReactNode {
  const { helpCenter: l } = useTemplateLabels(HELP_CENTER_LABELS);
  const { links } = useSiteConfig();
  const phrase = usePhrase();
  const categoriesId = useId();
  const popularId = useId();
  const contact = contactHref ?? links?.contact;
  return (
    <WithSiteLayout layout={layout} className={className} data={domPassthrough(rest, 'HelpCenterPage')}>
      <div className="g-helpcenter">
        <header className="g-public-header">
          <h1 className="g-public-title">{phrase(title ?? l.title)}</h1>
          <p className="g-public-description">{phrase(description ?? l.description)}</p>
          {onSearch ? <SearchForm value="" onSubmit={onSearch} label={l.search} landmark={l.search} /> : null}
        </header>
        <section className="g-helpcenter-section" aria-labelledby={categoriesId}>
          <h2 id={categoriesId} className="g-helpcenter-heading">
            {phrase(l.categories)}
          </h2>
          <ul className="g-helpcenter-categories">
            {categories.map((category) => (
              <li key={category.id ?? category.href} className="g-helpcenter-category">
                {category.icon ? (
                  <span className="g-feature-icon" aria-hidden="true">
                    {category.icon}
                  </span>
                ) : null}
                <h3 className="g-helpcenter-category-title">
                  <SiteLink href={category.href}>{phrase(category.title)}</SiteLink>
                </h3>
                {category.description ? <p className="g-helpcenter-category-description">{phrase(category.description)}</p> : null}
                {category.count === undefined ? null : <p className="g-helpcenter-category-count">{l.articleCount(category.count)}</p>}
              </li>
            ))}
          </ul>
        </section>
        {popular && popular.length > 0 ? (
          <section className="g-helpcenter-section" aria-labelledby={popularId}>
            <h2 id={popularId} className="g-helpcenter-heading">
              {phrase(l.popular)}
            </h2>
            <ul className="g-helpcenter-links">
              {popular.map((article) => (
                <li key={article.href}>
                  <SiteLink href={article.href}>{phrase(article.title)}</SiteLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {children}
        {contact ? <CtaSection title={l.contactTitle} description={l.contactDescription} primary={{ label: l.contact, href: contact }} /> : null}
      </div>
    </WithSiteLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* 問い合わせ（チケット）                                                       */
/* -------------------------------------------------------------------------- */

/**
 * 問い合わせの状態。open は、サポートが対応している。pending は、問い合わせた人の返信を待っている。
 * solved は解決済み（再開できる）。closed は終了（もう書き込めない）。
 */
export type TicketStatus = 'open' | 'pending' | 'solved' | 'closed';

const STATUS_TONE: Record<TicketStatus, StatusTone> = { open: 'info', pending: 'warning', solved: 'success', closed: 'neutral' };

const TICKETS_LABELS = { tickets: ticketsLabels } as const;

/** 日時。「5 分前」と書いて、絶対の日時は title に持つ。 */
function TicketTime({ id, value }: { id?: string; value: Date | string }): ReactNode {
  const { locale } = useTemplateLabels(TICKETS_LABELS);
  const timeZone = useTimeZone();
  const absolute = formatDateTime(value, locale, timeZone);
  return (
    // 相対の時刻は、サーバーとブラウザで分単位がずれうる
    <time id={id} dateTime={absolute.iso} title={absolute.text} suppressHydrationWarning>
      {relativeTime(value, locale, timeZone)}
    </time>
  );
}

export interface TicketSummary {
  id: string;
  subject: string;
  /** 問い合わせの詳細のページ。件名がリンクになる。 */
  href: string;
  status: TicketStatus;
  /** 最後に動きがあった日時。 */
  updatedAt: Date | string;
  /** 見せる番号（「#1042」）。 */
  number?: string;
  /** 最後のやりとりの書き出し。 */
  excerpt?: string;
  /** まだ読んでいない返信がある。「新しい返信」の印を出す。 */
  unread?: boolean;
}

export interface TicketListPageProps extends DataAttributes {
  title?: ReactNode;
  description?: ReactNode;
  tickets: readonly TicketSummary[];
  /** 最初の読み込みの間（tickets が空のとき）、形だけを出す。 */
  loading?: boolean;
  /** 新しい問い合わせを書くページ。渡すと、見出しの横にボタンを出す。 */
  newHref?: string;
  /** 表示の切り替え（「すべて」「対応中」「解決済み」）。絞り込むのは利用側。 */
  views?: readonly TabItem[];
  view?: string;
  onViewChange?: (view: string) => void;
  hasMore?: boolean;
  onLoadMore?: () => void | Promise<void>;
  className?: string;
}

/**
 * 自分の問い合わせの一覧。P-66。
 *
 * 件名（リンク）・書き出し・番号・最後に動いた日時と、状態の印。状態は、色だけでなく言葉で書く。
 * 読んでいない返信は「新しい返信」の印で示す（太字だけにしない）。行の全体は押せない（件名で行く）。
 */
export function TicketListPage({ title, description, tickets, loading = false, newHref, views, view, onViewChange, hasMore = false, onLoadMore, className, ...rest }: TicketListPageProps): ReactNode {
  const { tickets: l } = useTemplateLabels(TICKETS_LABELS);
  const phrase = usePhrase();
  // 最後の「さらに読み込む」はボタンが消えるので、足した最初の問い合わせへフォーカスを移す
  const listRef = useRef<HTMLUListElement>(null);
  const holdMore = useFocusAdded(() => listRef.current);
  return (
    <div {...domPassthrough(rest, 'TicketListPage')} className={cx('g-tickets', className)}>
      <PageHeader
        title={title ?? l.title}
        description={description}
        actions={
          newHref ? (
            <SiteButtonLink href={newHref} variant="primary">
              {l.create}
            </SiteButtonLink>
          ) : null
        }
      >
        {views && views.length > 0 ? <Tabs label={l.views} items={views} value={view ?? views[0]?.value} onValueChange={onViewChange} /> : null}
      </PageHeader>
      {tickets.length === 0 ? (
        loading ? (
          <div className="g-ticket-loading" aria-busy="true">
            <p className="g-sr-only" role="status">
              {l.loading}
            </p>
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} lines={2} />
            ))}
          </div>
        ) : (
          <EmptyState title={l.emptyTitle} description={newHref ? l.emptyDescription : undefined} headingLevel={2} />
        )
      ) : (
        <>
          <ul ref={listRef} className="g-ticket-list" role="list" aria-label={l.list}>
            {tickets.map((ticket) => (
              // tabIndex は、読み込んだ続きの最初の行へフォーカスを移すため（Tab の順には入らない）
              <li key={ticket.id} className="g-ticket-row" tabIndex={-1}>
                <div className="g-ticket-row-main">
                  <p className="g-ticket-row-subject">
                    <SiteLink href={ticket.href}>{phrase(ticket.subject)}</SiteLink>
                  </p>
                  {ticket.excerpt ? <p className="g-ticket-row-excerpt">{phrase(ticket.excerpt)}</p> : null}
                  <p className="g-ticket-row-meta">
                    {ticket.number ? <span className="g-ticket-number">{ticket.number}</span> : null}
                    <span>
                      {l.updated} <TicketTime value={ticket.updatedAt} />
                    </span>
                  </p>
                </div>
                <p className="g-ticket-row-status">
                  {ticket.unread ? <Badge tone="accent">{l.unread}</Badge> : null}
                  <Badge tone={STATUS_TONE[ticket.status]} dot>
                    {l.status[ticket.status]}
                  </Badge>
                </p>
              </li>
            ))}
          </ul>
          {hasMore && onLoadMore ? (
            <div className="g-feed-more">
              <Button
                onAction={() => {
                  holdMore();
                  return onLoadMore();
                }}
              >
                {l.loadMore}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface TicketAttachment {
  name: string;
  href: string;
  /** 見せる大きさ（「1.2 MB」）。 */
  size?: string;
}

export interface TicketMessage {
  id: string;
  author: {
    name: string;
    avatar?: string;
    /** サポートの担当者。名前の横に「サポート」の印を出す。 */
    staff?: boolean;
  };
  at: Date | string;
  /** 本文。書かれた改行のまま出す。 */
  body: string;
  attachments?: readonly TicketAttachment[];
}

export interface TicketDetailPageProps extends DataAttributes {
  /** 一覧へ戻るリンクの行き先。 */
  backHref?: string;
  /** 件名。ページの見出しになる。 */
  subject: string;
  status: TicketStatus;
  /** 見せる番号（「#1042」）。 */
  number?: string;
  /** 問い合わせの情報（種類・作成日・担当など）。 */
  details?: readonly DescriptionItem[];
  /** やりとり。古い順に渡す。 */
  messages: readonly TicketMessage[];
  /** 返信を書く人（アバターを欄の横に出す）。 */
  currentUser?: { name: string; avatar?: string };
  /** 返信を送る。渡さなければ、欄を出さない。解決済み・終了の間も出さない。 */
  onReply?: (text: string) => SubmitResult | Promise<SubmitResult>;
  /** 「解決済みにする」。対応中・返信待ちの間だけ出す。呼ばれたら、利用側が status を替える。 */
  onSolve?: () => SubmitResult | Promise<SubmitResult>;
  /** 「問い合わせを再開する」。解決済みの間だけ出す。 */
  onReopen?: () => SubmitResult | Promise<SubmitResult>;
  /** 返信の最大の文字数。 */
  maxLength?: number;
  className?: string;
}

const TICKET_DETAIL_LABELS = { common: commonLabels, tickets: ticketsLabels, ticketDetail: ticketDetailLabels } as const;

/**
 * 問い合わせの詳細。P-67。
 *
 * 戻るリンク → 件名（h1）と状態 → 情報 → やりとり（古い順の一覧）→ 返信の欄。
 * やりとりは、1 通ずつが article で、名前は「書いた人と日時」。サポートの担当者は、色ではなく「サポート」の印で示す。
 * 「解決済みにする」と「再開する」は、同じ場所の 1 つのボタンが替わる（押した後も、フォーカスがそこに残る）。
 * 解決済みの間は、欄の代わりに案内を出す。終了した問い合わせは、読むだけ。
 */
export function TicketDetailPage({ backHref, subject, status, number, details, messages, currentUser, onReply, onSolve, onReopen, maxLength, className, ...rest }: TicketDetailPageProps): ReactNode {
  const { common, tickets: l, ticketDetail: d } = useTemplateLabels(TICKET_DETAIL_LABELS);
  const phrase = usePhrase();
  const { notice, report, show } = useNotice();
  const base = useId();
  const active = status === 'open' || status === 'pending';
  const toggle = active ? onSolve : status === 'solved' ? onReopen : undefined;
  // 替わる先の操作が無ければ（onReopen を渡していない）、押したボタンは消える。件名の見出しへフォーカスを移す。
  // 見出しは PageHeader が描くので、移すときにだけ tabindex を付ける（Tab の順には入らない）
  const rootRef = useRef<HTMLDivElement>(null);
  const holdToggle = useFocusAfterGone(() => {
    const heading = rootRef.current?.querySelector('h1');
    if (heading) heading.tabIndex = -1;
    return heading;
  });
  return (
    <div {...domPassthrough(rest, 'TicketDetailPage')} ref={rootRef} className={cx('g-ticket-detail', className)}>
      {backHref ? (
        <p className="g-ticket-back">
          <SiteLink href={backHref} className="g-auth-link">
            {phrase(d.back)}
          </SiteLink>
        </p>
      ) : null}
      <PageHeader
        title={subject}
        actions={
          toggle ? (
            <Button
              onAction={async () => {
                holdToggle();
                report(await runAction(toggle, common.submitFailed), active ? d.solved : d.reopened);
              }}
            >
              {active ? d.solve : d.reopen}
            </Button>
          ) : null
        }
      >
        <p className="g-ticket-state">
          <Badge tone={STATUS_TONE[status]} dot>
            {l.status[status]}
          </Badge>
          {number ? <span className="g-ticket-number">{number}</span> : null}
        </p>
      </PageHeader>
      {notice}
      {details && details.length > 0 ? <DescriptionList items={details} /> : null}
      <ol className="g-ticket-messages" aria-label={d.messages}>
        {messages.map((message, index) => {
          const id = `${base}-${String(index)}`;
          return (
            <li key={message.id}>
              <article className="g-ticket-message" aria-labelledby={`${id}-name ${id}-time`}>
                <span className="g-ticket-message-avatar" aria-hidden="true">
                  <Avatar name={message.author.name} src={message.author.avatar} />
                </span>
                <div className="g-ticket-message-main">
                  <p className="g-ticket-message-byline">
                    <span id={`${id}-name`} className="g-ticket-message-name">
                      {message.author.name}
                    </span>
                    {message.author.staff ? <Badge tone="accent">{d.staff}</Badge> : null}
                    <span className="g-ticket-message-time">
                      <TicketTime id={`${id}-time`} value={message.at} />
                    </span>
                  </p>
                  <p className="g-ticket-message-body">{phrase(message.body)}</p>
                  {message.attachments && message.attachments.length > 0 ? (
                    <ul className="g-ticket-attachments" aria-label={d.attachments}>
                      {message.attachments.map((file) => (
                        <li key={file.href}>
                          <a href={file.href}>{file.name}</a>
                          {file.size ? <span className="g-ticket-attachment-size">{file.size}</span> : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </article>
            </li>
          );
        })}
      </ol>
      {active ? (
        onReply ? (
          <Composer user={currentUser} label={d.reply} placeholder={d.reply} submitLabel={d.send} rows={4} maxLength={maxLength} onSubmit={onReply} onDone={() => show(d.sent)} />
        ) : null
      ) : (
        <p className="g-ticket-note">{phrase(status === 'solved' ? d.solvedNote : d.closedNote)}</p>
      )}
    </div>
  );
}
