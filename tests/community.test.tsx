/**
 * コミュニティの部品とページ（U-56〜U-58・P-57〜P-59）。
 *
 * 数つきの切り替えボタン（ReactionButton）・投稿（Post）・コメントのスレッド（CommentThread）と、
 * フィード・投稿の詳細・プロフィールのページ。値は利用側が持つので、テストは「呼ばれた値」と「渡し直した後の形」を見る。
 * 相対の時刻を見るので、いまの時刻を止める（Date だけ。待ち時間は本物のまま進む）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CommentThread,
  FeedPage,
  GassanProvider,
  Post,
  PostDetailPage,
  ProfilePage,
  ReactionButton,
  SiteProvider,
  englishLabels,
  type CommunityPost,
  type ThreadComment,
} from '../src';
import { relativeTime } from '../src/internal/relative-time';

const strip =(css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
const templatesCss = strip(readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8'));
const stylesCss = strip(readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8'));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
  // 日本時間の 2026-12-23 12:00
  vi.setSystemTime(new Date('2026-12-23T03:00:00Z'));
});

function Site({ children }: { children: ReactNode }): ReactNode {
  return (
    <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="Asia/Tokyo">
      {children}
    </SiteProvider>
  );
}
const renderInSite = (node: ReactNode) => render(<Site>{node}</Site>);
const texts = (nodes: Iterable<Element>): string[] => [...nodes].map((node) => node.textContent ?? '');

const AOI = { name: '佐藤 あおい', handle: 'aoi', href: '/u/aoi' };
const HARU = { name: '森 はると', handle: 'haru' };

const POSTS: CommunityPost[] = [
  { id: 'p1', author: AOI, date: '2026-12-23T02:55:00Z', content: '予約の枠を、消さずに残すことにした。', href: '/p/p1', replyCount: 3, likeCount: 12, liked: true, repostCount: 2 },
  { id: 'p2', author: HARU, date: '2026-12-22T03:00:00Z', content: 'トーストの時間を、文字の数から決める。', href: '/p/p2' },
];

const COMMENTS: ThreadComment[] = [
  {
    id: 'c1',
    author: HARU,
    date: '2026-12-23T02:30:00Z',
    content: '取り消し線は、色だけに頼らないためですか。',
    likeCount: 2,
    replyCount: 3,
    replies: [
      { id: 'c1-1', author: AOI, date: '2026-12-23T02:40:00Z', content: 'そうです。', badge: <span>投稿者</span>, replies: [{ id: 'c1-1-1', author: HARU, date: '2026-12-23T02:50:00Z', content: 'なるほど。' }] },
    ],
  },
  { id: 'c2', author: AOI, date: '2026-12-23T02:45:00Z', content: '消した。', deleted: true, replies: [{ id: 'c2-1', author: HARU, date: '2026-12-23T02:58:00Z', content: '残します。' }] },
];

describe('数つきの切り替えボタン / U-56', () => {
  it('U-56 ReactionButton は aria-pressed で状態を伝え、名前は変えず、数を続けて読む', () => {
    const { rerender } = render(<ReactionButton label="いいね" pressed={false} count={12} onPressedChange={() => undefined} />);
    const button = screen.getByRole('button', { name: 'いいね 12' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAttribute('type', 'button');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    rerender(<ReactionButton label="いいね" pressed count={13} onPressedChange={() => undefined} />);
    expect(screen.getByRole('button', { name: 'いいね 13' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('U-56 押すと、反対の値で onPressedChange を呼ぶ（値は自分で持たない）', async () => {
    const onPressedChange = vi.fn();
    render(<ReactionButton label="ブックマーク" kind="bookmark" pressed={false} onPressedChange={onPressedChange} />);
    const button = screen.getByRole('button', { name: 'ブックマーク' });
    await userEvent.click(button);
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    // 渡し直されるまで、見た目は変えない
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAttribute('data-kind', 'bookmark');
  });

  it('U-56 数は短く書き、0 のときは出さない', () => {
    render(
      <>
        <ReactionButton label="いいね" pressed={false} count={12_300} onPressedChange={() => undefined} />
        <ReactionButton label="リポスト" kind="repost" pressed={false} count={0} onPressedChange={() => undefined} />
        <GassanProvider labels={englishLabels}>
          <ReactionButton label="Like" pressed={false} count={12_300} onPressedChange={() => undefined} />
        </GassanProvider>
      </>,
    );
    expect(screen.getByRole('button', { name: 'いいね 1.2万' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'リポスト' }).querySelector('.g-reaction-count')).toBeNull();
    expect(screen.getByRole('button', { name: 'Like 12.3K' })).toBeInTheDocument();
  });

  it('U-56 押した状態を、色・印の塗り・数の太さで示す形を CSS が持つ', () => {
    expect(stylesCss).toMatch(/\.g-reaction\[aria-pressed="true"\]\s*\{\s*color:\s*var\(--g-accent\)/);
    expect(stylesCss).toMatch(/\.g-reaction\[aria-pressed="true"\]:is\(\[data-kind="like"\], \[data-kind="bookmark"\]\) path\s*\{\s*fill:\s*currentColor/);
    expect(stylesCss).toMatch(/\.g-reaction\[aria-pressed="true"\]\[data-kind="repost"\] path\s*\{\s*stroke-width:/);
    expect(stylesCss).toMatch(/\.g-reaction\[aria-pressed="true"\] > \.g-reaction-count\s*\{\s*font-weight:\s*650/);
    // 見える大きさは 36px、当たりは --g-tap まで
    expect(stylesCss).toMatch(/:is\(\.g-reaction, \.g-comment-action\)::before\s*\{[^}]*inset:\s*calc\(\(36px - var\(--g-tap\)\) \/ 2\) 0/);
    expect(stylesCss).toMatch(/\.g-reaction-count\s*\{\s*font-variant-numeric:\s*tabular-nums/);
  });
});

describe('投稿 / U-57', () => {
  it('U-57 Post は、書いた人と日時が名前の article で、アバターは飾り', () => {
    renderInSite(
      <Post author={AOI} date="2026-12-23T02:55:00Z">
        予約の枠を、消さずに残すことにした。
      </Post>,
    );
    const post = screen.getByRole('article', { name: '佐藤 あおい 5 分前' });
    expect(post).toHaveClass('g-post');
    expect(post.querySelector('.g-post-avatar')).toHaveAttribute('aria-hidden', 'true');
    expect(post.querySelector('.g-post-handle')).toHaveTextContent('@aoi');
    expect(post.querySelector('.g-post-body')).toHaveTextContent('予約の枠を、消さずに残すことにした。');
    // 渡していない操作は出さない
    expect(within(post).queryByRole('button')).toBeNull();
    expect(post.querySelector('.g-post-actions')).toBeNull();
  });

  it('U-57 日時は time 要素で、相対の書き方にし、絶対の日時を title に持つ', () => {
    renderInSite(
      <Post author={HARU} date="2026-12-22T03:00:00Z">
        本文
      </Post>,
    );
    const time = document.querySelector('.g-post-time time') as HTMLElement;
    expect(time).toHaveTextContent('昨日');
    expect(time).toHaveAttribute('dateTime', '2026-12-22T03:00:00.000Z');
    // SiteProvider の timeZone（日本時間）で書く
    expect(time.title).toBe('2026/12/22 12:00');
  });

  it('U-57 相対の時刻の日の段は、経った時間ではなく、時間帯の中の暦の日の差で書く', () => {
    // 日本時間 12/26 23:00 に見る 12/25 00:30（46 時間半前）は、暦では昨日
    vi.setSystemTime(new Date('2026-12-26T14:00:00Z'));
    expect(relativeTime('2026-12-24T15:30:00Z', 'ja', 'Asia/Tokyo')).toBe('昨日');
    // 日本時間 12/26 10:00 に見る 12/24 22:30（35 時間半前）は、暦では一昨日
    vi.setSystemTime(new Date('2026-12-26T01:00:00Z'));
    expect(relativeTime('2026-12-24T13:30:00Z', 'ja', 'Asia/Tokyo')).toBe('一昨日');
    // 同じ時刻でも、時間帯が違えば暦の日が違う（UTC では 12/26 01:00 と 12/24 13:30 で、2 日前）
    expect(relativeTime('2026-12-24T13:30:00Z', 'en', 'UTC')).toBe('2 days ago');
    // 6 日と 14 時間前（暦では 7 日前）は、日付で書く（「7 日前」にしない）
    vi.setSystemTime(new Date('2026-12-26T03:00:00Z'));
    expect(relativeTime('2026-12-19T13:00:00Z', 'ja', 'Asia/Tokyo')).toBe('12月19日');
    expect(relativeTime('2026-12-20T03:00:00Z', 'ja', 'Asia/Tokyo')).toBe('6 日前');
  });

  it('U-57 相対の時刻の分と時間は切り捨てる（「60 分前」「24 時間前」と書かない）', () => {
    vi.setSystemTime(new Date('2026-12-26T03:00:00Z'));
    expect(relativeTime('2026-12-26T02:00:20Z', 'ja', 'Asia/Tokyo')).toBe('59 分前');
    expect(relativeTime('2026-12-25T03:20:00Z', 'ja', 'Asia/Tokyo')).toBe('23 時間前');
    expect(relativeTime('2026-12-26T02:59:01Z', 'ja', 'Asia/Tokyo')).toBe('今');
    // 先の日時も同じ（0 の方向へ切り捨てる）
    expect(relativeTime('2026-12-26T03:59:40Z', 'ja', 'Asia/Tokyo')).toBe('59 分後');
  });

  it('U-57 読めない日時の相対の時刻は、空にする（落とさない）', () => {
    expect(relativeTime('not a date', 'ja', 'Asia/Tokyo')).toBe('');
    expect(relativeTime(new Date(Number.NaN), 'en')).toBe('');
  });

  it('U-57 7 日より前の投稿は日付で書き、年は SiteProvider の時間帯で比べる', () => {
    renderInSite(
      <>
        <Post author={HARU} date="2026-12-01T03:00:00Z">
          今年
        </Post>
        <Post author={HARU} date="2025-12-31T16:00:00Z">
          去年
        </Post>
      </>,
    );
    // 2 つ目は、日本時間では 2026 年 1 月 1 日（いまと同じ年なので、年は書かない）
    expect(texts(document.querySelectorAll('.g-post-time time'))).toEqual(['12月1日', '1月1日']);
  });

  it('U-57 いまと違う年の投稿は、日付に年を書く', () => {
    renderInSite(
      <Post author={HARU} date="2025-06-10T03:00:00Z">
        去年
      </Post>,
    );
    expect(document.querySelector('.g-post-time time')).toHaveTextContent('2025年6月10日');
  });

  it('U-57 href を渡すと日時がリンクになり、書いた人の名前はプロフィールへのリンクになる', () => {
    renderInSite(
      <Post author={AOI} date="2026-12-23T02:00:00Z" href="/p/p1">
        本文
      </Post>,
    );
    expect(screen.getByRole('link', { name: '佐藤 あおい' })).toHaveAttribute('href', '/u/aoi');
    expect(screen.getByRole('link', { name: '1 時間前' })).toHaveAttribute('href', '/p/p1');
    // 投稿の全体は押せない（リンクは 2 つだけ）
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('U-57 ボタンは渡したものだけを出し、押すと反対の値を知らせる', async () => {
    const onLikeChange = vi.fn();
    const onRepostChange = vi.fn();
    const onBookmarkChange = vi.fn();
    renderInSite(
      <Post author={AOI} date="2026-12-23T02:00:00Z" liked likeCount={12} onLikeChange={onLikeChange} repostCount={2} onRepostChange={onRepostChange} onBookmarkChange={onBookmarkChange}>
        本文
      </Post>,
    );
    const actions = document.querySelector('.g-post-actions') as HTMLElement;
    expect(texts(within(actions).getAllByRole('button'))).toEqual(['リポスト 2', 'いいね 12', 'ブックマーク']);
    await userEvent.click(screen.getByRole('button', { name: 'いいね 12' }));
    expect(onLikeChange).toHaveBeenLastCalledWith(false);
    await userEvent.click(screen.getByRole('button', { name: 'リポスト 2' }));
    expect(onRepostChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(screen.getByRole('button', { name: 'ブックマーク' }));
    expect(onBookmarkChange).toHaveBeenLastCalledWith(true);
  });

  it('U-57 返信はリンクで、数を続けて読む', () => {
    renderInSite(
      <Post author={AOI} date="2026-12-23T02:00:00Z" replyHref="/p/p1" replyCount={3}>
        本文
      </Post>,
    );
    const reply = screen.getByRole('link', { name: '返信 3' });
    expect(reply).toHaveAttribute('href', '/p/p1');
    expect(reply).toHaveClass('g-reaction');
  });

  it('U-57 メニューのボタンは、書いた人の名前の入った名前を持ち、選ぶと値を知らせる', async () => {
    const onMenuSelect = vi.fn();
    renderInSite(
      <Post author={AOI} date="2026-12-23T02:00:00Z" menu={[{ value: 'copy', label: 'リンクをコピー' }, { value: 'report', label: '報告する', tone: 'danger' }]} onMenuSelect={onMenuSelect}>
        本文
      </Post>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'その他の操作: 佐藤 あおい' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: '報告する' }));
    expect(onMenuSelect).toHaveBeenLastCalledWith('report');
  });

  it('U-57 絵は一覧で、遅れて読み込み、href があればリンクにする', () => {
    renderInSite(
      <Post
        author={AOI}
        date="2026-12-23T02:00:00Z"
        images={[
          { src: '/a.png', alt: '時刻の枠の並び', href: '/a-large.png' },
          { src: '/b.png', alt: '' },
        ]}
      >
        本文
      </Post>,
    );
    const list = document.querySelector('.g-post-images') as HTMLElement;
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    const image = screen.getByRole('img', { name: '時刻の枠の並び' });
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image.closest('a')).toHaveAttribute('href', '/a-large.png');
    expect(list.querySelectorAll('a')).toHaveLength(1);
  });

  it('U-57 本文の改行を残し、絵の並びを枚数で変える形を CSS が持つ', () => {
    expect(stylesCss).toMatch(/:is\(\.g-post-body, \.g-comment-body\)\s*\{[^}]*white-space:\s*pre-line;\s*overflow-wrap:\s*anywhere/);
    expect(stylesCss).toMatch(/\.g-post\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*auto minmax\(0,\s*1fr\)/);
    expect(stylesCss).toMatch(/\.g-post-images:has\(> :nth-child\(2\)\)\s*\{\s*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
    expect(stylesCss).toMatch(/\.g-post-images > li:nth-child\(3\):last-child\s*\{\s*grid-column:\s*1 \/ -1/);
    // 日時は途中で折らない
    expect(stylesCss).toMatch(/:is\(\.g-post-time, \.g-comment-time\)\s*\{[^}]*white-space:\s*nowrap/);
    // ブックマークは、終わりの側へ離す
    expect(stylesCss).toMatch(/\.g-post-actions > \[data-kind="bookmark"\]\s*\{\s*margin-inline-start:\s*auto/);
  });
});

describe('コメントのスレッド / U-58', () => {
  it('U-58 CommentThread は名前のある一覧で、返信は項目の中の一覧にする', () => {
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} />);
    const list = screen.getByRole('list', { name: 'コメント' });
    expect(list.children).toHaveLength(2);
    const first = list.children[0] as HTMLElement;
    expect(within(first).getByRole('article', { name: '森 はると 30 分前' })).toBeInTheDocument();
    const replies = first.querySelector(':scope > .g-comment-replies') as HTMLElement;
    expect(replies.tagName).toBe('UL');
    expect(within(replies).getByRole('article', { name: '佐藤 あおい 20 分前' })).toHaveTextContent('投稿者');
    // 返信の返信は、その項目の中
    expect(replies.querySelector('.g-comment-item > .g-comment-replies')).toHaveTextContent('なるほど。');
    // 渡していない操作は出さない
    expect(screen.queryByRole('button', { name: '返信' })).toBeNull();
    expect(screen.queryByRole('button', { name: /いいね/ })).toBeNull();
  });

  it('U-58 返信のボタンで欄を開き、欄へフォーカスを移す（開くのは 1 つだけ）', async () => {
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onReply={() => undefined} maxLength={200} />);
    const buttons = screen.getAllByRole('button', { name: '返信' });
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(buttons[0] as HTMLElement);
    const field = screen.getByRole('textbox', { name: '森 はるとさんへの返信' });
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute('maxLength', '200');
    expect(buttons[0]).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(buttons[0]?.getAttribute('aria-controls') ?? '')).toContainElement(field);
    await userEvent.click(buttons[1] as HTMLElement);
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: '佐藤 あおいさんへの返信' })).toHaveFocus();
  });

  it('U-58 返信を送ると、欄を閉じてボタンへフォーカスを戻し、送ったことを読み上げる', async () => {
    const onReply = vi.fn(() => Promise.resolve());
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onReply={onReply} />);
    const button = screen.getAllByRole('button', { name: '返信' })[0] as HTMLElement;
    await userEvent.click(button);
    await userEvent.type(screen.getByRole('textbox'), '  ありがとうございます。 ');
    await userEvent.click(screen.getByRole('button', { name: '返信する' }));
    expect(onReply).toHaveBeenCalledWith('c1', 'ありがとうございます。');
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelector('.g-comments > [role="status"]')).toHaveTextContent('返信を送信しました');
  });

  it('U-58 送れなかったら、書いた文を残して理由を出す', async () => {
    const onReply = vi.fn(() => Promise.resolve({ error: '返信は 1 分に 1 回までです。' }));
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onReply={onReply} />);
    await userEvent.click(screen.getAllByRole('button', { name: '返信' })[0] as HTMLElement);
    await userEvent.type(screen.getByRole('textbox'), '続けて送る');
    await userEvent.click(screen.getByRole('button', { name: '返信する' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('返信は 1 分に 1 回までです。');
    expect(screen.getByRole('textbox')).toHaveValue('続けて送る');
    expect(screen.getByRole('button', { name: '返信する' })).not.toHaveAttribute('aria-busy');
  });

  it('U-58 返信を送っている間は、ほかの「返信」とキャンセルを押せない（遅れて済んでも、別の欄を閉じず、失敗の理由を元の欄に出す）', async () => {
    let finish: (result: { error: string }) => void = () => undefined;
    const onReply = vi.fn(() => new Promise<{ error: string }>((resolvePromise) => (finish = resolvePromise)));
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onReply={onReply} />);
    const buttons = screen.getAllByRole('button', { name: '返信' });
    await userEvent.click(buttons[0] as HTMLElement);
    await userEvent.type(screen.getByRole('textbox'), 'あとで済む返信');
    await userEvent.click(screen.getByRole('button', { name: '返信する' }));
    expect(onReply).toHaveBeenCalledTimes(1);

    // 待っている間は、ほかのコメントの欄も開けず、いまの欄も閉じられない
    for (const button of buttons) expect(button).toHaveAttribute('aria-disabled', 'true');
    const cancel = screen.getByRole('button', { name: 'キャンセル' });
    expect(cancel).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(buttons[1] as HTMLElement);
    await userEvent.click(cancel);
    await userEvent.click(buttons[0] as HTMLElement);
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: '森 はるとさんへの返信' })).toHaveValue('あとで済む返信');

    // 失敗したら、理由は送った欄に出て、書いた文も残る。済んだら、また押せる
    finish({ error: '返信できませんでした。' });
    expect(await screen.findByRole('alert')).toHaveTextContent('返信できませんでした。');
    expect(screen.getByRole('textbox', { name: '森 はるとさんへの返信' })).toHaveValue('あとで済む返信');
    for (const button of buttons) expect(button).not.toHaveAttribute('aria-disabled');
    expect(cancel).not.toHaveAttribute('aria-disabled');
    await userEvent.click(buttons[1] as HTMLElement);
    expect(screen.getByRole('textbox', { name: '佐藤 あおいさんへの返信' })).toHaveFocus();
  });

  it('U-58 空のまま送らず、欄へフォーカスを戻す', async () => {
    const onReply = vi.fn();
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onReply={onReply} />);
    await userEvent.click(screen.getAllByRole('button', { name: '返信' })[0] as HTMLElement);
    await userEvent.type(screen.getByRole('textbox'), '   ');
    await userEvent.click(screen.getByRole('button', { name: '返信する' }));
    expect(onReply).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('U-58 キャンセルで欄を閉じ、ボタンへフォーカスを戻す', async () => {
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onReply={() => undefined} />);
    const button = screen.getAllByRole('button', { name: '返信' })[1] as HTMLElement;
    await userEvent.click(button);
    await userEvent.click(screen.getByRole('button', { name: 'キャンセル' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(button).toHaveFocus();
  });

  it('U-58 ⌘ / Ctrl + Enter で返信を送る', async () => {
    const onReply = vi.fn();
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onReply={onReply} />);
    await userEvent.click(screen.getAllByRole('button', { name: '返信' })[0] as HTMLElement);
    const field = screen.getByRole('textbox');
    await userEvent.type(field, '送る{Enter}まだ');
    expect(onReply).not.toHaveBeenCalled();
    // Enter だけは欄に任せる（改行）。⌘ / Ctrl + Enter は既定の動きを止めて送る
    // （止めないと、送った後にフォーカスの戻った「返信」のボタンを、同じ Enter の続きが押して、欄がまた開く）
    expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(field, { key: 'Enter', ctrlKey: true })).toBe(false);
    expect(onReply).toHaveBeenCalledWith('c1', '送る\nまだ');
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
  });

  it('U-58 返信のある項目は、名前を変えないボタンで畳める', async () => {
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} />);
    // 総数（replyCount）があれば、その数を書く
    const toggle = screen.getByRole('button', { name: '返信 3件' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')).toHaveClass('g-comment-replies');
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: '返信 3件' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('そうです。')).toBeNull();
    expect(toggle).not.toHaveAttribute('aria-controls');
    await userEvent.click(toggle);
    expect(screen.getByText('そうです。')).toBeInTheDocument();
  });

  it('U-58 畳んだコメントへ返信を送ると、返信を開き直す', async () => {
    function Thread(): ReactNode {
      const [comments, setComments] = useState(COMMENTS);
      return (
        <CommentThread
          label="コメント"
          comments={comments}
          onReply={(parentId, text) => setComments((current) => current.map((comment) => (comment.id === parentId ? { ...comment, replies: [...(comment.replies ?? []), { id: 'mine', author: AOI, date: new Date(), content: text }] } : comment)))}
        />
      );
    }
    renderInSite(<Thread />);
    await userEvent.click(screen.getByRole('button', { name: '返信 3件' }));
    expect(screen.queryByText('そうです。')).toBeNull();
    await userEvent.click(screen.getAllByRole('button', { name: '返信' })[0] as HTMLElement);
    await userEvent.type(screen.getByRole('textbox'), '見えるはず');
    await userEvent.click(screen.getByRole('button', { name: '返信する' }));
    expect(await screen.findByText('見えるはず')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '返信 3件' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('U-58 まだ読み込んでいない返信は、残りの数のボタンで読み込む', async () => {
    let done: () => void = () => undefined;
    const onLoadReplies = vi.fn(() => new Promise<void>((resolvePromise) => (done = resolvePromise)));
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onLoadReplies={onLoadReplies} />);
    // 3 件のうち 1 件が出ているので、残りは 2 件。総数の無い項目には出さない
    const more = screen.getByRole('button', { name: 'ほかの返信を表示（2件）' });
    expect(screen.getAllByRole('button', { name: /ほかの返信を表示/ })).toHaveLength(1);
    await userEvent.click(more);
    expect(onLoadReplies).toHaveBeenCalledWith('c1');
    expect(more).toHaveAttribute('aria-busy', 'true');
    done();
    await waitFor(() => expect(more).not.toHaveAttribute('aria-busy'));
  });

  it('U-58 残りの返信を読み込んでボタンが消えたら、フォーカスを足した最初の返信へ移す', async () => {
    const user = userEvent.setup();
    function Thread(): ReactNode {
      const [comments, setComments] = useState(COMMENTS);
      return (
        <CommentThread
          label="コメント"
          comments={comments}
          onLoadReplies={async () => {
            await Promise.resolve();
            const loaded: ThreadComment[] = [
              { id: 'c1-2', author: HARU, date: '2026-12-23T02:52:00Z', content: '読み込んだ返信 1' },
              { id: 'c1-3', author: AOI, date: '2026-12-23T02:54:00Z', content: '読み込んだ返信 2' },
            ];
            setComments((list) => list.map((comment) => (comment.id === 'c1' ? { ...comment, replies: [...(comment.replies ?? []), ...loaded] } : comment)));
          }}
        />
      );
    }
    renderInSite(<Thread />);
    await user.click(screen.getByRole('button', { name: 'ほかの返信を表示（2件）' }));
    const added = (await screen.findByText('読み込んだ返信 1')).closest('li');
    expect(screen.queryByRole('button', { name: /ほかの返信を表示/ })).toBeNull();
    // 押したボタンは消える。フォーカスを body に落とさず、読み込んだ最初の返信から続きを読める
    await waitFor(() => expect(added).toHaveFocus());
  });

  it('U-58 消されたコメントは文を差し替え、返信だけを残す', () => {
    renderInSite(<CommentThread label="コメント" comments={COMMENTS} onReply={() => undefined} onLikeChange={() => undefined} menuFor={() => [{ value: 'report', label: '報告する' }]} />);
    const deleted = (screen.getByRole('list', { name: 'コメント' }).children[1] as HTMLElement).querySelector(':scope > .g-comment') as HTMLElement;
    expect(deleted).toHaveTextContent('このコメントは削除されました');
    expect(deleted).not.toHaveTextContent('消した。');
    // 返信を畳むボタンだけが残る
    expect(texts(within(deleted).getAllByRole('button'))).toEqual(['返信 1件']);
    expect(screen.getByText('残します。')).toBeInTheDocument();
  });

  it('U-58 深さの上限を越えた返信は、字下げしない', () => {
    const { rerender } = renderInSite(<CommentThread label="コメント" comments={COMMENTS} />);
    expect(document.querySelectorAll('.g-comment-replies-flat')).toHaveLength(0);
    rerender(
      <Site>
        <CommentThread label="コメント" comments={COMMENTS} maxDepth={2} />
      </Site>,
    );
    // 2 段目までは字下げし、3 段目は同じ位置に並べる
    expect(texts(document.querySelectorAll('.g-comment-replies-flat'))).toEqual([expect.stringContaining('なるほど。')]);
    expect(stylesCss).toMatch(/:is\(\.g-comment-replies, \.g-comment-more\):not\(\.g-comment-replies-flat\)\s*\{[^}]*border-inline-start:\s*1px solid var\(--g-border\)/);
    expect(stylesCss).toMatch(/\.g-comments\s*\{\s*container-type:\s*inline-size/);
  });

  it('U-58 いいねとメニューは、コメントの id を付けて知らせる', async () => {
    const onLikeChange = vi.fn();
    const onMenuSelect = vi.fn();
    renderInSite(
      <CommentThread label="コメント" comments={COMMENTS} onLikeChange={onLikeChange} menuFor={(comment) => (comment.id === 'c1-1' ? [{ value: 'edit', label: '編集する' }] : [])} onMenuSelect={onMenuSelect} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'いいね 2' }));
    expect(onLikeChange).toHaveBeenLastCalledWith('c1', true);
    // メニューが空のコメントには、ボタンを出さない
    expect(screen.getAllByRole('button', { name: /その他の操作/ })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'その他の操作: 佐藤 あおい' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: '編集する' }));
    expect(onMenuSelect).toHaveBeenLastCalledWith('c1-1', 'edit');
  });
});

describe('フィード / P-57', () => {
  it('P-57 FeedPage は、題・投稿の欄・投稿の一覧を順に出す', () => {
    renderInSite(<FeedPage posts={POSTS} onPost={() => undefined} currentUser={AOI} maxLength={280} onLikeChange={() => undefined} />);
    expect(screen.getByRole('heading', { level: 1, name: 'ホーム' })).toBeInTheDocument();
    const field = screen.getByRole('textbox', { name: '投稿の内容' });
    expect(field).toHaveAttribute('maxLength', '280');
    expect(document.querySelector('.g-feed-composer-avatar')).toHaveAttribute('aria-hidden', 'true');
    const list = screen.getByRole('list', { name: '投稿' });
    expect(texts(within(list).getAllByRole('article').map((post) => post.querySelector('.g-post-name') as Element))).toEqual(['佐藤 あおい', '森 はると']);
    // 欄は、一覧より前
    expect(field.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // 日時と返信は、投稿のページへのリンク
    expect(within(list).getByRole('link', { name: '5 分前' })).toHaveAttribute('href', '/p/p1');
    expect(within(list).getByRole('link', { name: '返信 3' })).toHaveAttribute('href', '/p/p1');
    expect(within(list).getByRole('button', { name: 'いいね 12' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('P-57 投稿すると、欄を空にして、投稿したことを知らせる', async () => {
    const onPost = vi.fn(() => Promise.resolve());
    renderInSite(<FeedPage posts={POSTS} onPost={onPost} />);
    const field = screen.getByRole('textbox', { name: '投稿の内容' });
    await userEvent.type(field, ' 今日の発見。 ');
    await userEvent.click(screen.getByRole('button', { name: '投稿する' }));
    expect(onPost).toHaveBeenCalledWith('今日の発見。');
    await waitFor(() => expect(field).toHaveValue(''));
    expect(document.querySelector('.g-banner[role="status"]')).toHaveTextContent('投稿しました');
  });

  it('P-57 投稿に失敗したら、書いた文を残して理由を出す', async () => {
    renderInSite(<FeedPage posts={POSTS} onPost={() => Promise.reject(new Error('offline'))} />);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const field = screen.getByRole('textbox', { name: '投稿の内容' });
    await userEvent.type(field, '送れない投稿');
    await userEvent.click(screen.getByRole('button', { name: '投稿する' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(field).toHaveValue('送れない投稿');
    expect(document.querySelector('.g-banner')).toBeNull();
    error.mockRestore();
  });

  it('P-57 空のまま投稿せず、欄へフォーカスを戻す', async () => {
    const onPost = vi.fn();
    renderInSite(<FeedPage posts={POSTS} onPost={onPost} />);
    await userEvent.click(screen.getByRole('button', { name: '投稿する' }));
    expect(onPost).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: '投稿の内容' })).toHaveFocus();
  });

  it('P-57 新しい投稿は差し込まず、数のボタンで知らせる', async () => {
    const onShowNew = vi.fn();
    const { rerender } = renderInSite(<FeedPage posts={POSTS} newCount={3} onShowNew={onShowNew} />);
    await userEvent.click(screen.getByRole('button', { name: '新しい投稿を表示（3件）' }));
    expect(onShowNew).toHaveBeenCalledTimes(1);
    rerender(
      <Site>
        <FeedPage posts={POSTS} newCount={0} onShowNew={onShowNew} />
      </Site>,
    );
    expect(screen.queryByRole('button', { name: /新しい投稿/ })).toBeNull();
  });

  it('P-57 続きは「さらに読み込む」のボタンで読み込み、済むまで処理中にする', async () => {
    let done: () => void = () => undefined;
    const onLoadMore = vi.fn(() => new Promise<void>((resolvePromise) => (done = resolvePromise)));
    const { rerender } = renderInSite(<FeedPage posts={POSTS} hasMore onLoadMore={onLoadMore} />);
    const more = screen.getByRole('button', { name: 'さらに読み込む' });
    await userEvent.click(more);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    expect(more).toHaveAttribute('aria-busy', 'true');
    done();
    await waitFor(() => expect(more).not.toHaveAttribute('aria-busy'));
    rerender(
      <Site>
        <FeedPage posts={POSTS} hasMore={false} onLoadMore={onLoadMore} />
      </Site>,
    );
    expect(screen.queryByRole('button', { name: 'さらに読み込む' })).toBeNull();
  });

  it('P-57 「新しい投稿を表示」を押してボタンが消えたら、フォーカスを投稿の一覧へ移す', async () => {
    const user = userEvent.setup();
    function Feed(): ReactNode {
      const [posts, setPosts] = useState(POSTS);
      const [fresh, setFresh] = useState(1);
      return (
        <FeedPage
          posts={posts}
          newCount={fresh}
          onShowNew={() => {
            setPosts((list) => [{ id: 'new', author: HARU, date: '2026-12-23T02:59:00Z', content: '差し込んだ投稿', href: '/p/new' }, ...list]);
            setFresh(0);
          }}
        />
      );
    }
    renderInSite(<Feed />);
    await user.click(screen.getByRole('button', { name: '新しい投稿を表示（1件）' }));
    expect(screen.queryByRole('button', { name: /新しい投稿/ })).toBeNull();
    // 差し込んだ投稿は一覧の頭にあるので、一覧そのものへ移す（次の Tab で、新しい投稿から読める）
    const list = screen.getByRole('list', { name: '投稿' });
    expect(within(list).getAllByRole('listitem')[0]).toHaveTextContent('差し込んだ投稿');
    expect(list).toHaveFocus();
  });

  it('P-57 最後の「さらに読み込む」を押してボタンが消えたら、フォーカスを足した最初の投稿へ移す（続きが残っている間は、ボタンに残す）', async () => {
    const user = userEvent.setup();
    const older = (id: string): CommunityPost => ({ id, author: HARU, date: '2026-12-20T03:00:00Z', content: `前の投稿 ${id}`, href: `/p/${id}` });
    function Feed(): ReactNode {
      const [posts, setPosts] = useState(POSTS);
      return (
        <FeedPage
          posts={posts}
          hasMore={posts.length < 6}
          onLoadMore={async () => {
            await Promise.resolve();
            setPosts((list) => [...list, older(`o${String(list.length)}`), older(`o${String(list.length + 1)}`)]);
          }}
        />
      );
    }
    renderInSite(<Feed />);
    const more = screen.getByRole('button', { name: 'さらに読み込む' });
    await user.click(more);
    await screen.findByText('前の投稿 o2');
    // 続きが残っていれば、ボタンは同じ所にある。フォーカスを動かさない
    expect(more).toHaveFocus();
    await user.click(more);
    const added = (await screen.findByText('前の投稿 o4')).closest('li');
    expect(screen.queryByRole('button', { name: 'さらに読み込む' })).toBeNull();
    await waitFor(() => expect(added).toHaveFocus());
  });

  it('P-57 投稿が無ければ空の状態を、読み込みの間は形だけを出す', () => {
    const { rerender } = renderInSite(<FeedPage posts={[]} loading />);
    const loading = document.querySelector('.g-feed-loading') as HTMLElement;
    expect(loading).toHaveAttribute('aria-busy', 'true');
    expect(within(loading).getByRole('status')).toHaveTextContent('投稿を読み込んでいます');
    expect(screen.queryByRole('list', { name: '投稿' })).toBeNull();
    rerender(
      <Site>
        <FeedPage posts={[]} />
      </Site>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'まだ投稿がありません' })).toBeInTheDocument();
    expect(document.querySelector('.g-feed-loading')).toBeNull();
  });

  it('P-57 表示の切り替えはタブで、選ぶと値を知らせる', async () => {
    const onViewChange = vi.fn();
    renderInSite(
      <FeedPage
        posts={POSTS}
        views={[
          { value: 'for-you', label: 'おすすめ' },
          { value: 'following', label: 'フォロー中' },
        ]}
        view="for-you"
        onViewChange={onViewChange}
      />,
    );
    const tabs = within(screen.getByRole('tablist', { name: '表示する投稿' })).getAllByRole('tab');
    expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    await userEvent.click(screen.getByRole('tab', { name: 'フォロー中' }));
    expect(onViewChange).toHaveBeenLastCalledWith('following');
  });

  it('P-57 投稿の操作は、投稿の id を付けて知らせる', async () => {
    const onLikeChange = vi.fn();
    const onBookmarkChange = vi.fn();
    const onMenuSelect = vi.fn();
    renderInSite(<FeedPage posts={POSTS} onLikeChange={onLikeChange} onBookmarkChange={onBookmarkChange} menuFor={(post) => (post.id === 'p2' ? [{ value: 'mute', label: 'ミュートする' }] : [])} onMenuSelect={onMenuSelect} />);
    const second = screen.getByRole('article', { name: '森 はると 昨日' });
    await userEvent.click(within(second).getByRole('button', { name: 'いいね' }));
    expect(onLikeChange).toHaveBeenLastCalledWith('p2', true);
    await userEvent.click(within(second).getByRole('button', { name: 'ブックマーク' }));
    expect(onBookmarkChange).toHaveBeenLastCalledWith('p2', true);
    expect(screen.getAllByRole('button', { name: /その他の操作/ })).toHaveLength(1);
    await userEvent.click(within(second).getByRole('button', { name: 'その他の操作: 森 はると' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'ミュートする' }));
    expect(onMenuSelect).toHaveBeenLastCalledWith('p2', 'mute');
  });
});

describe('投稿の詳細 / P-58', () => {
  it('P-58 PostDetailPage は、戻るリンク・投稿・コメントの見出しと数・スレッドを出す', () => {
    renderInSite(<PostDetailPage backHref="/feed" post={POSTS[0] as CommunityPost} comments={COMMENTS} commentCount={5} onLikeChange={() => undefined} />);
    expect(screen.getByRole('link', { name: 'フィードへ戻る' })).toHaveAttribute('href', '/feed');
    expect(screen.getByRole('heading', { level: 1, name: '投稿' })).toBeInTheDocument();
    const comments = screen.getByRole('region', { name: 'コメント5件' });
    expect(within(comments).getByRole('heading', { level: 2 })).toHaveTextContent('コメント5件');
    expect(within(comments).getByRole('list', { name: 'コメント' }).children).toHaveLength(2);
    // 投稿は、コメントの節より前
    const post = document.querySelector('.g-post-detail > .g-post') as HTMLElement;
    expect(post.compareDocumentPosition(comments) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(post).getByRole('button', { name: 'いいね 12' })).toBeInTheDocument();
  });

  it('P-58 投稿の日時はリンクにせず、返信のリンクも出さない', () => {
    renderInSite(<PostDetailPage post={POSTS[0] as CommunityPost} comments={[]} />);
    const post = document.querySelector('.g-post-detail > .g-post') as HTMLElement;
    // リンクは、書いた人のプロフィールだけ
    expect(texts(within(post).getAllByRole('link'))).toEqual(['佐藤 あおい']);
    expect(post.querySelector('.g-post-time time')).toHaveTextContent('5 分前');
  });

  it('P-58 コメントを送ると、欄を空にして知らせる', async () => {
    const onComment = vi.fn(() => Promise.resolve());
    renderInSite(<PostDetailPage post={POSTS[0] as CommunityPost} comments={COMMENTS} onComment={onComment} currentUser={HARU} />);
    const field = screen.getByRole('textbox', { name: 'コメントを書く' });
    await userEvent.type(field, '参考になりました。');
    await userEvent.click(screen.getByRole('button', { name: 'コメントする' }));
    expect(onComment).toHaveBeenCalledWith('参考になりました。');
    await waitFor(() => expect(field).toHaveValue(''));
    expect(document.querySelector('.g-banner[role="status"]')).toHaveTextContent('コメントを送信しました');
  });

  it('P-58 コメントが無ければ、空の状態を出す', () => {
    const { rerender } = renderInSite(<PostDetailPage post={POSTS[0] as CommunityPost} comments={[]} onComment={() => undefined} />);
    expect(screen.getByRole('heading', { level: 3, name: 'まだコメントがありません' })).toBeInTheDocument();
    expect(screen.getByText('最初のコメントを書いてみましょう。')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'コメント' })).toBeNull();
    // 書けないときは、誘いの文を出さない
    rerender(
      <Site>
        <PostDetailPage post={POSTS[0] as CommunityPost} comments={[]} />
      </Site>,
    );
    expect(screen.queryByText('最初のコメントを書いてみましょう。')).toBeNull();
  });

  it('P-58 返信・いいね・続きの読み込みを、スレッドとボタンへ渡す', async () => {
    const onReply = vi.fn();
    const onCommentLikeChange = vi.fn();
    const onLoadMoreComments = vi.fn();
    renderInSite(<PostDetailPage post={POSTS[0] as CommunityPost} comments={COMMENTS} onReply={onReply} onCommentLikeChange={onCommentLikeChange} hasMoreComments onLoadMoreComments={onLoadMoreComments} maxLength={120} />);
    await userEvent.click(screen.getByRole('button', { name: 'いいね 2' }));
    expect(onCommentLikeChange).toHaveBeenLastCalledWith('c1', true);
    await userEvent.click(screen.getAllByRole('button', { name: '返信' })[0] as HTMLElement);
    expect(screen.getByRole('textbox', { name: '森 はるとさんへの返信' })).toHaveAttribute('maxLength', '120');
    await userEvent.click(screen.getByRole('button', { name: 'コメントをさらに読み込む' }));
    expect(onLoadMoreComments).toHaveBeenCalledTimes(1);
  });

  it('P-58 最後の「コメントをさらに読み込む」を押してボタンが消えたら、フォーカスを足した最初のコメントへ移す', async () => {
    const user = userEvent.setup();
    function Detail(): ReactNode {
      const [comments, setComments] = useState(COMMENTS);
      return (
        <PostDetailPage
          post={POSTS[0] as CommunityPost}
          comments={comments}
          hasMoreComments={comments.length === COMMENTS.length}
          onLoadMoreComments={async () => {
            await Promise.resolve();
            setComments((list) => [...list, { id: 'c9', author: AOI, date: '2026-12-22T03:00:00Z', content: '読み込んだコメント' }]);
          }}
        />
      );
    }
    renderInSite(<Detail />);
    await user.click(screen.getByRole('button', { name: 'コメントをさらに読み込む' }));
    const added = (await screen.findByText('読み込んだコメント')).closest('li');
    expect(screen.queryByRole('button', { name: 'コメントをさらに読み込む' })).toBeNull();
    await waitFor(() => expect(added).toHaveFocus());
  });
});

describe('プロフィール / P-59', () => {
  const USER = { ...AOI, cover: '/cover.png', bio: 'デザインエンジニア。\nフォームと予約まわりの設計を担当している。' };

  it('P-59 ProfilePage は、名前がページの見出しで、上の帯の絵とアバターは飾り', () => {
    renderInSite(<ProfilePage user={USER} posts={POSTS} />);
    expect(screen.getByRole('heading', { level: 1, name: '佐藤 あおい' })).toBeInTheDocument();
    expect(document.querySelector('.g-profile-handle')).toHaveTextContent('@aoi');
    expect(document.querySelector('.g-profile-cover > img')).toHaveAttribute('alt', '');
    expect(document.querySelector('.g-profile-avatar')).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('.g-profile-bio')).toHaveTextContent('デザインエンジニア。');
    expect(screen.getByRole('list', { name: '投稿' }).children).toHaveLength(2);
    // 渡していない操作は出さない
    expect(document.querySelector('.g-profile-actions')).toBeNull();
  });

  it('P-59 フォローのボタンは、押すと起きることを言葉で伝え、結果を知らせる', async () => {
    function Page(): ReactNode {
      const [following, setFollowing] = useState(false);
      return <ProfilePage user={USER} following={following} onFollowChange={(next) => setFollowing(next)} />;
    }
    renderInSite(<Page />);
    const follow = screen.getByRole('button', { name: 'フォローする' });
    expect(follow).not.toHaveAttribute('aria-pressed');
    expect(follow).not.toHaveAccessibleDescription();
    await userEvent.click(follow);
    // フォローした後は、名前が「フォロー中」で、押すと起きることを説明に持つ（見える文には足さない）
    const following = await screen.findByRole('button', { name: 'フォロー中' });
    expect(following).toHaveAttribute('data-variant', 'secondary');
    await waitFor(() => expect(following).toHaveAccessibleDescription('押すと、フォローをやめます'));
    expect(following).toHaveTextContent(/^フォロー中$/);
    expect(screen.queryByText('押すと、フォローをやめます')).not.toBeVisible();
    await waitFor(() => expect(document.querySelector('.g-banner[role="status"]')).toHaveTextContent('佐藤 あおいさんをフォローしました'));
    await userEvent.click(following);
    await waitFor(() => expect(document.querySelector('.g-banner[role="status"]')).toHaveTextContent('佐藤 あおいさんのフォローをやめました'));
    expect(screen.getByRole('button', { name: 'フォローする' })).toHaveAttribute('data-variant', 'primary');
  });

  it('P-59 フォローに失敗したら、理由を知らせる', async () => {
    renderInSite(<ProfilePage user={USER} onFollowChange={() => ({ error: 'いまはフォローできません。' })} />);
    await userEvent.click(screen.getByRole('button', { name: 'フォローする' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('いまはフォローできません。');
    expect(screen.getByRole('button', { name: 'フォローする' })).toBeInTheDocument();
  });

  it('P-59 情報と数は名前のある一覧で、数は短く書き、href があればリンクにする', () => {
    renderInSite(
      <ProfilePage
        user={USER}
        editHref="/settings/profile"
        details={[
          { label: '場所', value: '東京' },
          { label: 'Web', value: 'example.com', href: 'https://example.com' },
        ]}
        stats={[
          { label: '投稿', value: 128 },
          { label: 'フォロワー', value: 12_300, href: '/u/aoi/followers' },
        ]}
      />,
    );
    expect(texts(within(screen.getByRole('list', { name: 'プロフィールの情報' })).getAllByRole('listitem'))).toEqual(['場所 東京', 'Web example.com']);
    expect(screen.getByRole('link', { name: 'example.com' })).toHaveAttribute('href', 'https://example.com');
    expect(texts(within(screen.getByRole('list', { name: '投稿とフォローの数' })).getAllByRole('listitem'))).toEqual(['128 投稿', '1.2万 フォロワー']);
    expect(screen.getByRole('link', { name: '1.2万 フォロワー' })).toHaveAttribute('href', '/u/aoi/followers');
    // 自分のプロフィールでは、編集へのリンク（ボタンの見た目）
    expect(screen.getByRole('link', { name: 'プロフィールを編集' })).toHaveClass('g-btn');
  });

  it('P-59 children を渡した表示では、投稿の一覧の代わりに出す', async () => {
    const onViewChange = vi.fn();
    renderInSite(
      <ProfilePage
        user={USER}
        posts={POSTS}
        views={[
          { value: 'posts', label: '投稿' },
          { value: 'media', label: 'メディア' },
        ]}
        view="media"
        onViewChange={onViewChange}
      >
        <p>メディアの一覧</p>
      </ProfilePage>,
    );
    expect(screen.getByText('メディアの一覧')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: '投稿' })).toBeNull();
    expect(screen.getByRole('tab', { name: 'メディア' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(within(screen.getByRole('tablist', { name: '表示する内容' })).getByRole('tab', { name: '投稿' }));
    expect(onViewChange).toHaveBeenLastCalledWith('posts');
  });
});

describe('コミュニティのページの形と言語 / P-57〜P-59', () => {
  it('P-57〜P-59 コミュニティのページの形（読む幅・区切りの線・重ねたアバター）を CSS が持つ', () => {
    expect(templatesCss).toMatch(/:is\(\.g-feed, \.g-post-detail, \.g-profile\)\s*\{\s*container-type:\s*inline-size;[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);[^}]*max-inline-size:\s*42rem/);
    // 投稿は面に載せず、線で区切る
    expect(templatesCss).toMatch(/\.g-feed-list > li\s*\{[^}]*border-block-start:\s*1px solid var\(--g-border\)/);
    // 書く欄だけを面に載せる。アバターが無ければ 1 列
    expect(templatesCss).toMatch(/\.g-feed-composer\s*\{[^}]*border:\s*1px solid var\(--g-border\);[^}]*background:\s*var\(--g-surface\)/);
    expect(templatesCss).toMatch(/\.g-feed-composer:not\(:has\(> \.g-feed-composer-avatar\)\)\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    // プロフィール: 上の帯の絵に、アバターを重ねる。自己紹介は改行を残す
    expect(templatesCss).toMatch(/\.g-profile-top\s*\{[^}]*margin-block-start:\s*-60px/);
    expect(templatesCss).toMatch(/\.g-profile-avatar > \.g-avatar\s*\{\s*--g-avatar:\s*88px/);
    expect(templatesCss).toMatch(/\.g-profile-bio\s*\{[^}]*white-space:\s*pre-line/);
  });

  it('U-56〜U-58・P-57〜P-59 英語では、コミュニティの文言と時刻を英語で出す', async () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Site>
          <FeedPage posts={POSTS} onPost={() => undefined} newCount={1} onShowNew={() => undefined} hasMore onLoadMore={() => undefined} onLikeChange={() => undefined} onRepostChange={() => undefined} onBookmarkChange={() => undefined} />
          <PostDetailPage backHref="/feed" post={POSTS[1] as CommunityPost} comments={COMMENTS} commentCount={5} onComment={() => undefined} onReply={() => undefined} onLoadReplies={() => undefined} />
          <ProfilePage user={{ name: 'Aoi Sato', handle: 'aoi' }} following onFollowChange={() => undefined} editHref="/edit" stats={[{ label: 'Followers', value: 12_300 }]} />
        </Site>
      </GassanProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Post text' })).toHaveAttribute('placeholder', 'Share what you noticed');
    expect(screen.getByRole('button', { name: 'Post' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show 1 new post' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load more' })).toBeInTheDocument();
    const feed = screen.getByRole('list', { name: 'Posts' });
    expect(within(feed).getByRole('article', { name: '佐藤 あおい 5 minutes ago' })).toBeInTheDocument();
    expect(within(feed).getByRole('link', { name: 'Reply 3' })).toBeInTheDocument();
    expect(texts(within(within(feed).getByRole('article', { name: '佐藤 あおい 5 minutes ago' })).getAllByRole('button'))).toEqual(['Repost 2', 'Like 12', 'Bookmark']);
    expect(screen.getByRole('link', { name: 'Back to feed' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Comments5' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Write a comment' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Comment' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '3 replies' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: '1 reply' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Show 2 more replies' })).toBeInTheDocument();
    expect(screen.getByText('This comment was deleted')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Reply' })[0] as HTMLElement);
    expect(screen.getByRole('textbox', { name: 'Reply to 森 はると' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Following' })).toHaveAccessibleDescription('Press to unfollow');
    expect(screen.getByRole('link', { name: 'Edit profile' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Post and follow counts' })).toHaveTextContent('12.3K Followers');
  });

  it('コミュニティの部品とページは data-* を外側の要素へ渡す', () => {
    renderInSite(
      <>
        <ReactionButton label="いいね" pressed={false} onPressedChange={() => undefined} data-probe="reaction" />
        <Post author={AOI} date="2026-12-23T02:00:00Z" data-probe="post">
          本文
        </Post>
        <CommentThread label="コメント" comments={COMMENTS} data-probe="thread" />
        <FeedPage posts={POSTS} data-probe="feed" />
        <PostDetailPage post={POSTS[0] as CommunityPost} comments={[]} data-probe="detail" />
        <ProfilePage user={AOI} data-probe="profile" />
      </>,
    );
    const probe = (name: string): Element | null => document.querySelector(`[data-probe="${name}"]`);
    expect(probe('reaction')).toHaveClass('g-reaction');
    expect(probe('post')).toHaveClass('g-post');
    expect(probe('thread')).toHaveClass('g-comments');
    expect(probe('feed')).toHaveClass('g-feed');
    expect(probe('detail')).toHaveClass('g-post-detail');
    expect(probe('profile')).toHaveClass('g-profile');
  });
});
