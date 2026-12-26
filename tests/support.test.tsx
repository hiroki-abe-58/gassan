/**
 * 「役に立ちましたか」（U-59）・勧める可能性のアンケート（I-46）と、
 * ヘルプセンター（P-65）・問い合わせの一覧（P-66）・問い合わせの詳細（P-67）。
 *
 * 部品は、答える → お礼に替わる → フォーカスを受け取る、の流れと、送れなかったときに入力を残すことを見る。
 * ページは、見出しの段・名前・並びの順・状態の言葉と、呼ばれた値を見る。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  ArticleFeedback,
  GassanProvider,
  HelpCenterPage,
  NpsSurvey,
  SiteProvider,
  TicketDetailPage,
  TicketListPage,
  englishLabels,
  englishTemplateLabels,
  type TicketMessage,
  type TicketSummary,
} from '../src';

const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
const templatesCss = strip(readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8'));
const stylesCss = strip(readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8'));

function Site({ children, english = false, contact = true }: { children: ReactNode; english?: boolean; contact?: boolean }): ReactNode {
  return (
    <SiteProvider name="Atlas" links={{ home: '/', contact: contact ? '/contact' : undefined }} labels={english ? englishTemplateLabels : undefined}>
      {children}
    </SiteProvider>
  );
}
const renderInSite = (node: ReactNode) => render(<Site>{node}</Site>);

const minutesAgo = (minutes: number): Date => new Date(Date.now() - minutes * 60_000);

const CATEGORIES = [
  { title: 'はじめに', description: 'アカウントの作成と、最初の設定。', href: '/help/start', count: 12, icon: <svg data-testid="icon" /> },
  { title: '請求と支払い', description: '請求書・支払いの方法・プランの変更。', href: '/help/billing', count: 1 },
  { title: 'チームの管理', href: '/help/team' },
];
const POPULAR = [
  { title: 'パスワードを忘れたとき', href: '/help/articles/password' },
  { title: '請求書を受け取る', href: '/help/articles/invoice' },
];

const TICKETS: TicketSummary[] = [
  { id: 't1', subject: '請求書の宛名を変えたい', href: '/tickets/t1', status: 'pending', updatedAt: minutesAgo(5), number: '#1042', excerpt: '宛名の変更は、設定の「請求」から行えます。', unread: true },
  { id: 't2', subject: 'CSV の取り込みで文字が化ける', href: '/tickets/t2', status: 'open', updatedAt: minutesAgo(180) },
  { id: 't3', subject: 'メンバーを招待できない', href: '/tickets/t3', status: 'solved', updatedAt: minutesAgo(60 * 24 * 3) },
];

const MESSAGES: TicketMessage[] = [
  { id: 'm1', author: { name: '佐藤 あおい' }, at: minutesAgo(180), body: '請求書の宛名を、会社名に変えたいです。\nどこから変えられますか？', attachments: [{ name: 'invoice.pdf', href: '/files/invoice.pdf', size: '120 KB' }] },
  { id: 'm2', author: { name: '森 はると', staff: true }, at: minutesAgo(5), body: '設定の「請求」から変えられます。' },
];

describe('「役に立ちましたか」 / U-59', () => {
  it('U-59 ArticleFeedback は、問いを名前にした束に「はい」「いいえ」のボタンを出す', () => {
    render(<ArticleFeedback onVote={() => undefined} />);
    const group = screen.getByRole('group', { name: 'このページは役に立ちましたか？' });
    expect(within(group).getAllByRole('button').map((node) => node.textContent)).toEqual(['はい', 'いいえ']);
    expect(within(group).queryByRole('textbox')).toBeNull();
  });

  it('U-59 答えると、束がお礼に替わってフォーカスを受け取り、答えを知らせる', async () => {
    const user = userEvent.setup();
    const onVote = vi.fn();
    const { container } = render(<ArticleFeedback onVote={onVote} />);
    await user.click(screen.getByRole('button', { name: 'はい' }));
    expect(onVote).toHaveBeenCalledWith(true);
    const done = await waitFor(() => {
      const node = container.querySelector('.g-helpful[data-state="done"]');
      expect(node).not.toBeNull();
      return node as HTMLElement;
    });
    expect(done).toHaveTextContent('ご回答ありがとうございます');
    expect(done).toHaveFocus();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('U-59 答えを送れなかったら、理由を出して、ボタンを残す', async () => {
    const user = userEvent.setup();
    render(<ArticleFeedback onVote={() => ({ error: '通信に失敗しました。' })} />);
    await user.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('通信に失敗しました。');
    expect(screen.getByRole('button', { name: 'いいえ' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'はい' })).toBeEnabled();
  });

  it('U-59 onComment を渡すと、答えた後にひとことの欄を出し、答えに合わせて名前を変える', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ArticleFeedback onVote={() => undefined} onComment={() => undefined} />);
    await user.click(screen.getByRole('button', { name: 'はい' }));
    expect(await screen.findByRole('textbox', { name: /よかった点があれば、教えてください/ })).toHaveAttribute('maxlength', '500');
    unmount();
    render(<ArticleFeedback onVote={() => undefined} onComment={() => undefined} maxLength={200} />);
    await user.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(await screen.findByRole('textbox', { name: /足りなかった点や、分かりにくかった点を教えてください/ })).toHaveAttribute('maxlength', '200');
  });

  it('U-59 ひとことを送ると、欄が送ったことの文に替わる。空のままなら、欄へフォーカスを戻す', async () => {
    const user = userEvent.setup();
    const onComment = vi.fn();
    const { container } = render(<ArticleFeedback onVote={() => undefined} onComment={onComment} />);
    await user.click(screen.getByRole('button', { name: 'いいえ' }));
    const field = await screen.findByRole('textbox');
    await user.click(screen.getByRole('button', { name: '送信' }));
    expect(onComment).not.toHaveBeenCalled();
    expect(field).toHaveFocus();
    await user.type(field, '  手順の 3 が分かりにくい ');
    await user.click(screen.getByRole('button', { name: '送信' }));
    expect(onComment).toHaveBeenCalledWith({ helpful: false, comment: '手順の 3 が分かりにくい' });
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    const done = container.querySelector('.g-helpful') as HTMLElement;
    expect(done).toHaveTextContent('ご意見を送信しました。ありがとうございます');
    expect(done).toHaveFocus();
  });

  it('U-59 「いいえ」の後にだけ、children を出す', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <ArticleFeedback onVote={() => undefined}>
        <a href="/contact">問い合わせる</a>
      </ArticleFeedback>,
    );
    expect(screen.queryByRole('link')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'はい' }));
    await screen.findByText('ご回答ありがとうございます');
    expect(screen.queryByRole('link')).toBeNull();
    unmount();
    render(
      <ArticleFeedback onVote={() => undefined}>
        <a href="/contact">問い合わせる</a>
      </ArticleFeedback>,
    );
    await user.click(screen.getByRole('button', { name: 'いいえ' }));
    expect(await screen.findByRole('link', { name: '問い合わせる' })).toBeInTheDocument();
  });
});

describe('勧める可能性のアンケート / I-46', () => {
  const QUESTION = 'この製品を、友人や同僚に勧める可能性はどのくらいありますか？';

  it('I-46 NpsSurvey は、問いを名前にした束に 0〜10 のラジオを出し、初めはどれも選ばない', () => {
    render(<NpsSurvey onSubmit={() => undefined} />);
    const group = screen.getByRole('group', { name: QUESTION });
    const radios = within(group).getAllByRole('radio');
    expect(radios.map((node) => (node as HTMLInputElement).value)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    expect(radios.some((node) => (node as HTMLInputElement).checked)).toBe(false);
    expect(within(group).getByRole('radio', { name: '7' })).toBeRequired();
  });

  it('I-46 両端の言葉は、束の説明として結ぶ', () => {
    render(<NpsSurvey onSubmit={() => undefined} />);
    expect(screen.getByRole('group', { name: QUESTION })).toHaveAccessibleDescription('0 まったく勧めない 10 強く勧める');
  });

  it('I-46 点数を選ばずに送ると、理由を出して、最初の点数へフォーカスを移す', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<NpsSurvey onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: '送信' }));
    expect(onSubmit).not.toHaveBeenCalled();
    const group = screen.getByRole('group', { name: QUESTION });
    expect(group).toHaveAttribute('data-invalid');
    expect(group).toHaveAccessibleDescription(expect.stringContaining('0 から 10 のどれかを選んでください'));
    expect(screen.getByRole('radio', { name: '0' })).toHaveFocus();
    // 選ぶと、理由は消える
    await user.click(screen.getByRole('radio', { name: '9' }));
    expect(group).not.toHaveAttribute('data-invalid');
  });

  it('I-46 点数と理由を送ると、数と、前後の空白を落とした文を知らせ、お礼に替わってフォーカスを受け取る', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { container } = render(<NpsSurvey onSubmit={onSubmit} done={<a href="/">ホームへ戻る</a>} />);
    await user.click(screen.getByRole('radio', { name: '9' }));
    await user.type(screen.getByRole('textbox', { name: /その点数にした理由を教えてください/ }), ' 入力が少ないから  ');
    await user.click(screen.getByRole('button', { name: '送信' }));
    expect(onSubmit).toHaveBeenCalledWith({ score: 9, comment: '入力が少ないから' });
    const done = await waitFor(() => {
      const node = container.querySelector('.g-nps[data-state="done"]');
      expect(node).not.toBeNull();
      return node as HTMLElement;
    });
    expect(done).toHaveTextContent('ご回答ありがとうございました');
    expect(done).toHaveFocus();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.getByRole('link', { name: 'ホームへ戻る' })).toBeInTheDocument();
  });

  it('I-46 送れなかったら、理由を出して、選んだ点数と書いた文を残す', async () => {
    const user = userEvent.setup();
    render(<NpsSurvey onSubmit={() => ({ error: '送信できませんでした。' })} />);
    await user.click(screen.getByRole('radio', { name: '3' }));
    await user.type(screen.getByRole('textbox'), '遅い');
    await user.click(screen.getByRole('button', { name: '送信' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('送信できませんでした。');
    expect(screen.getByRole('radio', { name: '3' })).toBeChecked();
    expect(screen.getByRole('textbox')).toHaveValue('遅い');
  });

  it('I-46 comment={false} で理由の欄を出さず、問いと両端の言葉を差し替えられる', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<NpsSurvey onSubmit={onSubmit} comment={false} question="この機能を、同僚に勧めますか？" lowLabel="勧めない" highLabel="勧める" />);
    const group = screen.getByRole('group', { name: 'この機能を、同僚に勧めますか？' });
    expect(group).toHaveAccessibleDescription('0 勧めない 10 勧める');
    expect(screen.queryByRole('textbox')).toBeNull();
    await user.click(screen.getByRole('radio', { name: '0' }));
    await user.click(screen.getByRole('button', { name: '送信' }));
    expect(onSubmit).toHaveBeenCalledWith({ score: 0, comment: '' });
  });

  it('U-59・I-46 形（点数の並び・両端の言葉）を CSS が持つ', () => {
    expect(stylesCss).toMatch(/\.g-tiles\.g-nps-scale \{[^}]*grid-template-columns: repeat\(auto-fill, minmax\(var\(--g-tap\), 1fr\)\)/);
    expect(stylesCss).toMatch(/@container \(min-width: 34rem\) \{\s*\.g-tiles\.g-nps-scale \{[^}]*repeat\(11, minmax\(0, 1fr\)\)/);
    expect(stylesCss).toMatch(/\.g-nps-ends \{[^}]*justify-content: space-between/);
    expect(stylesCss).toMatch(/\.g-nps \{[^}]*container-type: inline-size/);
    expect(stylesCss).toMatch(/\.g-helpful \{[^}]*justify-items: start/);
  });

  it('U-59・I-46 英語では、文言を英語で出す', async () => {
    const user = userEvent.setup();
    render(
      <GassanProvider labels={englishLabels}>
        <ArticleFeedback onVote={() => undefined} onComment={() => undefined} />
        <NpsSurvey onSubmit={() => undefined} />
      </GassanProvider>,
    );
    const scale = screen.getByRole('group', { name: 'How likely are you to recommend this product to a friend or colleague?' });
    expect(scale).toHaveAccessibleDescription('0 Not at all likely 10 Extremely likely');
    expect(screen.getByRole('textbox', { name: /Tell us why you chose that score/ })).toBeInTheDocument();
    await user.click(within(screen.getByRole('group', { name: 'Was this page helpful?' })).getByRole('button', { name: 'No' }));
    expect(await screen.findByText('Thanks for your answer')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Tell us what was missing or unclear/ })).toBeInTheDocument();
  });
});

describe('ヘルプセンター / P-65', () => {
  it('P-65 HelpCenterPage は、見出し・検索・カテゴリー・よく読まれている記事・問い合わせを順に出す', () => {
    const { container } = renderInSite(<HelpCenterPage layout={false} onSearch={() => undefined} categories={CATEGORIES} popular={POPULAR} />);
    expect(screen.getByRole('heading', { level: 1, name: 'ヘルプセンター' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent)).toEqual(['カテゴリー', 'よく読まれている記事', '解決しませんでしたか？']);
    const order = [...container.querySelectorAll('.g-public-header, .g-search-form, .g-helpcenter-categories, .g-helpcenter-links, .g-cta')].map((node) => node.className);
    expect(order).toEqual(['g-public-header', 'g-search-form', 'g-helpcenter-categories', 'g-helpcenter-links', 'g-cta']);
    const popular = screen.getByRole('region', { name: 'よく読まれている記事' });
    expect(within(popular).getAllByRole('link').map((node) => node.getAttribute('href'))).toEqual(['/help/articles/password', '/help/articles/invoice']);
  });

  it('P-65 検索は目印（search）で、送ったときに、前後の空白を除いた言葉を知らせる', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    renderInSite(<HelpCenterPage layout={false} onSearch={onSearch} categories={CATEGORIES} />);
    const search = screen.getByRole('search', { name: 'ヘルプを検索' });
    await user.type(within(search).getByRole('searchbox', { name: 'ヘルプを検索' }), ' 請求書 ');
    expect(onSearch).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onSearch).toHaveBeenCalledWith('請求書');
  });

  it('P-65 カテゴリーは一覧で、題がリンク。印は飾りで、記事の数を添える', () => {
    renderInSite(<HelpCenterPage layout={false} categories={CATEGORIES} />);
    expect(screen.queryByRole('search')).toBeNull();
    const section = screen.getByRole('region', { name: 'カテゴリー' });
    const items = within(section).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(within(section).getAllByRole('heading', { level: 3 }).map((node) => node.textContent)).toEqual(['はじめに', '請求と支払い', 'チームの管理']);
    expect(within(items[0] as HTMLElement).getByRole('link', { name: 'はじめに' })).toHaveAttribute('href', '/help/start');
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(items[0]).toHaveTextContent('12 件の記事');
    expect(items[2]).not.toHaveTextContent('件の記事');
    // リンクは題だけ（カードの全体は押せない）
    expect(within(section).getAllByRole('link')).toHaveLength(3);
  });

  it('P-65 問い合わせの行き先は contactHref か links.contact。どちらも無ければ、節を出さない', () => {
    const { unmount } = renderInSite(<HelpCenterPage layout={false} categories={CATEGORIES} />);
    expect(within(screen.getByRole('region', { name: '解決しませんでしたか？' })).getByRole('link', { name: '問い合わせる' })).toHaveAttribute('href', '/contact');
    unmount();
    const second = render(
      <Site contact={false}>
        <HelpCenterPage layout={false} categories={CATEGORIES} contactHref="/tickets/new" title="サポート" description="困ったときに。">
          <p>お知らせ</p>
        </HelpCenterPage>
      </Site>,
    );
    expect(screen.getByRole('link', { name: '問い合わせる' })).toHaveAttribute('href', '/tickets/new');
    expect(screen.getByRole('heading', { level: 1, name: 'サポート' })).toBeInTheDocument();
    expect(screen.getByText('困ったときに。')).toBeInTheDocument();
    expect(screen.getByText('お知らせ')).toBeInTheDocument();
    second.unmount();
    render(
      <Site contact={false}>
        <HelpCenterPage layout={false} categories={CATEGORIES} />
      </Site>,
    );
    expect(screen.queryByRole('link', { name: '問い合わせる' })).toBeNull();
  });
});

describe('問い合わせ / P-66・P-67', () => {
  it('P-66 TicketListPage は、見出し・新しい問い合わせのリンク・問い合わせの一覧を出す', () => {
    renderInSite(<TicketListPage tickets={TICKETS} newHref="/tickets/new" />);
    expect(screen.getByRole('heading', { level: 1, name: 'お問い合わせ' })).toBeInTheDocument();
    const create = screen.getByRole('link', { name: '新しい問い合わせ' });
    expect(create).toHaveAttribute('href', '/tickets/new');
    expect(create).toHaveAttribute('data-variant', 'primary');
    const list = screen.getByRole('list', { name: '問い合わせの一覧' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    const first = rows[0] as HTMLElement;
    expect(within(first).getByRole('link', { name: '請求書の宛名を変えたい' })).toHaveAttribute('href', '/tickets/t1');
    expect(first).toHaveTextContent('宛名の変更は、設定の「請求」から行えます。');
    // 書き出しは、文節で折り返す
    expect(first.querySelectorAll('.g-ticket-row-excerpt wbr').length).toBeGreaterThan(0);
    expect(first).toHaveTextContent('#1042');
    expect(first.querySelector('time')).toHaveTextContent('5 分前');
    expect(first.querySelector('time')?.getAttribute('title')).toBeTruthy();
    // リンクは件名だけ（行の全体は押せない）
    expect(within(list).getAllByRole('link')).toHaveLength(3);
  });

  it('P-66 状態は言葉で書き、読んでいない返信は印で示す', () => {
    renderInSite(<TicketListPage tickets={[...TICKETS, { id: 't4', subject: '古い問い合わせ', href: '/tickets/t4', status: 'closed', updatedAt: minutesAgo(10) }]} />);
    const rows = within(screen.getByRole('list', { name: '問い合わせの一覧' })).getAllByRole('listitem');
    const status = (index: number): string[] => [...(rows[index] as HTMLElement).querySelectorAll('.g-ticket-row-status .g-badge')].map((node) => node.textContent ?? '');
    expect(status(0)).toEqual(['新しい返信', '返信をお待ちしています']);
    expect(status(1)).toEqual(['対応中']);
    expect(status(2)).toEqual(['解決済み']);
    expect(status(3)).toEqual(['終了']);
    expect(screen.queryByRole('link', { name: '新しい問い合わせ' })).toBeNull();
  });

  it('P-66 表示の切り替えはタブで、選ぶと値を知らせる', async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    renderInSite(
      <TicketListPage
        tickets={TICKETS}
        views={[
          { value: 'all', label: 'すべて' },
          { value: 'active', label: '対応中' },
        ]}
        view="all"
        onViewChange={onViewChange}
      />,
    );
    expect(screen.getByRole('tablist', { name: '表示する問い合わせ' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'すべて' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: '対応中' }));
    expect(onViewChange).toHaveBeenCalledWith('active');
  });

  it('P-66 問い合わせが無ければ空の状態を、読み込みの間は形だけを出す。続きはボタンで読み込む', async () => {
    const user = userEvent.setup();
    const { rerender, container } = renderInSite(<TicketListPage tickets={[]} loading />);
    expect(container.querySelector('.g-ticket-loading')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('問い合わせを読み込んでいます');
    rerender(
      <Site>
        <TicketListPage tickets={[]} newHref="/tickets/new" />
      </Site>,
    );
    expect(screen.getByRole('heading', { level: 2, name: '問い合わせはありません' })).toBeInTheDocument();
    expect(screen.getByText('困ったときは、新しい問い合わせを作成してください。')).toBeInTheDocument();
    const onLoadMore = vi.fn();
    rerender(
      <Site>
        <TicketListPage tickets={TICKETS} hasMore onLoadMore={onLoadMore} />
      </Site>,
    );
    await user.click(screen.getByRole('button', { name: 'さらに読み込む' }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('P-66 最後の「さらに読み込む」を押してボタンが消えたら、フォーカスを足した最初の問い合わせへ移す', async () => {
    const user = userEvent.setup();
    function List(): ReactNode {
      const [tickets, setTickets] = useState(TICKETS);
      return (
        <TicketListPage
          tickets={tickets}
          hasMore={tickets.length === TICKETS.length}
          onLoadMore={async () => {
            await Promise.resolve();
            setTickets((list) => [...list, { id: 't9', subject: '読み込んだ問い合わせ', href: '/tickets/t9', status: 'closed', updatedAt: minutesAgo(60 * 24 * 30) }]);
          }}
        />
      );
    }
    renderInSite(<List />);
    await user.click(screen.getByRole('button', { name: 'さらに読み込む' }));
    const added = (await screen.findByText('読み込んだ問い合わせ')).closest('li');
    expect(screen.queryByRole('button', { name: 'さらに読み込む' })).toBeNull();
    await waitFor(() => expect(added).toHaveFocus());
  });

  it('P-67 onReopen が無いとき、「解決済みにする」を押してボタンが消えたら、フォーカスを件名の見出しへ移す', async () => {
    const user = userEvent.setup();
    function Ticket(): ReactNode {
      const [status, setStatus] = useState<'open' | 'solved'>('open');
      return <TicketDetailPage subject="請求書の宛名を変えたい" status={status} messages={MESSAGES} onReply={() => undefined} onSolve={() => setStatus('solved')} />;
    }
    renderInSite(<Ticket />);
    await user.click(screen.getByRole('button', { name: '解決済みにする' }));
    expect(await screen.findByText('解決済みにしました')).toBeInTheDocument();
    // 再開の道が無ければ、ボタンは消える。フォーカスを body に落とさず、ページの見出しへ移す
    expect(screen.queryByRole('button', { name: /解決済みにする|再開する/ })).toBeNull();
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: '請求書の宛名を変えたい' })).toHaveFocus());
  });

  it('P-67 TicketDetailPage は、戻るリンク・件名の見出し・状態・情報・やりとりを出す', () => {
    const { container } = renderInSite(
      <TicketDetailPage
        backHref="/tickets"
        subject="請求書の宛名を変えたい"
        status="pending"
        number="#1042"
        details={[
          { term: '種類', details: '請求' },
          { term: '作成日', details: '2026年12月20日' },
        ]}
        messages={MESSAGES}
        onReply={() => undefined}
      />,
    );
    expect(screen.getByRole('link', { name: '問い合わせの一覧へ戻る' })).toHaveAttribute('href', '/tickets');
    expect(screen.getByRole('heading', { level: 1, name: '請求書の宛名を変えたい' })).toBeInTheDocument();
    const state = container.querySelector('.g-ticket-state') as HTMLElement;
    expect(state).toHaveTextContent('返信をお待ちしています');
    expect(state).toHaveTextContent('#1042');
    expect(screen.getByText('種類').closest('dt')).not.toBeNull();
    const order = [...container.querySelectorAll('.g-ticket-back, .g-page-header, .g-dl, .g-ticket-messages, .g-feed-composer')].map((node) => node.className.split(' ')[0]);
    expect(order).toEqual(['g-ticket-back', 'g-page-header', 'g-dl', 'g-ticket-messages', 'g-feed-composer']);
    expect(within(screen.getByRole('list', { name: 'やりとり' })).getAllByRole('article')).toHaveLength(2);
  });

  it('P-67 やりとりは article で、名前は書いた人と日時。サポートの担当者には印を付け、添付は一覧にする', () => {
    renderInSite(<TicketDetailPage subject="件名" status="open" messages={MESSAGES} />);
    const first = screen.getByRole('article', { name: '佐藤 あおい 3 時間前' });
    const second = screen.getByRole('article', { name: '森 はると 5 分前' });
    expect(first.querySelector('.g-ticket-message-avatar')).toHaveAttribute('aria-hidden', 'true');
    expect(first.querySelector('.g-ticket-message-body')?.textContent).toBe('請求書の宛名を、会社名に変えたいです。\nどこから変えられますか？');
    // 本文は、文節で折り返す（書かれた改行は残る）
    expect(first.querySelectorAll('.g-ticket-message-body wbr').length).toBeGreaterThan(0);
    expect(within(first).queryByText('サポート')).toBeNull();
    expect(within(second).getByText('サポート').closest('.g-badge')).not.toBeNull();
    const files = within(first).getByRole('list', { name: '添付ファイル' });
    expect(within(files).getByRole('link', { name: 'invoice.pdf' })).toHaveAttribute('href', '/files/invoice.pdf');
    expect(files).toHaveTextContent('120 KB');
    expect(within(second).queryByRole('list')).toBeNull();
    // onReply を渡さなければ、欄を出さない
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('P-67 返信を送ると、欄を空にして知らせる。送れなかったら、書いた文を残す', async () => {
    const user = userEvent.setup();
    const onReply = vi.fn<(text: string) => { error?: string } | undefined>(() => ({ error: '送信できませんでした。' }));
    renderInSite(<TicketDetailPage subject="件名" status="open" messages={MESSAGES} onReply={onReply} currentUser={{ name: '佐藤 あおい' }} maxLength={2000} />);
    const field = screen.getByRole('textbox', { name: '返信を書く' });
    expect(field).toHaveAttribute('maxlength', '2000');
    await user.type(field, ' 変えられました ');
    await user.click(screen.getByRole('button', { name: '返信する' }));
    expect(onReply).toHaveBeenCalledWith('変えられました');
    expect(await screen.findByRole('alert')).toHaveTextContent('送信できませんでした。');
    expect(field).toHaveValue(' 変えられました ');
    onReply.mockImplementation(() => undefined);
    await user.click(screen.getByRole('button', { name: '返信する' }));
    expect(await screen.findByText('返信を送信しました')).toBeInTheDocument();
    expect(field).toHaveValue('');
  });

  it('P-67 「解決済みにする」と「再開する」は、同じ場所のボタンが替わり、結果を知らせる', async () => {
    const user = userEvent.setup();
    const onSolve = vi.fn();
    const onReopen = vi.fn();
    const page = (status: 'open' | 'solved'): ReactNode => (
      <Site>
        <TicketDetailPage subject="件名" status={status} messages={MESSAGES} onReply={() => undefined} onSolve={onSolve} onReopen={onReopen} />
      </Site>
    );
    const { rerender } = render(page('open'));
    const button = screen.getByRole('button', { name: '解決済みにする' });
    await user.click(button);
    expect(onSolve).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('解決済みにしました')).toBeInTheDocument();
    rerender(page('solved'));
    // 同じ要素のまま、名前だけが替わる（フォーカスが残る）
    expect(button).toHaveAccessibleName('問い合わせを再開する');
    expect(button).toHaveFocus();
    await user.click(button);
    expect(onReopen).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('問い合わせを再開しました')).toBeInTheDocument();
  });

  it('P-67 解決済みの間は欄の代わりに案内を出し、終了した問い合わせにはボタンも欄も出さない', () => {
    const { rerender } = renderInSite(<TicketDetailPage subject="件名" status="solved" messages={MESSAGES} onReply={() => undefined} onSolve={() => undefined} onReopen={() => undefined} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('この問い合わせは解決済みです。まだ解決していなければ、再開できます。')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '問い合わせを再開する' })).toBeInTheDocument();
    rerender(
      <Site>
        <TicketDetailPage subject="件名" status="closed" messages={MESSAGES} onReply={() => undefined} onSolve={() => undefined} onReopen={() => undefined} />
      </Site>,
    );
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('この問い合わせは終了しました。続きは、新しい問い合わせで受け付けます。')).toBeInTheDocument();
  });

  it('P-65〜P-67 ページの形（カテゴリーの並び・読む幅・改行を残す本文）を CSS が持つ', () => {
    expect(templatesCss).toMatch(/\.g-helpcenter-categories \{[^}]*repeat\(auto-fill, minmax\(min\(100%, 16rem\), 1fr\)\)/);
    expect(templatesCss).toMatch(/:is\(\.g-tickets, \.g-ticket-detail\) \{[^}]*container-type: inline-size[^}]*max-inline-size: 48rem/);
    expect(templatesCss).toMatch(/\.g-ticket-message-body \{[^}]*white-space: pre-line[^}]*overflow-wrap: anywhere/);
    expect(templatesCss).toMatch(/\.g-ticket-row-excerpt \{[^}]*line-clamp: 2/);
    expect(templatesCss).toMatch(/@container \(max-width: 36rem\) \{\s*\.g-ticket-row-main \{ flex-basis: 100%; \}/);
    expect(templatesCss).toMatch(/\.g-ticket-attachments\) a:focus-visible \{[^}]*outline: 2px solid var\(--g-focus\)/);
  });

  it('P-65〜P-67 英語では、サポートのページの文言を英語で出す', () => {
    render(
      <Site english>
        <HelpCenterPage layout={false} onSearch={() => undefined} categories={[{ title: 'Billing', href: '/help/billing', count: 1 }, { title: 'Team', href: '/help/team', count: 4 }]} popular={[{ title: 'Reset your password', href: '/a' }]} />
        <TicketListPage tickets={[{ id: 't1', subject: 'Change the invoice name', href: '/tickets/t1', status: 'pending', updatedAt: minutesAgo(5), unread: true }]} newHref="/tickets/new" />
        <TicketDetailPage backHref="/tickets" subject="Change the invoice name" status="open" messages={[{ id: 'm1', author: { name: 'Haruto Mori', staff: true }, at: minutesAgo(5), body: 'Done.' }]} onReply={() => undefined} onSolve={() => undefined} />
      </Site>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Help center' })).toBeInTheDocument();
    expect(screen.getByRole('search', { name: 'Search help' })).toBeInTheDocument();
    expect(screen.getByText('1 article')).toBeInTheDocument();
    expect(screen.getByText('4 articles')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Contact support' })).toHaveAttribute('href', '/contact');
    expect(screen.getByRole('heading', { level: 1, name: 'Support requests' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'New request' })).toBeInTheDocument();
    expect(screen.getByText('Waiting for your reply')).toBeInTheDocument();
    expect(screen.getByText('New reply')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to support requests' })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Haruto Mori 5 minutes ago' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mark as solved' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Write a reply' })).toBeInTheDocument();
  });

  it('サポートの部品とページは data-* を外側の要素へ渡す', () => {
    const { container } = renderInSite(
      <>
        <ArticleFeedback onVote={() => undefined} data-testid="helpful" />
        <NpsSurvey onSubmit={() => undefined} data-testid="nps" />
        <HelpCenterPage layout={false} categories={CATEGORIES} data-testid="help" />
        <TicketListPage tickets={TICKETS} data-testid="tickets" />
        <TicketDetailPage subject="件名" status="open" messages={MESSAGES} data-testid="ticket" />
      </>,
    );
    expect(screen.getByTestId('helpful')).toHaveClass('g-helpful');
    expect(screen.getByTestId('nps')).toHaveClass('g-nps');
    expect(screen.getByTestId('help')).toBe(container.querySelector('.g-site-content'));
    expect(screen.getByTestId('tickets')).toHaveClass('g-tickets');
    expect(screen.getByTestId('ticket')).toHaveClass('g-ticket-detail');
  });
});
