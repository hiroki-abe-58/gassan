/**
 * 商品を見せる部品とページ（U-51 Price・U-52 RatingStars・U-53 ProductCard / ProductGrid・I-44 RadioCards・
 * P-47 商品の一覧・P-48 商品の詳細）。
 *
 * jsdom はレイアウトを持たない（列の数・面いっぱいの当たり・星を塗る幅の見え方は測れない）。
 * ここでは、役割・名前・説明・並びの順と、押したときに渡す値を見る。形は CSS の文字列と、ヘッドレス Chrome で確かめる
 * （VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  Badge,
  Button,
  GassanProvider,
  Modal,
  Price,
  ProductCard,
  ProductDetailPage,
  ProductGrid,
  ProductListPage,
  RadioCards,
  RatingStars,
  SiteProvider,
  englishLabels,
  type ProductDetailPageProps,
  type ProductListQuery,
  type ProductOptionGroup,
  type SearchFacet,
  type ShopProduct,
  type SiteLinkProps,
} from '../src';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const templatesCss = readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** 金額の書式（円の印は、言語によって全角と半角が違う）。 */
const yen = (amount: number): string => new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(amount);

/* -------------------------------------------------------------------------- */
/* Price                                                                      */
/* -------------------------------------------------------------------------- */

describe('価格の表示 / U-51', () => {
  it('U-51 Price は、金額を文言の言語の書き方で出す（小数の桁は通貨で決まる）。添える語は金額の後ろ', () => {
    const { container, rerender } = render(<Price amount={2480} note="税込" data-testid="price" className="mine" />);
    const price = screen.getByTestId('price');
    expect(price).toHaveClass('g-price', 'mine');
    expect(price).toHaveAttribute('data-size', 'md');
    expect(price.querySelector('.g-price-now')).toHaveTextContent(yen(2480));
    expect(yen(2480)).toMatch(/2,480$/);
    expect([...price.children].map((child) => child.className)).toEqual(['g-price-now', 'g-price-note']);
    expect(container.querySelector('s')).toBeNull();

    rerender(
      <GassanProvider labels={englishLabels}>
        <Price amount={24.8} currency="USD" size="lg" />
      </GassanProvider>,
    );
    expect(container.querySelector('.g-price')).toHaveAttribute('data-size', 'lg');
    expect(container.querySelector('.g-price-now')).toHaveTextContent('$24.80');
  });

  it('U-51 値引きの前の金額は、取り消し線で添え、見えない文で「現在の価格」「通常価格」と言い分ける。いまの価格が先', () => {
    const { container } = render(<Price amount={2480} compareAt={3200} note="税込" />);
    const price = container.querySelector('.g-price');
    expect(price?.textContent).toBe(`現在の価格 ${yen(2480)}税込 通常価格 ${yen(3200)}`);
    expect([...(price?.children ?? [])].map((child) => `${child.tagName}.${child.className}`)).toEqual([
      'SPAN.g-sr-only',
      'SPAN.g-price-now',
      'SPAN.g-price-note',
      'SPAN.g-sr-only',
      'S.g-price-was',
    ]);
  });

  it('U-51 値引きの前の金額が、いまの金額より大きくなければ添えない（言い分ける文も出さない）', () => {
    const { container, rerender } = render(<Price amount={2480} compareAt={2480} />);
    expect(container.querySelector('.g-price')?.textContent).toBe(yen(2480));
    rerender(<Price amount={2480} compareAt={1980} />);
    expect(container.querySelector('s')).toBeNull();
    expect(container.querySelector('.g-sr-only')).toBeNull();
  });

  it('U-51 英語では「Current price」「Regular price」と言い分ける', () => {
    const { container } = render(
      <GassanProvider labels={englishLabels}>
        <Price amount={18} compareAt={24} currency="USD" />
      </GassanProvider>,
    );
    expect(container.querySelector('.g-price')?.textContent).toBe('Current price $18.00 Regular price $24.00');
  });

  it('U-51 CSS: 値引きは色ではなく、太さと取り消し線で示す。金額は 1 行に並べ、入らなければ金額ごと次の行へ送る', () => {
    expect(css).toContain('.g-price { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 0 6px; font-variant-numeric: tabular-nums; line-height: 1.4; }');
    expect(css).toContain('.g-price-now { font-weight: 700; }');
    expect(css).toContain('.g-price-was { color: var(--g-fg-muted); font-size: 0.8125em; }');
    expect(/\.g-price-now \{[^}]*color:/.test(css)).toBe(false);
  });
});

/* -------------------------------------------------------------------------- */
/* RatingStars                                                                */
/* -------------------------------------------------------------------------- */

describe('評価の表示 / U-52', () => {
  const fill = (): string => document.querySelector<HTMLElement>('.g-stars-fill')?.style.inlineSize ?? '';

  it('U-52 RatingStars は 1 つの絵で、名前に段階・評価・評価の数を入れる。星を塗る幅は評価の割合', () => {
    render(<RatingStars value={4.2} count={1280} data-testid="stars" className="mine" />);
    const stars = screen.getByRole('img', { name: '5段階中4.2（1,280件の評価）' });
    expect(stars).toHaveClass('g-stars', 'mine');
    expect(stars).toHaveAttribute('data-testid', 'stars');
    expect(stars).toHaveAttribute('data-size', 'md');
    expect(fill()).toBe('84%');
    expect(stars.querySelectorAll('.g-stars-track > svg')).toHaveLength(5);
    expect(stars.querySelectorAll('.g-stars-fill > svg')).toHaveLength(5);
    expect(stars.querySelector('.g-stars-count')).toHaveTextContent('(1,280)');
    expect(stars.querySelector('.g-stars-value')).toBeNull();
  });

  it('U-52 評価は 0 から max に収める。数字を見せるときは、小数 1 桁にそろえる（名前は、要らない 0 を言わない）', () => {
    const { rerender } = render(<RatingStars value={7} showValue />);
    expect(screen.getByRole('img', { name: '5段階中5' })).toBeInTheDocument();
    expect(fill()).toBe('100%');
    expect(document.querySelector('.g-stars-value')).toHaveTextContent('5.0');
    expect(document.querySelector('.g-stars-count')).toBeNull();

    rerender(<RatingStars value={-1} max={10} size="sm" />);
    expect(screen.getByRole('img', { name: '10段階中0' })).toHaveAttribute('data-size', 'sm');
    expect(fill()).toBe('0%');
    expect(document.querySelectorAll('.g-stars-track > svg')).toHaveLength(10);

    rerender(<RatingStars value={3.96} showValue />);
    expect(screen.getByRole('img', { name: '5段階中4' })).toBeInTheDocument();
    expect(fill()).toBe('79.2%');
    expect(document.querySelector('.g-stars-value')).toHaveTextContent('4.0');
  });

  it('U-52 評価が数でない（評価が 0 件の平均）ときは 0 として書き、「NaN」と書かない', () => {
    render(<RatingStars value={Number.NaN} count={0} showValue />);
    const stars = screen.getByRole('img', { name: '5段階中0（0件の評価）' });
    expect(fill()).toBe('0%');
    expect(stars.querySelector('.g-stars-value')).toHaveTextContent('0.0');
    expect(stars.textContent).not.toContain('NaN');
  });

  it('U-52 英語の名前は、評価の数の単数と複数を分ける', () => {
    const { rerender } = render(
      <GassanProvider labels={englishLabels}>
        <RatingStars value={4.5} count={1} />
      </GassanProvider>,
    );
    expect(screen.getByRole('img', { name: '4.5 out of 5 (1 rating)' })).toBeInTheDocument();
    rerender(
      <GassanProvider labels={englishLabels}>
        <RatingStars value={4.5} count={32} />
      </GassanProvider>,
    );
    expect(screen.getByRole('img', { name: '4.5 out of 5 (32 ratings)' })).toBeInTheDocument();
  });

  it('U-52 CSS: 塗った星の列は、始めの端から重ねて、幅の外を切る（右から左の言語では右から塗る）。星は縮めない', () => {
    expect(css).toContain('.g-stars-fill { position: absolute; inset-block: 0; inset-inline-start: 0; display: flex; overflow: hidden; color: var(--g-accent); }');
    expect(css).toContain('.g-stars-fill path { fill: currentColor; }');
    expect(css).toContain('.g-stars-track svg { flex: none; inline-size: 18px; block-size: 18px; }');
    expect(css).toMatch(/@media \(forced-colors: active\) \{[\s\S]*\.g-stars-fill \{ color: Highlight; \}/);
  });
});

/* -------------------------------------------------------------------------- */
/* ProductCard / ProductGrid                                                  */
/* -------------------------------------------------------------------------- */

describe('商品のカード / U-53', () => {
  it('U-53 ProductCard は名前の見出しにだけリンクを置き、絵は遅れて読み込む。並びは見たままの順', () => {
    const onAdd = vi.fn();
    render(
      <ProductCard
        name="リネンのシャツ"
        href="/products/linen-shirt"
        image={{ src: '/shirt.jpg', alt: '' }}
        ratio="4 / 5"
        meta="Atlas Wear"
        badges={<Badge tone="accent">新着</Badge>}
        rating={<RatingStars value={4.2} count={128} size="sm" />}
        price={<Price amount={8800} size="sm" />}
        actions={
          <Button size="sm" onClick={onAdd}>
            カートに入れる
          </Button>
        }
        data-testid="card"
        className="mine"
      />,
    );
    const card = screen.getByRole('article', { name: 'リネンのシャツ' });
    expect(card).toHaveClass('g-product', 'mine');
    expect(card).toHaveAttribute('data-testid', 'card');
    expect([...card.children].map((child) => child.className)).toEqual([
      'g-product-media',
      'g-product-badges',
      'g-product-meta',
      'g-product-name',
      'g-product-rating',
      'g-product-price',
      'g-product-actions',
    ]);
    const heading = screen.getByRole('heading', { level: 3, name: 'リネンのシャツ' });
    expect(heading.querySelector('a')).toHaveAttribute('href', '/products/linen-shirt');
    expect(card.querySelectorAll('a')).toHaveLength(1);
    const image = card.querySelector('img');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('alt', '');
    expect(card.querySelector<HTMLElement>('.g-product-media')?.style.getPropertyValue('--g-ratio')).toBe('4 / 5');

    fireEvent.click(screen.getByRole('button', { name: 'カートに入れる' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('U-53 渡さない所は描かない。見出しの段は変えられる', () => {
    render(<ProductCard name="マグカップ" href="/products/mug" image={{ src: '/mug.jpg', alt: '白いマグカップ' }} headingLevel={2} />);
    const card = screen.getByRole('article', { name: 'マグカップ' });
    expect([...card.children].map((child) => child.className)).toEqual(['g-product-media', 'g-product-name']);
    expect(screen.getByRole('heading', { level: 2, name: 'マグカップ' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '白いマグカップ' })).toBeInTheDocument();
    expect(card.querySelector<HTMLElement>('.g-product-media')?.getAttribute('style')).toBeNull();
  });

  it('U-53 ProductGrid は名前のある一覧で、カードを 1 つずつ項目にする（空の子は項目にしない）', () => {
    const soldOut = false;
    render(
      <ProductGrid aria-label="関連する商品" data-testid="grid" className="mine">
        <ProductCard name="シャツ" href="/a" image={{ src: '/a.jpg', alt: '' }} />
        {soldOut ? <ProductCard name="品切れ" href="/x" image={{ src: '/x.jpg', alt: '' }} /> : null}
        <ProductCard name="帽子" href="/b" image={{ src: '/b.jpg', alt: '' }} />
      </ProductGrid>,
    );
    const list = screen.getByRole('list', { name: '関連する商品' });
    expect(list).toHaveClass('g-products', 'mine');
    expect(list).toHaveAttribute('data-testid', 'grid');
    expect([...list.children].map((item) => `${item.tagName}:${item.querySelector('h3')?.textContent ?? ''}`)).toEqual(['LI:シャツ', 'LI:帽子']);
  });

  it('U-53 CSS: リンクの当たりをカードいっぱいに広げ、操作はその上で押せる。フォーカスの輪はカードに出す。列は器の幅で決まる', () => {
    expect(css).toContain('.g-product { position: relative;');
    expect(css).toContain('.g-product-link::after { content: ""; position: absolute; inset: 0; border-radius: var(--g-radius-control); }');
    expect(css).toMatch(/\.g-product-actions \{ position: relative;/);
    expect(css).toContain('.g-product:has(.g-product-link:focus-visible) { outline: 2px solid var(--g-focus); outline-offset: 4px; }');
    expect(css).toMatch(/\.g-product-media \{ aspect-ratio: var\(--g-ratio, 1 \/ 1\);[^}]*overflow: hidden; \}/);
    expect(css).toMatch(/\.g-products \{[^}]*grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, max\(8rem, 22%\)\), 1fr\)\);/);
    // 印は絵の角に重ねる（印の有無で、名前の高さがカードごとにずれない）
    expect(css).toContain('.g-product-badges { position: absolute; inset-block-start: 8px; inset-inline: 8px; display: flex; flex-wrap: wrap; gap: 4px; }');
  });
});

/* -------------------------------------------------------------------------- */
/* RadioCards                                                                 */
/* -------------------------------------------------------------------------- */

const SHIPPING = [
  { value: 'standard', label: '標準配送', description: '3〜5 日でお届け', end: '¥500' },
  { value: 'express', label: 'お急ぎ便', description: '翌日にお届け', end: '¥900' },
  { value: 'pickup', label: '店舗で受け取る', end: '無料', disabled: true },
];

describe('カードの形の選択肢 / I-44', () => {
  it('I-44 RadioCards は radio の束で、名前は label だけ。補足と終わりの語は説明になる', () => {
    render(<RadioCards options={SHIPPING} aria-label="配送の方法" name="shipping" data-testid="tiles" className="mine" />);
    const group = screen.getByRole('radiogroup', { name: '配送の方法' });
    expect(group).toHaveClass('g-tiles', 'mine');
    expect(group).toHaveAttribute('data-testid', 'tiles');
    expect(group).toHaveAttribute('data-variant', 'card');
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('name'))).toEqual(['shipping', 'shipping', 'shipping']);
    const standard = screen.getByRole('radio', { name: '標準配送' });
    expect(standard).toHaveAccessibleDescription('3〜5 日でお届け ¥500');
    expect(screen.getByRole('radio', { name: '店舗で受け取る' })).toHaveAccessibleDescription('無料');
    // 面の中の並びは、radio → 名前と補足 → 終わりの語 → 印
    expect([...(standard.parentElement?.children ?? [])].map((child) => child.getAttribute('class'))).toEqual([
      'g-tile-input',
      'g-tile-text',
      'g-tile-end',
      'g-tile-check',
    ]);
  });

  it('I-44 非制御の RadioCards は form の reset で初めの値に戻り、描き直しても reset の前の選択へ戻らない', async () => {
    const user = userEvent.setup();
    const form = (disabled: boolean): ReactNode => (
      <form data-testid="form">
        <RadioCards options={SHIPPING} aria-label="配送の方法" name="shipping" defaultValue="standard" disabled={disabled} />
        <button type="reset">戻す</button>
      </form>
    );
    const { rerender } = render(form(false));
    await user.click(screen.getByRole('radio', { name: 'お急ぎ便' }));
    await user.click(screen.getByRole('button', { name: '戻す' }));
    expect(screen.getByRole('radio', { name: '標準配送' })).toBeChecked();
    rerender(form(true));
    rerender(form(false));
    expect(screen.getByRole('radio', { name: '標準配送' })).toBeChecked();
    expect(new FormData(screen.getByTestId<HTMLFormElement>('form')).get('shipping')).toBe('standard');
  });

  it('I-44 押すと選び、onValueChange に値を渡す。value を渡すと利用側が持つ', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<RadioCards options={SHIPPING} defaultValue="standard" onValueChange={onValueChange} />);
    expect(screen.getByRole('radio', { name: '標準配送' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'お急ぎ便' }));
    expect(onValueChange).toHaveBeenLastCalledWith('express');
    expect(screen.getByRole('radio', { name: 'お急ぎ便' })).toBeChecked();
    // 名前の無い束は、役割を重ねない（Fieldset の legend が名前を持つ）
    expect(screen.queryByRole('radiogroup')).toBeNull();

    rerender(<RadioCards options={SHIPPING} value="standard" onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole('radio', { name: 'お急ぎ便' }));
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('radio', { name: '標準配送' })).toBeChecked();
  });

  it('I-44 選べない選択肢は disabled で、面に印を付ける。束ごとの disabled は全部に効く', () => {
    const { rerender } = render(<RadioCards options={SHIPPING} required />);
    const pickup = screen.getByRole('radio', { name: '店舗で受け取る' });
    expect(pickup).toBeDisabled();
    expect(pickup.parentElement).toHaveAttribute('data-disabled', '');
    expect(screen.getByRole('radio', { name: '標準配送' })).toBeRequired();
    expect(screen.getByRole('radio', { name: '標準配送' }).parentElement).not.toHaveAttribute('data-disabled');

    rerender(<RadioCards options={SHIPPING} disabled />);
    expect(screen.getAllByRole('radio').every((radio) => (radio as HTMLInputElement).disabled)).toBe(true);
  });

  it('I-44 chip は短い語を横に並べる形。色の見本は飾りで、色の名前は label が持つ', () => {
    render(
      <RadioCards
        variant="chip"
        aria-label="色"
        options={[
          { value: 'black', label: 'ブラック', swatch: '#1a1a1a' },
          { value: 'white', label: 'ホワイト', swatch: '#ffffff' },
        ]}
      />,
    );
    expect(screen.getByRole('radiogroup', { name: '色' })).toHaveAttribute('data-variant', 'chip');
    const black = screen.getByRole('radio', { name: 'ブラック' });
    const swatch = black.parentElement?.querySelector<HTMLElement>('.g-tile-swatch');
    expect(swatch).toHaveAttribute('aria-hidden', 'true');
    expect(swatch?.style.backgroundColor).toBe('rgb(26, 26, 26)');
    expect(black).not.toHaveAttribute('aria-describedby');
  });

  it('I-44 Modal.Fieldset の中では、legend が束の名前になり、エラーは束の説明になる', () => {
    render(
      <Modal.Fieldset label="サイズ" required requiredBadge={false} error="サイズを選んでください">
        <RadioCards variant="chip" options={[{ value: 's', label: 'S' }, { value: 'm', label: 'M' }]} />
      </Modal.Fieldset>,
    );
    const group = screen.getByRole('group', { name: 'サイズ' });
    expect(group).toHaveAccessibleDescription('サイズを選んでください');
    expect(group.querySelectorAll('input[type="radio"]')).toHaveLength(2);
  });

  it('I-44 CSS: radio を面いっぱいに重ね、フォーカスの輪は面に出す。選んだ面は、card は枠の太さと印、chip は地の反転で示す', () => {
    expect(css).toContain('.g-tile-input { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }');
    expect(css).toContain('.g-tile:has(> .g-tile-input:focus-visible) { outline: 2px solid var(--g-focus); outline-offset: 2px; }');
    expect(css).toContain('.g-tile:has(> .g-tile-input:checked) { border-color: var(--g-accent); box-shadow: inset 0 0 0 1px var(--g-accent); }');
    expect(css).toContain('.g-tile:has(> .g-tile-input:checked) > .g-tile-check { visibility: visible; }');
    // 印の場所は、選んでいない面にも取っておく（選んだときに中身が動かない）
    expect(css).toMatch(/\.g-tile-check \{[^}]*visibility: hidden; \}/);
    expect(css).toContain('.g-tiles[data-variant="chip"] > .g-tile:has(> .g-tile-input:checked) { background: var(--g-accent); box-shadow: none; color: var(--g-on-accent); }');
    expect(css).toContain('.g-tiles[data-variant="chip"] > .g-tile[data-disabled] .g-tile-label { text-decoration: line-through; }');
    expect(css).toMatch(/\.g-tile \{[^}]*min-block-size: var\(--g-tap\);/);
    expect(css).toContain('.g-fieldset[data-invalid] .g-tile:not(:has(> .g-tile-input:checked)) { border-color: var(--g-danger); }');
    expect(css).toMatch(/@media \(forced-colors: active\) \{[\s\S]*\.g-tiles\[data-variant="chip"\] > \.g-tile:has\(> \.g-tile-input:checked\) \{\s*forced-color-adjust: none;\s*background: Highlight;\s*color: HighlightText;/);
  });
});

/* -------------------------------------------------------------------------- */
/* ProductListPage / ProductDetailPage                                        */
/* -------------------------------------------------------------------------- */

function RouterLink({ href, children, ...rest }: SiteLinkProps): ReactNode {
  return (
    <a href={href} data-router="" {...rest}>
      {children}
    </a>
  );
}

function Site({ children }: { children: ReactNode }): ReactNode {
  return (
    <SiteProvider name="Atlas" links={{ home: '/' }} linkComponent={RouterLink} timeZone="Asia/Tokyo">
      {children}
    </SiteProvider>
  );
}

const renderInSite = (node: ReactNode) => render(<Site>{node}</Site>);

const PRODUCTS: ShopProduct[] = [
  {
    id: 'shirt',
    name: 'リネンのシャツ',
    href: '/products/shirt',
    image: { src: '/shirt.jpg', alt: '' },
    price: 8800,
    compareAt: 11000,
    meta: 'Atlas Wear',
    rating: { value: 4.2, count: 128 },
    badges: [{ label: 'セール', tone: 'error' }],
  },
  { id: 'cap', name: 'コットンの帽子', href: '/products/cap', image: { src: '/cap.jpg', alt: '' }, price: 3300, soldOut: true },
];

const FACETS: SearchFacet[] = [
  {
    id: 'color',
    label: '色',
    options: [
      { value: 'white', label: 'ホワイト', count: 12 },
      { value: 'navy', label: 'ネイビー', count: 8 },
    ],
  },
];

const SORTS = [
  { value: 'recommended', label: 'おすすめ順' },
  { value: 'price-asc', label: '価格の安い順' },
];

describe('商品の一覧 / P-47', () => {
  it('P-47 件数を role="status" で伝え、商品は名前のある一覧に、印・名前・評価・価格のカードで並べる（リンクはサイトのリンクで描く）', () => {
    renderInSite(
      <ProductListPage
        title="シャツ"
        breadcrumbs={[{ label: 'ホーム', href: '/' }, { label: 'シャツ' }]}
        products={PRODUCTS}
        total={128}
        query={{ facets: {}, sort: 'recommended', page: 1 }}
        onQueryChange={vi.fn()}
        priceNote="税込"
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'シャツ' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('128 件の商品');
    const list = screen.getByRole('list', { name: '商品' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);

    const shirt = within(list).getByRole('article', { name: 'リネンのシャツ' });
    const link = within(shirt).getByRole('link', { name: 'リネンのシャツ' });
    expect(link.parentElement?.tagName).toBe('H3');
    expect(link).toHaveAttribute('href', '/products/shirt');
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveClass('g-product-link');
    expect(within(shirt).getByText('セール').closest('.g-badge')).toHaveAttribute('data-tone', 'error');
    expect(within(shirt).getByRole('img', { name: '5段階中4.2（128件の評価）' })).toBeInTheDocument();
    expect(shirt.querySelector('.g-price')?.textContent).toBe(`現在の価格 ${yen(8800)}税込 通常価格 ${yen(11000)}`);
    expect(within(within(list).getByRole('article', { name: 'コットンの帽子' })).getByText('在庫なし').closest('.g-badge')).not.toBeNull();

    // 並び順と絞り込みは、渡さなければ出さない
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button', { name: /絞り込み/ })).toBeNull();
    expect(screen.queryByRole('region', { name: '絞り込み' })).toBeNull();
  });

  it('P-47 絞り込みか並び順を変えると 1 ページ目に戻して渡し、ページを送ると商品の見出しへフォーカスを移す', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    function Harness(): ReactNode {
      const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: 'recommended', page: 3 });
      return (
        <ProductListPage
          title="シャツ"
          products={PRODUCTS}
          total={40}
          pageCount={5}
          facets={FACETS}
          sortOptions={SORTS}
          query={query}
          onQueryChange={(next) => {
            onQueryChange(next);
            setQuery(next);
          }}
        />
      );
    }
    renderInSite(<Harness />);
    const facets = screen.getByRole('region', { name: '絞り込み' });
    await user.click(within(facets).getByRole('checkbox', { name: /ホワイト/ }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ facets: { color: ['white'] }, sort: 'recommended', page: 1 });

    await user.click(screen.getByRole('button', { name: '4ページ目' }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ facets: { color: ['white'] }, sort: 'recommended', page: 4 });
    expect(screen.getByRole('heading', { level: 2, name: '商品' })).toHaveFocus();

    const sort = screen.getByRole('combobox', { name: '並び順' });
    expect(sort).toHaveValue('recommended');
    await user.selectOptions(sort, 'price-asc');
    expect(onQueryChange).toHaveBeenLastCalledWith({ facets: { color: ['white'] }, sort: 'price-asc', page: 1 });
    // 並び順を変えても、フォーカスは欄のまま
    expect(sort).toHaveFocus();
  });

  it('P-47 商品が無い画面と、絞り込みに当てはまらない画面を分け、当てはまらないときは絞り込みを外す道を出す', async () => {
    const user = userEvent.setup();
    const { rerender } = renderInSite(<ProductListPage title="シャツ" products={[]} total={0} query={{ facets: {}, sort: '', page: 1 }} onQueryChange={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 3, name: 'まだ商品がありません' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '絞り込みを外す' })).toBeNull();
    expect(screen.queryByRole('list', { name: '商品' })).toBeNull();

    const onQueryChange = vi.fn();
    rerender(
      <Site>
        <ProductListPage title="シャツ" products={[]} total={0} facets={FACETS} query={{ facets: { color: ['navy'] }, sort: '', page: 1 }} onQueryChange={onQueryChange} />
      </Site>,
    );
    expect(screen.getByRole('heading', { level: 3, name: '条件に当てはまる商品はありません' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '絞り込みを外す' }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ facets: {}, sort: '', page: 1 });
    // 押したボタンは消えるので、商品の見出しへ移す
    expect(screen.getByRole('heading', { level: 2, name: '商品' })).toHaveFocus();
  });

  it('P-47 器が狭いときの絞り込みは面で開き、面の中でも件数を読み上げる。読み込み中は件数を空にして、商品の節を aria-busy にする', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    const page = (loading: boolean): ReactNode => (
      <ProductListPage
        title="シャツ"
        products={PRODUCTS}
        total={12}
        facets={FACETS}
        sortOptions={SORTS}
        query={{ facets: { color: ['white'] }, sort: 'recommended', page: 1 }}
        onQueryChange={onQueryChange}
        loading={loading}
      />
    );
    const { rerender } = renderInSite(page(false));
    const button = screen.getByRole('button', { name: '絞り込み（1）' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    await user.click(button);
    const dialog = screen.getByRole('dialog', { name: '絞り込み' });
    expect(within(dialog).getAllByRole('status').map((node) => node.textContent)).toContain('12 件の商品');
    await user.click(within(dialog).getByRole('checkbox', { name: /ネイビー/ }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ facets: { color: ['white', 'navy'] }, sort: 'recommended', page: 1 });
    await user.click(within(dialog).getByRole('button', { name: '12 件の結果を見る' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(button).toHaveFocus();

    expect(screen.getByRole('region', { name: '商品' })).not.toHaveAttribute('aria-busy');
    rerender(<Site>{page(true)}</Site>);
    expect(document.querySelector('.g-results-count')).toBeEmptyDOMElement();
    expect(screen.getByRole('region', { name: '商品' })).toHaveAttribute('aria-busy', 'true');
  });

  it('P-47 絞り込みの件数は、文言の言語の桁の区切りで書く（実行する環境の言語に頼らない）', () => {
    // ブラウザの言語がドイツ語のときを真似る: 言語を渡さない toLocaleString は「12.345」と書く
    vi.spyOn(Number.prototype, 'toLocaleString').mockImplementation(function (this: number, locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
      return new Intl.NumberFormat(locales ?? 'de-DE', options).format(this);
    });
    const facets: SearchFacet[] = [{ id: 'color', label: '色', options: [{ value: 'navy', label: 'ネイビー', count: 12345 }] }];
    renderInSite(<ProductListPage title="シャツ" products={PRODUCTS} total={12345} facets={facets} query={{ facets: {}, sort: '', page: 1 }} onQueryChange={vi.fn()} />);
    expect(document.querySelector('.g-results-count')).toHaveTextContent('12,345 件の商品');
    // サーバーとブラウザで言語が違っても、同じ文字になる（hydration で食い違わない）
    expect(document.querySelector('.g-results-facet-count')?.textContent).toBe('12,345');
  });

  it('P-47 面の中の「絞り込みを外す」を押したら、消えるボタンに置き去りにせず、面の中の最初の選択肢へフォーカスを移す', async () => {
    const user = userEvent.setup();
    function Harness(): ReactNode {
      const [query, setQuery] = useState<ProductListQuery>({ facets: { color: ['navy'] }, sort: '', page: 1 });
      return <ProductListPage title="シャツ" products={PRODUCTS} total={8} facets={FACETS} query={query} onQueryChange={setQuery} />;
    }
    renderInSite(<Harness />);
    await user.click(screen.getByRole('button', { name: '絞り込み（1）' }));
    const dialog = screen.getByRole('dialog', { name: '絞り込み' });
    await user.click(within(dialog).getByRole('button', { name: '絞り込みを外す' }));
    expect(within(dialog).queryByRole('button', { name: '絞り込みを外す' })).toBeNull();
    const first = within(dialog).getByRole('checkbox', { name: /ホワイト/ });
    expect(first).toHaveFocus();
    expect(within(dialog).getByRole('checkbox', { name: /ネイビー/ })).not.toBeChecked();
  });

  it('P-47 利用側が受けなかったページ送りのあとで絞り込みを変えても、商品の見出しへフォーカスを奪わない', async () => {
    const user = userEvent.setup();
    function Harness(): ReactNode {
      const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: '', page: 2 });
      return (
        <ProductListPage
          title="シャツ"
          products={PRODUCTS}
          total={30}
          pageCount={3}
          facets={FACETS}
          query={query}
          // 3 ページ目は受けない（最後のページが無くなった、など）
          onQueryChange={(next) => {
            if (next.page !== 3) setQuery(next);
          }}
        />
      );
    }
    renderInSite(<Harness />);
    await user.click(screen.getByRole('button', { name: '3ページ目' }));
    expect(screen.getByRole('button', { name: '2ページ目' })).toHaveAttribute('aria-current', 'page');
    // 絞り込みで 1 ページ目に戻っても、送ろうとした 3 ページ目ではないので、フォーカスは選択肢のまま
    const box = within(screen.getByRole('region', { name: '絞り込み' })).getByRole('checkbox', { name: /ホワイト/ });
    await user.click(box);
    expect(screen.getByRole('button', { name: '1ページ目' })).toHaveAttribute('aria-current', 'page');
    expect(box).toHaveFocus();
    // 受け取られたページ送りでは、これまでどおり見出しへ移る
    await user.click(screen.getByRole('button', { name: '2ページ目' }));
    expect(screen.getByRole('heading', { level: 2, name: '商品' })).toHaveFocus();
  });
});

const IMAGES = [
  { src: '/shirt-front.jpg', alt: '白いシャツの正面' },
  { src: '/shirt-back.jpg', alt: '白いシャツの背中' },
  { src: '/shirt-collar.jpg', alt: '襟の拡大' },
];

const OPTIONS: ProductOptionGroup[] = [
  {
    id: 'color',
    label: '色',
    options: [
      { value: 'white', label: 'ホワイト', swatch: '#ffffff' },
      { value: 'navy', label: 'ネイビー', swatch: '#1f2a44' },
    ],
  },
  {
    id: 'size',
    label: 'サイズ',
    options: [
      { value: 's', label: 'S', disabled: true },
      { value: 'm', label: 'M' },
      { value: 'l', label: 'L' },
    ],
  },
];

const detail = (props: Partial<ProductDetailPageProps> = {}): ReactNode => (
  <ProductDetailPage name="リネンのシャツ" images={IMAGES} price={8800} onAddToCart={vi.fn()} {...props} />
);

describe('商品の詳細 / P-48', () => {
  it('P-48 並びは 写真 → 名前（h1）→ 評価 → 価格 → 買うための欄。大きい写真は押すとビューアが開き、サムネイルで替えられる', async () => {
    const user = userEvent.setup();
    renderInSite(
      detail({
        breadcrumbs: [{ label: 'ホーム', href: '/' }, { label: 'シャツ', href: '/shirts' }, { label: 'リネンのシャツ' }],
        meta: 'Atlas Wear',
        rating: { value: 4.2, count: 128 },
        compareAt: 11000,
        priceNote: '税込',
        options: OPTIONS,
        stock: 'in',
        reviews: [],
      }),
    );
    const root = document.querySelector('.g-shop-item');
    expect([...(root?.children ?? [])].slice(0, 2).map((child) => child.className)).toEqual(['g-breadcrumbs', 'g-shop-layout']);
    expect([...(root?.querySelector('.g-shop-layout')?.children ?? [])].map((child) => child.className)).toEqual(['g-shop-gallery', 'g-shop-info']);
    expect([...(root?.querySelector('.g-shop-info')?.children ?? [])].map((child) => child.className)).toEqual([
      'g-shop-meta',
      'g-shop-name',
      'g-shop-rating',
      'g-shop-price',
      'g-shop-buy',
    ]);
    expect(screen.getByRole('heading', { level: 1, name: 'リネンのシャツ' })).toBeInTheDocument();
    expect(root?.querySelector('.g-shop-price')?.textContent).toBe(`現在の価格 ${yen(8800)}税込 通常価格 ${yen(11000)}`);
    // 評価の横のリンクは、同じページのレビューの節の見出しへ移る
    const toReviews = screen.getByRole('link', { name: 'レビューを見る' });
    const reviewsHeading = screen.getByRole('heading', { level: 2, name: 'レビュー' });
    expect(document.getElementById((toReviews.getAttribute('href') ?? '').slice(1))).toBe(reviewsHeading);
    // ハッシュでページを切り替えるアプリ（#/…）では、アドレスを書き換えずに、見出しへフォーカスを移す
    window.location.hash = '#/products/shirt';
    Element.prototype.scrollIntoView = vi.fn();
    await user.click(toReviews);
    expect(reviewsHeading).toHaveFocus();
    expect(window.location.hash).toBe('#/products/shirt');
    window.location.hash = '';

    const gallery = screen.getByRole('group', { name: '商品の写真' });
    const photo = within(gallery).getByRole('button', { name: '白いシャツの正面 拡大して見る' });
    expect(photo).toHaveAttribute('aria-haspopup', 'dialog');
    const thumbs = within(gallery).getByRole('list', { name: '写真の一覧' });
    expect(within(thumbs).getAllByRole('button').map((button) => button.getAttribute('aria-current'))).toEqual(['true', null, null]);
    await user.click(within(thumbs).getByRole('button', { name: '写真 2 白いシャツの背中' }));
    expect(within(thumbs).getAllByRole('button').map((button) => button.getAttribute('aria-current'))).toEqual([null, 'true', null]);
    expect(photo).toHaveAccessibleName('白いシャツの背中 拡大して見る');

    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(photo);
    const viewer = screen.getByRole('dialog', { name: '商品の写真' });
    // 見ていた写真から始まる
    expect(within(viewer).getByRole('group', { name: '3件中2件目' })).toBeInTheDocument();
  });

  it('P-48 写真の組が替わると 1 枚目から見せる（同じ組を作り直しただけなら、見ていた写真のまま）。1 枚だけならサムネイルを出さない', async () => {
    const user = userEvent.setup();
    const { rerender } = renderInSite(detail());
    await user.click(screen.getByRole('button', { name: '写真 3 襟の拡大' }));
    rerender(<Site>{detail({ images: IMAGES.map((image) => ({ ...image })) })}</Site>);
    expect(screen.getByRole('button', { name: '襟の拡大 拡大して見る' })).toBeInTheDocument();

    const navy = [
      { src: '/navy-front.jpg', alt: '紺のシャツの正面' },
      { src: '/navy-back.jpg', alt: '紺のシャツの背中' },
    ];
    rerender(<Site>{detail({ images: navy })}</Site>);
    expect(screen.getByRole('button', { name: '紺のシャツの正面 拡大して見る' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '写真 1 紺のシャツの正面' })).toHaveAttribute('aria-current', 'true');

    rerender(<Site>{detail({ images: navy.slice(0, 1) })}</Site>);
    expect(screen.getByRole('button', { name: '紺のシャツの正面 拡大して見る' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: '写真の一覧' })).toBeNull();
  });

  it('P-48 選ばずに送ると、束ごとにエラーを出して、選んでいない最初の束の radio へフォーカスを移す（カートには入れない）', async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn();
    const onOptionsChange = vi.fn();
    renderInSite(detail({ options: OPTIONS, onAddToCart, onOptionsChange }));
    const color = screen.getByRole('group', { name: '色' });
    const size = screen.getByRole('group', { name: 'サイズ' });
    expect(color).not.toHaveAttribute('data-invalid');
    expect(within(size).getByRole('radio', { name: 'S' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'カートに入れる' }));
    expect(onAddToCart).not.toHaveBeenCalled();
    expect(color).toHaveAccessibleDescription('色を選んでください');
    expect(size).toHaveAccessibleDescription('サイズを選んでください');
    expect(within(color).getByRole('radio', { name: 'ホワイト' })).toHaveFocus();

    // 選ぶと、その束のエラーは消える。もう一度送ると、残った束の、選べる最初の radio へ移る
    await user.click(within(color).getByRole('radio', { name: 'ネイビー' }));
    expect(onOptionsChange).toHaveBeenLastCalledWith({ color: 'navy' });
    expect(color).not.toHaveAttribute('data-invalid');
    expect(size).toHaveAttribute('data-invalid');
    await user.click(screen.getByRole('button', { name: 'カートに入れる' }));
    expect(onAddToCart).not.toHaveBeenCalled();
    expect(within(size).getByRole('radio', { name: 'M' })).toHaveFocus();
  });

  it('P-48 選んだあとで選べなくなった選択肢は、選んでいないものとして扱い、選び直してもらう。選べる組み合わせへ戻すと、前に選んだものが戻る', async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn();
    // ネイビーには L が無い店。色を受けて、選べない選択肢を渡し直す
    function Shirt(): ReactNode {
      const [color, setColor] = useState<string | undefined>(undefined);
      const options = OPTIONS.map((group) =>
        group.id === 'size' ? { ...group, options: group.options.map((option) => (option.value === 'l' ? { ...option, disabled: color === 'navy' } : option)) } : group,
      );
      return detail({ options, onAddToCart, onOptionsChange: (values) => setColor(values.color) });
    }
    renderInSite(<Shirt />);
    const size = screen.getByRole('group', { name: 'サイズ' });
    await user.click(screen.getByRole('radio', { name: 'ホワイト' }));
    await user.click(within(size).getByRole('radio', { name: 'L' }));
    expect(within(size).getByRole('radio', { name: 'L' })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: 'ネイビー' }));
    expect(within(size).getByRole('radio', { name: 'L' })).toBeDisabled();
    expect(within(size).getAllByRole('radio').filter((radio) => (radio as HTMLInputElement).checked)).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'カートに入れる' }));
    expect(onAddToCart).not.toHaveBeenCalled();
    expect(size).toHaveAccessibleDescription('サイズを選んでください');
    expect(within(size).getByRole('radio', { name: 'M' })).toHaveFocus();

    // 選べる色へ戻すと、前に選んだサイズが戻り、エラーも消える
    await user.click(screen.getByRole('radio', { name: 'ホワイト' }));
    expect(within(size).getByRole('radio', { name: 'L' })).toBeChecked();
    expect(size).not.toHaveAttribute('data-invalid');

    await user.click(screen.getByRole('radio', { name: 'ネイビー' }));
    await user.click(within(size).getByRole('radio', { name: 'M' }));
    await user.click(screen.getByRole('button', { name: 'カートに入れる' }));
    expect(onAddToCart).toHaveBeenLastCalledWith({ options: { color: 'navy', size: 'm' }, quantity: 1 });
  });

  it('P-48 ボタンの下の注記（children）は、買うための欄のすぐ後ろに、控えめな文字で置く。渡さなければ器も置かない', () => {
    const { unmount } = renderInSite(detail({ children: '5,000 円以上のご注文は送料無料。' }));
    const info = document.querySelector('.g-shop-info');
    expect([...(info?.children ?? [])].map((child) => child.className)).toEqual(['g-shop-name', 'g-shop-price', 'g-shop-buy', 'g-shop-note']);
    expect(info?.querySelector('.g-shop-note')).toHaveTextContent('5,000 円以上のご注文は送料無料。');
    expect(templatesCss).toContain(':is(.g-shop-meta, .g-shop-empty, .g-shop-review-meta, .g-shop-note) { margin: 0; color: var(--g-fg-muted); font-size: 0.875rem; }');
    unmount();

    renderInSite(detail());
    expect(document.querySelector('.g-shop-note')).toBeNull();
  });

  it('P-48 カートに入れると、選んだものと数量を渡し、知らせ（role="status"）とカートへのリンクを出す。失敗は role="alert" で伝える', async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce({ error: '在庫が足りません' });
    renderInSite(detail({ options: OPTIONS, defaultOptions: { color: 'navy', size: 'm' }, onAddToCart, cartHref: '/cart', maxQuantity: 5 }));
    expect(screen.getByRole('radio', { name: 'ネイビー' })).toBeChecked();
    const quantity = screen.getByRole('spinbutton', { name: '数量' });
    expect(quantity).toHaveValue(1);
    expect(quantity).toHaveAttribute('max', '5');
    await user.click(screen.getByRole('button', { name: '増やす' }));

    await user.click(screen.getByRole('button', { name: 'カートに入れる' }));
    expect(onAddToCart).toHaveBeenLastCalledWith({ options: { color: 'navy', size: 'm' }, quantity: 2 });
    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent('リネンのシャツ をカートに入れました');
    const cart = within(status).getByRole('link', { name: 'カートを見る' });
    expect(cart).toHaveAttribute('href', '/cart');
    expect(cart).toHaveAttribute('data-router');

    // 数量を空にして送ると、1 つとして入れる
    await user.clear(quantity);
    await user.click(screen.getByRole('button', { name: 'カートに入れる' }));
    expect(onAddToCart).toHaveBeenLastCalledWith({ options: { color: 'navy', size: 'm' }, quantity: 1 });
    expect(await screen.findByRole('alert')).toHaveTextContent('在庫が足りません');
    expect(quantity).toHaveValue(1);
  });

  it('P-48 数量は、送るときに 1 から上限までの整数に収める（0・負・小数・上限を越えた数を、そのまま渡さない）', async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn();
    const { rerender } = renderInSite(detail({ onAddToCart, maxQuantity: 3 }));
    const quantity = screen.getByRole('spinbutton', { name: '数量' });
    // Enter で送ると、欄を離れない（欄が端へ戻す前に送られる）
    const send = async (typed: string): Promise<unknown> => {
      await user.clear(quantity);
      await user.type(quantity, `${typed}{Enter}`);
      return (onAddToCart.mock.lastCall as [{ quantity: number }] | undefined)?.[0].quantity;
    };
    expect(await send('0')).toBe(1);
    expect(quantity).toHaveValue(1);
    expect(await send('-2')).toBe(1);
    expect(await send('99')).toBe(3);
    expect(quantity).toHaveValue(3);
    expect(await send('1.5')).toBe(2);
    expect(onAddToCart).toHaveBeenCalledTimes(4);

    // 欄を離れたあとで上限が下がっても（色を替えたら、在庫が少ない）、古い数のままは送らない
    await user.clear(quantity);
    await user.type(quantity, '3');
    await user.tab();
    rerender(<Site>{detail({ onAddToCart, maxQuantity: 2 })}</Site>);
    fireEvent.submit(quantity.closest('form') as HTMLFormElement);
    await vi.waitFor(() => expect(onAddToCart).toHaveBeenCalledTimes(5));
    expect(onAddToCart).toHaveBeenLastCalledWith({ options: {}, quantity: 2 });
  });

  it('P-48 在庫が無い間は、ボタンを disabled にせず aria-disabled にして、理由（在庫なし）を説明に結ぶ。押しても Enter でも送らない', async () => {
    const user = userEvent.setup();
    const onAddToCart = vi.fn();
    const { rerender } = renderInSite(detail({ stock: 'out', onAddToCart }));
    const button = screen.getByRole('button', { name: 'カートに入れる' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveAccessibleDescription('在庫なし');
    await user.click(button);
    await user.type(screen.getByRole('spinbutton', { name: '数量' }), '{Enter}');
    expect(onAddToCart).not.toHaveBeenCalled();

    rerender(<Site>{detail({ stock: 'low', onAddToCart })}</Site>);
    expect(screen.getByText('残りわずか').closest('.g-badge')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'カートに入れる' })).not.toHaveAttribute('aria-disabled');
    await user.type(screen.getByRole('spinbutton', { name: '数量' }), '{Enter}');
    expect(onAddToCart).toHaveBeenCalledTimes(1);
  });

  it('P-48 説明・仕様・レビュー・関連する商品は、渡したものだけ節にする。レビューは評価・題・書いた人・日付（time）を並べる', () => {
    const { unmount } = renderInSite(detail());
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
    expect(screen.queryByRole('link', { name: 'レビューを見る' })).toBeNull();
    unmount();

    renderInSite(
      detail({
        description: '洗うほどやわらかくなる、麻のシャツです。',
        specs: [{ term: '素材', details: 'リネン 100%' }],
        rating: { value: 4, count: 2 },
        reviews: [
          { id: 'r1', author: 'さとう', rating: 5, date: '2026-11-03', title: '着心地がいい', body: '軽くて涼しい。\n洗濯にも強い。' },
          { id: 'r2', author: 'たなか', rating: 3, date: '2026-10-20', body: '少し大きめ。' },
        ],
        reviewsHref: '/products/shirt/reviews',
        related: PRODUCTS,
      }),
    );
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['商品の説明', '仕様', 'レビュー', '関連する商品']);
    expect(screen.getByRole('region', { name: '商品の説明' })).toHaveTextContent('洗うほどやわらかくなる、麻のシャツです。');
    expect(within(screen.getByRole('region', { name: '仕様' })).getByText('素材').closest('dt')).not.toBeNull();

    const reviews = screen.getByRole('region', { name: 'レビュー' });
    expect(within(reviews).getByText('2 件のレビュー')).toBeInTheDocument();
    const items = within(reviews).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    const first = items[0] as HTMLElement;
    expect(within(first).getByRole('img', { name: '5段階中5' })).toBeInTheDocument();
    expect(within(first).getByRole('heading', { level: 3, name: '着心地がいい' })).toBeInTheDocument();
    expect(within(first).getByText('さとう')).toBeInTheDocument();
    expect(first.querySelector('time')).toHaveAttribute('datetime', '2026-11-03');
    expect(first.querySelector('time')).toHaveTextContent('2026年11月3日');
    expect(first.querySelector('.g-shop-review-body')?.textContent).toBe('軽くて涼しい。\n洗濯にも強い。');
    // 本文も文節で折る（書いた人の改行は、CSS の pre-line がそのまま見せる）
    expect(first.querySelector('.g-shop-review-body > .g-phrase')).not.toBeNull();
    expect(within(items[1] as HTMLElement).queryByRole('heading')).toBeNull();
    const all = within(reviews).getByRole('link', { name: 'すべてのレビューを見る' });
    expect(all).toHaveAttribute('href', '/products/shirt/reviews');
    expect(all).toHaveAttribute('data-router');

    const related = screen.getByRole('list', { name: '関連する商品' });
    expect(within(related).getAllByRole('article')).toHaveLength(2);
    expect(within(related).getByRole('link', { name: 'コットンの帽子' })).toHaveAttribute('data-router');
  });

  it('P-48 レビューがまだ無ければ、節の中でそう伝える', () => {
    renderInSite(detail({ reviews: [] }));
    const reviews = screen.getByRole('region', { name: 'レビュー' });
    expect(reviews).toHaveTextContent('まだレビューはありません。');
    expect(within(reviews).queryByRole('list')).toBeNull();
  });
});

describe('商品を見せるページ / P-47・P-48', () => {
  it('P-47・P-48 のテンプレートは data-* と className を外側の要素へ渡す', () => {
    renderInSite(
      <>
        <ProductListPage title="シャツ" products={PRODUCTS} total={2} query={{ facets: {}, sort: '', page: 1 }} onQueryChange={vi.fn()} data-testid="list" className="mine" />
        {detail({ 'data-testid': 'detail', className: 'mine' })}
      </>,
    );
    expect(screen.getByTestId('list')).toHaveClass('g-results', 'g-shop-list', 'mine');
    expect(screen.getByTestId('detail')).toHaveClass('g-shop-item', 'mine');
  });

  it('P-47・P-48 CSS: 詳細は器が 760px 以上で写真と買うための欄を横に並べる。いまの写真は枠で示し、強制カラーでも見分けられる', () => {
    expect(templatesCss).toMatch(/\.g-import, \.g-shop-item[^)]*\) \{\s*container-type: inline-size;/);
    expect(templatesCss).toContain('.g-shop-layout { display: grid; gap: 24px; min-inline-size: 0; }');
    expect(templatesCss).toMatch(/@container \(min-width: 760px\) \{\s*\.g-shop-layout \{ grid-template-columns: minmax\(0, 1\.1fr\) minmax\(0, 1fr\); align-items: start; gap: 40px; \}/);
    expect(templatesCss).toContain('.g-shop-thumb[aria-current="true"] { border-color: var(--g-accent); }');
    expect(templatesCss).toMatch(/@media \(forced-colors: active\) \{[\s\S]*\.g-shop-thumb \{ border-color: Canvas; \}\s*\.g-shop-thumb\[aria-current="true"\] \{ border-color: Highlight; \}/);
    expect(templatesCss).toContain(':is(.g-shop-photo, .g-shop-thumb):focus-visible { outline: 2px solid var(--g-focus); outline-offset: 2px; }');
    expect(templatesCss).toContain('.g-shop-bar > .g-results-count { margin-inline-end: auto; }');
    expect(templatesCss).toContain('.g-shop-review-body { max-inline-size: 44rem; margin: 0; line-height: 1.8; white-space: pre-line; overflow-wrap: anywhere; }');
  });
});
