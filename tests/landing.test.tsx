/**
 * ランディングの節（P-60〜P-63）と、順番待ち（P-64）。
 *
 * ヒーロー・機能・事例・行動を促す節は、中身を props で受けて、読む順のまま並べるだけの部品。
 * テストは、見出しの段・節の名前・リンクの名前・飾りの扱いと、順番待ちの登録の流れ（送る・結果・フォーカス）を見る。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  CtaSection,
  FeatureSection,
  HeroSection,
  SiteProvider,
  TestimonialSection,
  WaitlistForm,
  WaitlistPage,
  englishTemplateLabels,
  type SiteLinkProps,
} from '../src';

const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
const templatesCss = strip(readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8'));

function Site({ children, english = false }: { children: ReactNode; english?: boolean }): ReactNode {
  return (
    <SiteProvider name="Atlas" links={{ home: '/', terms: '/terms', privacy: '/privacy' }} labels={english ? englishTemplateLabels : undefined}>
      {children}
    </SiteProvider>
  );
}
const renderInSite = (node: ReactNode) => render(<Site>{node}</Site>);

const FEATURES = [
  { title: '予約の枠', description: '埋まった枠も、消さずに残す。', icon: <svg data-testid="icon" />, href: '/features/slots' },
  { title: '通知', description: '読んだものと、まだのものを分ける。' },
  { title: '請求', description: '次の請求の額を、先に見せる。' },
];

const VOICES = [
  { quote: '登録の途中で離れる人が減りました。', name: '佐藤 あおい', role: 'デザイン責任者、Atlas 株式会社', link: { label: 'Atlas の事例を読む', href: '/cases/atlas' } },
  { quote: '問い合わせの数が半分になりました。', name: '森 はると' },
];

describe('ランディングの節 / P-60〜P-63', () => {
  it('P-60 HeroSection は、短い言葉・h1・説明・ボタン・注記・絵を、読む順のまま並べる', () => {
    const { container } = renderInSite(
      <HeroSection
        eyebrow="新機能"
        title="予約を、取りこぼさない"
        description="空きの確認から確定までを、1 枚のページで。"
        primary={{ label: '無料で始める', href: '/sign-up' }}
        secondary={{ label: 'デモを見る', href: '/demo' }}
        note="クレジットカードは要りません"
        media={<img src="/shot.png" alt="予約の画面" />}
      />,
    );
    const hero = container.querySelector('.g-hero') as HTMLElement;
    expect(hero).toHaveAttribute('data-variant', 'center');
    expect(screen.getByRole('heading', { level: 1, name: '予約を、取りこぼさない' })).toBeInTheDocument();
    const order = [...hero.querySelectorAll('.g-landing-eyebrow, .g-hero-title, .g-hero-description, .g-landing-actions, .g-landing-note, .g-hero-media')].map((node) => node.className);
    expect(order).toEqual(['g-landing-eyebrow', 'g-hero-title', 'g-hero-description', 'g-landing-actions', 'g-landing-note', 'g-hero-media']);
    expect(screen.getByRole('img', { name: '予約の画面' })).toBeInTheDocument();
  });

  it('P-60 HeroSection のボタンはリンクで、primary は 1 つだけ', () => {
    renderInSite(<HeroSection title="題" primary={{ label: '無料で始める', href: '/sign-up' }} secondary={{ label: 'デモを見る', href: '/demo' }} />);
    const primary = screen.getByRole('link', { name: '無料で始める' });
    expect(primary).toHaveAttribute('href', '/sign-up');
    expect(primary).toHaveAttribute('data-variant', 'primary');
    expect(screen.getByRole('link', { name: 'デモを見る' })).toHaveAttribute('data-variant', 'secondary');
    expect(document.querySelectorAll('[data-variant="primary"]')).toHaveLength(1);
  });

  it('P-60 HeroSection は、渡さなかったもの（ボタン・注記・絵）の器を出さず、見出しの段と形を変えられる', () => {
    const { container } = renderInSite(<HeroSection title="題" headingLevel={2} variant="split" />);
    expect(screen.getByRole('heading', { level: 2, name: '題' })).toBeInTheDocument();
    expect(container.querySelector('.g-hero')).toHaveAttribute('data-variant', 'split');
    expect(container.querySelector('.g-landing-actions, .g-landing-note, .g-hero-media, .g-landing-slot')).toBeNull();
  });

  it('P-60 HeroSection は、ボタンの下に差し込んだものを、注記の前に置く', () => {
    const { container } = renderInSite(
      <HeroSection title="題" note="注記">
        <form aria-label="登録" />
      </HeroSection>,
    );
    const slot = container.querySelector('.g-landing-slot') as HTMLElement;
    expect(within(slot).getByRole('form', { name: '登録' })).toBeInTheDocument();
    expect(slot.compareDocumentPosition(container.querySelector('.g-landing-note') as HTMLElement) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('P-60 HeroSection のリンクは、SiteProvider の linkComponent で描く', () => {
    const Link = ({ href, children, ...rest }: SiteLinkProps): ReactNode => (
      <a {...rest} href={href} data-router="">
        {children}
      </a>
    );
    render(
      <SiteProvider name="Atlas" linkComponent={Link}>
        <HeroSection title="題" primary={{ label: '始める', href: '/sign-up' }} />
      </SiteProvider>,
    );
    expect(screen.getByRole('link', { name: '始める' })).toHaveAttribute('data-router');
  });

  it('P-61 FeatureSection は、見出しを名前にした節で、機能を一覧にして、題を 1 つ下の段の見出しにする', () => {
    renderInSite(<FeatureSection eyebrow="機能" title="毎日の仕事を、軽くする" description="よく使う 3 つ。" features={FEATURES} />);
    const section = screen.getByRole('region', { name: '毎日の仕事を、軽くする' });
    expect(within(section).getByRole('heading', { level: 2, name: '毎日の仕事を、軽くする' })).toBeInTheDocument();
    const items = within(section).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(within(section).getAllByRole('heading', { level: 3 }).map((node) => node.textContent)).toEqual(['予約の枠', '通知', '請求']);
    expect(within(items[1] as HTMLElement).getByText('読んだものと、まだのものを分ける。')).toBeInTheDocument();
  });

  it('P-61 FeatureSection の印は飾りで、くわしいページがあれば題がリンクになる', () => {
    renderInSite(<FeatureSection title="機能" features={FEATURES} />);
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: '予約の枠' })).toHaveAttribute('href', '/features/slots');
    // リンクは、行き先のある機能の題だけ（「くわしく見る」を並べない）。
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('P-61 FeatureSection は、列の数を器に渡し、見出しの段を下げると題の段も下がる', () => {
    const { container } = renderInSite(<FeatureSection title="機能" features={FEATURES} columns={4} headingLevel={3} />);
    expect(container.querySelector('.g-feature-list')).toHaveAttribute('data-cols', '4');
    expect(screen.getByRole('heading', { level: 3, name: '機能' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(3);
  });

  it('P-62 TestimonialSection の声は figure で、言葉は blockquote、話した人は figcaption', () => {
    renderInSite(<TestimonialSection title="お客様の声" testimonials={VOICES} />);
    const section = screen.getByRole('region', { name: 'お客様の声' });
    const figures = within(section).getAllByRole('figure');
    expect(figures).toHaveLength(2);
    const first = figures[0] as HTMLElement;
    expect(first.querySelector('blockquote')?.textContent).toBe('登録の途中で離れる人が減りました。');
    const caption = first.querySelector('figcaption') as HTMLElement;
    expect(within(caption).getByText('佐藤 あおい')).toBeInTheDocument();
    expect(caption.textContent).toContain('デザイン責任者、Atlas 株式会社');
    // アバターは飾り（名前が横に出ている）。
    expect(caption.querySelector('.g-testimonial-avatar')).toHaveAttribute('aria-hidden', 'true');
    expect(within(section).queryByRole('img')).toBeNull();
  });

  it('P-62 TestimonialSection の事例へのリンクは、どの事例かが分かる名前で、声が 1 つなら大きく出す', () => {
    const { container, rerender } = renderInSite(<TestimonialSection title="お客様の声" testimonials={VOICES} />);
    expect(screen.getByRole('link', { name: 'Atlas の事例を読む' })).toHaveAttribute('href', '/cases/atlas');
    expect(container.querySelector('.g-testimonial-list')).not.toHaveAttribute('data-single');
    rerender(
      <Site>
        <TestimonialSection title="お客様の声" testimonials={VOICES.slice(0, 1)} />
      </Site>,
    );
    expect(container.querySelector('.g-testimonial-list')).toHaveAttribute('data-single');
  });

  it('P-62 TestimonialSection のロゴは名前のある一覧で、絵の代わりの文は会社の名前。絵が無ければ名前を文字で出す', () => {
    renderInSite(
      <TestimonialSection
        title="お客様の声"
        testimonials={VOICES}
        logos={[{ name: 'Atlas', src: '/atlas.svg', href: 'https://atlas.example' }, { name: 'Borealis' }]}
      />,
    );
    const logos = screen.getByRole('list', { name: 'ご利用いただいている企業' });
    expect(within(logos).getAllByRole('listitem')).toHaveLength(2);
    expect(within(logos).getByRole('link', { name: 'Atlas' })).toHaveAttribute('href', 'https://atlas.example');
    expect(within(logos).getByRole('img', { name: 'Atlas' })).toHaveAttribute('loading', 'lazy');
    expect(within(logos).getByText('Borealis')).toBeInTheDocument();
    // ロゴは、声より前。
    const voices = document.querySelector('.g-testimonial-list') as HTMLElement;
    expect(logos.compareDocumentPosition(voices) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('P-62 TestimonialSection のロゴの並びの名前は、英語の文言と、渡した名前に替わる', () => {
    const { rerender } = render(
      <Site english>
        <TestimonialSection title="Customers" testimonials={VOICES} logos={[{ name: 'Atlas' }]} />
      </Site>,
    );
    expect(screen.getByRole('list', { name: 'Companies using this product' })).toBeInTheDocument();
    rerender(
      <Site english>
        <TestimonialSection title="Customers" testimonials={VOICES} logos={[{ name: 'Atlas' }]} logosLabel="Trusted by" />
      </Site>,
    );
    expect(screen.getByRole('list', { name: 'Trusted by' })).toBeInTheDocument();
  });

  it('P-63 CtaSection は、見出しを名前にした節に、説明・ボタン・差し込んだもの・注記を順に置く', () => {
    const { container } = renderInSite(
      <CtaSection title="今日から始める" description="5 分で使い始められます。" primary={{ label: '無料で始める', href: '/sign-up' }} secondary={{ label: '営業に相談する', href: '/contact' }} note="14 日間は無料です">
        <p>差し込み</p>
      </CtaSection>,
    );
    const section = screen.getByRole('region', { name: '今日から始める' });
    expect(within(section).getByRole('heading', { level: 2, name: '今日から始める' })).toBeInTheDocument();
    expect(within(section).getByRole('link', { name: '無料で始める' })).toHaveAttribute('data-variant', 'primary');
    const order = [...container.querySelectorAll('.g-landing-title, .g-landing-description, .g-landing-actions, .g-landing-slot, .g-landing-note')].map((node) => node.className);
    expect(order).toEqual(['g-landing-title', 'g-landing-description', 'g-landing-actions', 'g-landing-slot', 'g-landing-note']);
  });

  it('P-60 ランディングの節は、data-* を器へ渡し、予約の data-* は上書きさせない', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container } = renderInSite(
      <>
        <HeroSection title="題" data-testid="hero" {...{ 'data-variant': 'x' }} />
        <FeatureSection title="機能" features={FEATURES} data-testid="features" />
        <TestimonialSection title="声" testimonials={VOICES} data-testid="voices" />
        <CtaSection title="誘い" data-testid="cta" />
      </>,
    );
    expect(screen.getByTestId('hero')).toHaveClass('g-hero');
    expect(screen.getByTestId('hero')).toHaveAttribute('data-variant', 'center');
    expect(screen.getByTestId('features')).toHaveClass('g-features');
    expect(screen.getByTestId('voices')).toHaveClass('g-testimonials');
    expect(screen.getByTestId('cta')).toHaveClass('g-cta');
    expect(container.querySelectorAll('section')).toHaveLength(3);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('P-60 ランディングの節の形は器の幅で決め、節の間は隣り合ったときだけ空ける（CSS）', () => {
    expect(templatesCss).toMatch(/:is\(\.g-hero, \.g-features, \.g-testimonials, \.g-cta\) \{[^}]*container-type: inline-size/);
    expect(templatesCss).toMatch(/:is\(\.g-hero, \.g-features, \.g-testimonials, \.g-cta\) \+ :is\(\.g-hero, \.g-features, \.g-testimonials, \.g-cta\) \{ margin-block-start: 80px; \}/);
    expect(templatesCss).toMatch(/@container \(min-width: 60rem\) \{\s*\.g-hero\[data-variant="split"\] \.g-hero-inner \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
    expect(templatesCss).toMatch(/@container \(min-width: 36rem\) \{\s*\.g-feature-list \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
    expect(templatesCss).toMatch(/\.g-feature-list\[data-cols="4"\] \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); \}/);
    // 声の並びは、カードの幅の下限（18rem）で列の数が決まる。
    expect(templatesCss).toMatch(/\.g-testimonial-list \{[^}]*repeat\(auto-fit, minmax\(min\(100%, 18rem\), 1fr\)\)/);
    // 行動を促す節だけ、控えめな地の色の面に載せる（枠は引かない）。
    const panel = /\.g-cta-panel \{([^}]*)\}/.exec(templatesCss)?.[1] ?? '';
    expect(panel).toMatch(/background: color-mix\(in srgb, var\(--g-accent\) 8%, var\(--g-surface\)\)/);
    expect(panel).not.toMatch(/border:/);
  });
});

describe('順番待ち / P-64', () => {
  it('P-64 WaitlistPage は、既定の題と説明・メールアドレスの欄・同意・登録のボタンを出す', () => {
    renderInSite(<WaitlistPage onSubmit={() => undefined} layout={false} />);
    expect(screen.getByRole('heading', { level: 1, name: '順番待ちに登録' })).toBeInTheDocument();
    expect(screen.getByText('準備ができしだい、登録の順にご案内します。メールアドレスだけで登録できます。')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'メールアドレス' })).toHaveAttribute('type', 'email');
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(screen.getByRole('link', { name: 'プライバシーポリシー' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('button', { name: '順番待ちに登録する' })).toBeInTheDocument();
  });

  it('P-64 WaitlistPage は、既定で SiteLayout に入り、題と説明を差し替えられる', () => {
    renderInSite(<WaitlistPage onSubmit={() => undefined} title="ベータ版の順番待ち" description="招待は毎週お送りします。" />);
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { level: 1, name: 'ベータ版の順番待ち' }));
    expect(screen.getByText('招待は毎週お送りします。')).toBeInTheDocument();
  });

  it('P-64 WaitlistForm は、空のまま・形が違うアドレス・同意なしでは送らず、直す所を示す', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderInSite(<WaitlistForm onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: '順番待ちに登録する' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'メールアドレス' })).toHaveAccessibleDescription(/メールアドレスを入力してください/);
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス' }), 'aoi@example');
    await user.click(screen.getByRole('button', { name: '順番待ちに登録する' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'メールアドレス' })).toBeInvalid();
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス' }), '.com');
    await user.click(screen.getByRole('button', { name: '順番待ちに登録する' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('checkbox')).toBeInvalid();
  });

  it('P-64 WaitlistForm は、前後の空白を落としたアドレスで送り、登録できたら結果に差し替えてフォーカスを移す', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(() => Promise.resolve({ position: 1280 }));
    const { container } = renderInSite(<WaitlistForm onSubmit={onSubmit} done={<a href="/share">友だちに知らせる</a>} />);
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス' }), '  aoi@example.com ');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: '順番待ちに登録する' }));
    await waitFor(() => expect(screen.getByText('登録しました')).toBeInTheDocument());
    expect(onSubmit).toHaveBeenCalledWith({ email: 'aoi@example.com' });
    const done = container.querySelector('.g-waitlist-done') as HTMLElement;
    expect(done).toHaveFocus();
    expect(done).toHaveAttribute('tabindex', '-1');
    expect(done.textContent).toContain('順番が来たら、aoi@example.com にお知らせします。');
    expect(done.textContent).toContain('いまの順番は 1,280 番目です。');
    expect(within(done).getByRole('link', { name: '友だちに知らせる' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('P-64 WaitlistForm は、順番が分からなければ順番の行を出さず、同意を求めない形にもできる', async () => {
    const user = userEvent.setup();
    const { container } = renderInSite(<WaitlistForm onSubmit={() => undefined} consent={false} />);
    expect(screen.queryByRole('checkbox')).toBeNull();
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス' }), 'aoi@example.com');
    await user.click(screen.getByRole('button', { name: '順番待ちに登録する' }));
    await waitFor(() => expect(container.querySelector('.g-waitlist-done')).not.toBeNull());
    expect(container.querySelector('.g-waitlist-position')).toBeNull();
  });

  it('P-64 WaitlistForm は、登録できなかったら理由を出して、書いたアドレスを残す', async () => {
    const user = userEvent.setup();
    renderInSite(<WaitlistForm consent={false} onSubmit={() => ({ error: 'このアドレスは、すでに登録されています。' })} />);
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス' }), 'aoi@example.com');
    await user.click(screen.getByRole('button', { name: '順番待ちに登録する' }));
    expect(await screen.findByText('このアドレスは、すでに登録されています。')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'メールアドレス' })).toHaveValue('aoi@example.com');
    expect(document.querySelector('.g-waitlist-done')).toBeNull();
  });

  it('P-64 WaitlistForm は、登録している人の数を言語の書式で出し、英語の文言に替わる', async () => {
    const user = userEvent.setup();
    render(
      <Site english>
        <WaitlistForm onSubmit={() => ({ position: 42 })} count={12840} consent={false} />
      </Site>,
    );
    expect(screen.getByText('12,840 people have joined')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'aoi@example.com');
    await user.click(screen.getByRole('button', { name: 'Join the waitlist' }));
    expect(await screen.findByText('You are on the list')).toBeInTheDocument();
    expect(screen.getByText('We will email aoi@example.com when it is your turn.')).toBeInTheDocument();
    expect(screen.getByText('You are number 42 in line.')).toBeInTheDocument();
  });

  it('P-64 WaitlistForm は、ヒーローの中に置ける（ボタンの下の器に入る）', () => {
    const { container } = renderInSite(
      <HeroSection title="もうすぐ公開">
        <WaitlistForm onSubmit={() => undefined} data-testid="waitlist" />
      </HeroSection>,
    );
    expect(container.querySelector('.g-landing-slot')).toContainElement(screen.getByTestId('waitlist'));
    expect(screen.getByTestId('waitlist')).toHaveClass('g-waitlist');
  });
});
