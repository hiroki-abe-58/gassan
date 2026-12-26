/**
 * 買うためのページ（P-49 カート・P-50 注文の手続き・P-51 注文の詳細）。
 *
 * jsdom はレイアウトを持たない（右の列・行の並び・一覧の幅での切り替えは測れない）。ここでは、見出しの並び・
 * 金額の計算・数量とクーポンの頼み方・直す所のまとめとフォーカス・渡す値を見る。形は CSS の文字列と、
 * ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  Banner,
  Button,
  CartPage,
  CheckoutPage,
  OrderDetailPage,
  OrderReviewPage,
  SiteProvider,
  type CartLine,
  type CartPageProps,
  type CheckoutMethod,
  type CheckoutPageProps,
  type CheckoutValues,
  type OrderDetailPageProps,
  type OrderItem,
  type SiteLinkProps,
  type SubmitResult,
} from '../src';

const templatesCss = readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const stylesCss = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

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

/** 金額の欄の、項目の名前と金額の表。 */
const amounts = (): Record<string, string> =>
  Object.fromEntries([...document.querySelectorAll('.g-order-amounts > div')].map((row) => [row.querySelector('dt')?.textContent ?? '', row.querySelector('dd')?.textContent ?? '']));

/* -------------------------------------------------------------------------- */
/* CartPage                                                                   */
/* -------------------------------------------------------------------------- */

const LINES: CartLine[] = [
  { id: 'shirt', name: 'リネンのシャツ', href: '/products/shirt', image: { src: '/shirt.jpg', alt: '' }, options: 'ネイビー・M', price: 8800, quantity: 2, maxQuantity: 5 },
  { id: 'mug', name: '磁器のマグ', price: 1980, quantity: 1, note: '残り 2 点' },
];

type Change = (id: string, quantity: number) => SubmitResult | Promise<SubmitResult>;
type Remove = (id: string) => SubmitResult | Promise<SubmitResult>;

/** カートの持ち主。頼まれたら（失敗でなければ）中身を書き換えて、渡し直す。 */
function Cart({ initial = LINES, change, remove, ...rest }: Partial<CartPageProps> & { initial?: CartLine[]; change?: Change; remove?: Remove }): ReactNode {
  const [lines, setLines] = useState(initial);
  return (
    <CartPage
      lines={lines}
      checkoutHref="/checkout"
      onQuantityChange={async (id, quantity) => {
        const result = await change?.(id, quantity);
        if (result?.error) return result;
        setLines((before) => before.map((line) => (line.id === id ? { ...line, quantity } : line)));
        return undefined;
      }}
      onRemove={async (id) => {
        const result = await remove?.(id);
        if (result?.error) return result;
        setLines((before) => before.filter((line) => line.id !== id));
        return undefined;
      }}
      {...rest}
    />
  );
}

const lineOf = (name: string): HTMLElement => screen.getByText(name).closest('li') as HTMLElement;
const quantityOf = (name: string): HTMLElement => screen.getByRole('spinbutton', { name: `${name} の数量` });

describe('カート / P-49', () => {
  it('P-49 カートは、商品の一覧（名前のリンク・選んだもの・単価・数量・金額）と、金額の面（小計・送料・割引・合計）を並べ、手続きへのリンクを置く', () => {
    renderInSite(
      <Cart shippingFee={0} discounts={[{ label: '会員の割引', amount: 500 }]} continueHref="/products">
        5,000 円以上で送料が無料になります。
      </Cart>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'カート' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['カートの商品（3 点）', 'お支払い金額']);

    const items = screen.getByRole('region', { name: 'カートの商品（3 点）' });
    expect(within(items).getAllByRole('listitem')).toHaveLength(2);
    const shirt = lineOf('リネンのシャツ');
    const link = within(shirt).getByRole('link', { name: 'リネンのシャツ' });
    expect(link).toHaveAttribute('href', '/products/shirt');
    expect(link).toHaveAttribute('data-router');
    expect(shirt).toHaveTextContent('ネイビー・M');
    expect(shirt).toHaveTextContent('単価 ￥8,800');
    expect(shirt.querySelector('.g-cart-amount')).toHaveTextContent('金額（税込） ￥17,600');
    expect(shirt.querySelector('img')).toHaveAttribute('src', '/shirt.jpg');
    const quantity = quantityOf('リネンのシャツ ネイビー・M');
    expect(quantity).toHaveValue(2);
    expect(quantity).toHaveAttribute('min', '1');
    expect(quantity).toHaveAttribute('max', '5');
    // 絵とリンクの無い行は、名前だけを書く。行の知らせも添える
    const mug = lineOf('磁器のマグ');
    expect(within(mug).queryByRole('link')).toBeNull();
    expect(mug.querySelector('img')).toBeNull();
    expect(mug).toHaveTextContent('残り 2 点');
    // 見える文は「削除」で、名前には商品も入れる
    const remove = within(mug).getByRole('button', { name: '磁器のマグ をカートから削除' });
    expect(remove).toHaveTextContent('削除');

    expect(amounts()).toEqual({ 小計: '￥19,580', 送料: '無料', 会員の割引: '-￥500', '合計（税込）': '￥19,080' });
    const checkout = screen.getByRole('link', { name: '注文の手続きへ進む' });
    expect(checkout).toHaveAttribute('href', '/checkout');
    expect(checkout).toHaveAttribute('data-variant', 'primary');
    expect(checkout).toHaveAttribute('data-router');
    expect(checkout.parentElement).toHaveTextContent('5,000 円以上で送料が無料になります。');
    expect(screen.getByRole('link', { name: '買い物を続ける' })).toHaveAttribute('href', '/products');
    // クーポンを渡さなければ、欄を出さない
    expect(screen.queryByRole('textbox', { name: 'クーポンコード' })).toBeNull();
  });

  it('P-49 送料を渡さなければ「注文の手続きで決まります」と書き、合計に入れない', () => {
    renderInSite(<Cart />);
    expect(amounts()).toEqual({ 小計: '￥19,580', 送料: '注文の手続きで決まります', '合計（税込）': '￥19,580' });
    // 金額ではなく文なので、折り返せる（1 行に固定するのは、金額だけ）
    expect(document.querySelector('.g-order-amounts dd.g-order-amount-note')).toHaveTextContent('注文の手続きで決まります');
    expect(templatesCss).toContain('.g-order-amounts dd:not(.g-order-amount-note) { font-variant-numeric: tabular-nums; white-space: nowrap; }');
  });

  it('P-49 0 円の割引には、引く向きの印を付けない（「-￥0」と書かない）', () => {
    renderInSite(<Cart shippingFee={0} discounts={[{ label: 'ポイント利用', amount: 0 }]} />);
    expect(amounts()).toEqual({ 小計: '￥19,580', 送料: '無料', ポイント利用: '￥0', '合計（税込）': '￥19,580' });
  });

  it('P-49 数量を変えると、行の id と数を渡し、済んだら見えない知らせで読み上げる。金額は、渡された lines から書く', async () => {
    const user = userEvent.setup();
    const change = vi.fn<Change>();
    renderInSite(<Cart change={change} />);
    await user.click(within(lineOf('リネンのシャツ')).getByRole('button', { name: '増やす' }));
    expect(change).toHaveBeenLastCalledWith('shirt', 3);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('リネンのシャツ ネイビー・M の数量を 3 にしました'));
    expect(screen.getByRole('status')).toHaveClass('g-sr-only');
    expect(quantityOf('リネンのシャツ ネイビー・M')).toHaveValue(3);
    expect(lineOf('リネンのシャツ').querySelector('.g-cart-amount')).toHaveTextContent('￥26,400');
    expect(screen.getByRole('heading', { level: 2, name: 'カートの商品（4 点）' })).toBeInTheDocument();
    expect(amounts().小計).toBe('￥28,380');

    // 欄に打っても同じ
    const mug = quantityOf('磁器のマグ');
    await user.clear(mug);
    await user.type(mug, '4');
    expect(change).toHaveBeenLastCalledWith('mug', 4);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('磁器のマグ の数量を 4 にしました'));
    expect(change).toHaveBeenCalledTimes(2);
  });

  it('P-49 打ちかけの空欄や上限を超えた数は頼まず、欄を離れると渡された数（範囲の外なら端）に戻す', async () => {
    const user = userEvent.setup();
    const change = vi.fn<Change>();
    renderInSite(<Cart change={change} />);
    const quantity = quantityOf('リネンのシャツ ネイビー・M');
    await user.clear(quantity);
    expect(quantity).toHaveValue(null);
    // − と + へ移る間は、離れたことにしない（空欄のまま）。数量の欄の外（削除）へ移ると戻す
    await user.tab();
    expect(within(lineOf('リネンのシャツ')).getByRole('button', { name: 'リネンのシャツ ネイビー・M をカートから削除' })).toHaveFocus();
    expect(quantity).toHaveValue(2);
    expect(change).not.toHaveBeenCalled();

    // 上限（5）を超えた数は、打っている間は頼まない。離れると欄が上限へ戻し、その数を頼む
    await user.clear(quantity);
    await user.type(quantity, '9');
    expect(quantity).toHaveValue(9);
    expect(change).not.toHaveBeenCalled();
    await user.tab();
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenLastCalledWith('shirt', 5);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('リネンのシャツ ネイビー・M の数量を 5 にしました'));
    expect(quantity).toHaveValue(5);
  });

  it('P-49 続けて押したときは、最後に頼んだ数の結果だけを受け取る（先に頼んだ分の結果で、欄を戻さない）', async () => {
    const user = userEvent.setup();
    const settle: (() => void)[] = [];
    const change = vi.fn<Change>(() => new Promise<void>((done) => settle.push(done)));
    renderInSite(<Cart change={change} />);
    const more = within(lineOf('リネンのシャツ')).getByRole('button', { name: '増やす' });
    await user.click(more);
    await user.click(more);
    expect(change.mock.calls).toEqual([
      ['shirt', 3],
      ['shirt', 4],
    ]);
    const quantity = quantityOf('リネンのシャツ ネイビー・M');
    expect(quantity).toHaveValue(4);

    // 先に頼んだ 3 の結果が届いても、欄は 4 のまま（金額は、渡された 3 点で書く）。知らせも出さない
    await act(async () => {
      settle[0]?.();
      await Promise.resolve();
    });
    await waitFor(() => expect(lineOf('リネンのシャツ').querySelector('.g-cart-amount')).toHaveTextContent('￥26,400'));
    expect(quantity).toHaveValue(4);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    await act(async () => {
      settle[1]?.();
      await Promise.resolve();
    });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('リネンのシャツ ネイビー・M の数量を 4 にしました'));
    expect(quantity).toHaveValue(4);
    expect(lineOf('リネンのシャツ').querySelector('.g-cart-amount')).toHaveTextContent('￥35,200');
  });

  it('P-49 数量の変更に失敗したら、その行に理由を出し（role="alert"）、欄を渡された数に戻す。次に成功したら消す', async () => {
    const user = userEvent.setup();
    const change = vi.fn<Change>().mockResolvedValueOnce({ error: '在庫が足りません' }).mockRejectedValueOnce(new Error('boom')).mockResolvedValue(undefined);
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderInSite(<Cart change={change} />);
    const line = lineOf('リネンのシャツ');
    await user.click(within(line).getByRole('button', { name: '増やす' }));
    const alert = await within(line).findByRole('alert');
    expect(alert).toHaveTextContent('在庫が足りません');
    expect(quantityOf('リネンのシャツ ネイビー・M')).toHaveValue(2);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    // 投げられたら、例外の文は見せずに既定の文を出す
    await user.click(within(line).getByRole('button', { name: '増やす' }));
    await waitFor(() => expect(within(line).getByRole('alert')).toHaveTextContent('送信できませんでした。時間をおいて、もう一度お試しください。'));
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
    await user.click(within(line).getByRole('button', { name: '増やす' }));
    await waitFor(() => expect(within(line).queryByRole('alert')).toBeNull());
    expect(quantityOf('リネンのシャツ ネイビー・M')).toHaveValue(3);
  });

  it('P-49 行を消すと、見えない知らせで読み上げ、一覧の見出しへフォーカスを移す。最後の 1 つを消したら、商品が無いことの知らせへ移す', async () => {
    const user = userEvent.setup();
    const remove = vi.fn<Remove>();
    renderInSite(<Cart remove={remove} continueHref="/products" />);
    await user.click(screen.getByRole('button', { name: 'リネンのシャツ ネイビー・M をカートから削除' }));
    expect(remove).toHaveBeenLastCalledWith('shirt');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('リネンのシャツ ネイビー・M をカートから削除しました'));
    expect(screen.queryByText('リネンのシャツ')).toBeNull();
    const heading = screen.getByRole('heading', { level: 2, name: 'カートの商品（1 点）' });
    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute('tabindex', '-1');

    await user.click(screen.getByRole('button', { name: '磁器のマグ をカートから削除' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('磁器のマグ をカートから削除しました'));
    const empty = document.querySelector('.g-cart-empty') as HTMLElement;
    expect(empty).toHaveFocus();
    expect(within(empty).getByRole('heading', { level: 2, name: 'カートに商品はありません' })).toBeInTheDocument();
  });

  it('P-49 行を消すのに失敗したら、行は残して理由を出し、フォーカスは動かさない', async () => {
    const user = userEvent.setup();
    renderInSite(<Cart remove={() => ({ error: 'いまは削除できません' })} />);
    const button = screen.getByRole('button', { name: '磁器のマグ をカートから削除' });
    await user.click(button);
    expect(await within(lineOf('磁器のマグ')).findByRole('alert')).toHaveTextContent('いまは削除できません');
    expect(button).toHaveFocus();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('P-49 読み上げは、渡し直された中身から作る。頼んだ数を在庫に合わせて丸められたら、その数を言う。消されなかった行は「削除しました」と言わず、フォーカスも動かさない', async () => {
    const user = userEvent.setup();
    function Clamped(): ReactNode {
      const [lines, setLines] = useState<CartLine[]>([{ id: 'mug', name: '磁器のマグ', price: 1980, quantity: 2 }]);
      return (
        <CartPage
          lines={lines}
          checkoutHref="/checkout"
          // 在庫は 3。失敗ではないので、エラーは返さずに 3 にして渡し直す
          onQuantityChange={(id, quantity) => setLines((before) => before.map((line) => (line.id === id ? { ...line, quantity: Math.min(quantity, 3) } : line)))}
          // 消さない（失敗でもない）
          onRemove={() => undefined}
        />
      );
    }
    renderInSite(<Clamped />);
    const field = quantityOf('磁器のマグ');
    await user.clear(field);
    await user.type(field, '5');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('磁器のマグ の数量を 3 にしました'));
    expect(field).toHaveValue(3);

    const remove = screen.getByRole('button', { name: '磁器のマグ をカートから削除' });
    await user.click(remove);
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByRole('status')).not.toHaveTextContent('削除しました');
    expect(remove).toHaveFocus();
  });

  it('P-49 結果が届いても、待つ間に打ち直した打ちかけ（上限の外・空欄）は消さない（途中の「1」の結果で、打った 12 を 1 に書き換えない）', async () => {
    const user = userEvent.setup();
    const settle: (() => void)[] = [];
    const change = vi.fn<Change>(() => new Promise<void>((done) => settle.push(done)));
    renderInSite(<Cart change={change} />);
    const quantity = quantityOf('リネンのシャツ ネイビー・M');
    // 全部を選んで 12 と打つ（上限は 5）。途中の「1」は頼まれ、12 は頼まれない
    await user.tripleClick(quantity);
    await user.keyboard('12');
    expect(change.mock.calls).toEqual([['shirt', 1]]);
    await act(async () => {
      settle[0]?.();
      await Promise.resolve();
    });
    await waitFor(() => expect(lineOf('リネンのシャツ').querySelector('.g-cart-amount')).toHaveTextContent('￥8,800'));
    expect(quantity).toHaveValue(12);
    // 欄を離れると、上限の 5 へ寄せて頼む
    await user.tab();
    expect(change).toHaveBeenLastCalledWith('shirt', 5);
    await act(async () => {
      settle[1]?.();
      await Promise.resolve();
    });
    await waitFor(() => expect(quantity).toHaveValue(5));

    // 「増やす」の結果を待つ間に欄を空にしたら、結果が届いても空のまま（続けて打つ数字が、戻った数につながらない）
    await user.click(within(lineOf('リネンのシャツ')).getByRole('button', { name: '減らす' }));
    await user.clear(quantity);
    await act(async () => {
      settle[2]?.();
      await Promise.resolve();
    });
    await waitFor(() => expect(lineOf('リネンのシャツ').querySelector('.g-cart-amount')).toHaveTextContent('￥35,200'));
    expect(quantity).toHaveValue(null);

    // 待つ間に空にして欄を離れたら、頼んだ数に戻す。結果が届いたら、渡された数になる（空のまま残さない）
    await user.type(quantity, '3');
    expect(change).toHaveBeenLastCalledWith('shirt', 3);
    await user.clear(quantity);
    await user.tab();
    expect(quantity).toHaveValue(3);
    await act(async () => {
      settle[3]?.();
      await Promise.resolve();
    });
    await waitFor(() => expect(lineOf('リネンのシャツ').querySelector('.g-cart-amount')).toHaveTextContent('￥26,400'));
    expect(quantity).toHaveValue(3);
  });

  it('P-49 選んだもの（options）のある行は、数量・「削除」の名前と読み上げに、選んだものも入れる（同じ名前の色違いを見分けられる）', async () => {
    const user = userEvent.setup();
    const initial: CartLine[] = [
      { id: 'shirt-navy', name: 'リネンのシャツ', options: 'ネイビー・M', price: 8800, quantity: 1 },
      { id: 'shirt-white', name: 'リネンのシャツ', options: 'ホワイト・L', price: 8800, quantity: 1 },
    ];
    renderInSite(<Cart initial={initial} />);
    expect(screen.getAllByRole('spinbutton').map((field) => field.getAttribute('aria-label'))).toEqual(['リネンのシャツ ネイビー・M の数量', 'リネンのシャツ ホワイト・L の数量']);
    await user.click(screen.getByRole('button', { name: 'リネンのシャツ ホワイト・L をカートから削除' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('リネンのシャツ ホワイト・L をカートから削除しました'));
    expect(screen.getByRole('button', { name: 'リネンのシャツ ネイビー・M をカートから削除' })).toBeInTheDocument();
  });

  it('P-49 上限を越えている行（在庫が減った）は、欄を通り過ぎただけでは数量を変えない。増やせないが、減らせる', async () => {
    const user = userEvent.setup();
    const change = vi.fn<Change>();
    renderInSite(<Cart initial={[{ id: 'mug', name: '磁器のマグ', price: 1980, quantity: 3, maxQuantity: 2, note: '残り 2 点' }]} change={change} />);
    const quantity = quantityOf('磁器のマグ');
    quantity.focus();
    await user.tab();
    expect(change).not.toHaveBeenCalled();
    expect(quantity).toHaveValue(3);
    expect(screen.getByRole('button', { name: '増やす' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '減らす' }));
    expect(change).toHaveBeenLastCalledWith('mug', 2);
    await waitFor(() => expect(quantity).toHaveValue(2));
    // 上限の中に戻ったら、欄の上限も本来の値
    expect(quantity).toHaveAttribute('max', '2');
  });

  it('P-49 商品が無いときは、無いことと、買い物へ戻るリンクを出す（金額と、手続きへのリンクは出さない）', () => {
    const { rerender } = renderInSite(<Cart initial={[]} continueHref="/products" />);
    expect(screen.getByRole('heading', { level: 2, name: 'カートに商品はありません' })).toBeInTheDocument();
    expect(screen.getByText('気になる商品を、カートに入れてみてください。')).toBeInTheDocument();
    const back = screen.getByRole('link', { name: '買い物を続ける' });
    expect(back).toHaveAttribute('href', '/products');
    expect(back).toHaveAttribute('data-variant', 'primary');
    expect(screen.queryByRole('link', { name: '注文の手続きへ進む' })).toBeNull();
    expect(document.querySelector('.g-order-amounts')).toBeNull();
    // 戻る先を渡さなければ、リンクは出さない
    rerender(
      <Site>
        <Cart initial={[]} />
      </Site>,
    );
    expect(screen.queryByRole('link', { name: '買い物を続ける' })).toBeNull();
  });

  /** クーポンを持つカート。使えたら applied と割引を渡し直す。 */
  function CouponCart({ apply }: { apply: (code: string) => SubmitResult | Promise<SubmitResult> }): ReactNode {
    const [applied, setApplied] = useState<string>();
    return (
      <Cart
        shippingFee={550}
        discounts={applied ? [{ label: 'クーポン', amount: 1000 }] : []}
        coupon={{
          applied,
          onApply: async (code) => {
            const result = await apply(code);
            if (result?.error) return result;
            setApplied(code);
            return undefined;
          },
          onRemove: () => setApplied(undefined),
        }}
      />
    );
  }

  it('P-49 クーポンは、空のまま送ると欄のエラーにし、使えないコードは理由を欄に出して欄へ戻す。使えたら割引を書き、「外す」へフォーカスを移す', async () => {
    const user = userEvent.setup();
    const apply = vi.fn<(code: string) => SubmitResult | Promise<SubmitResult>>().mockResolvedValueOnce({ error: 'このコードは使えません' }).mockResolvedValue(undefined);
    renderInSite(<CouponCart apply={apply} />);
    const field = screen.getByRole('textbox', { name: 'クーポンコード' });
    await user.click(screen.getByRole('button', { name: '適用する' }));
    expect(apply).not.toHaveBeenCalled();
    expect(field).toHaveAccessibleDescription('クーポンコードを入力してください');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveFocus();

    // 前後の空白は落として渡す
    await user.type(field, ' SPRING10 {Enter}');
    expect(apply).toHaveBeenLastCalledWith('SPRING10');
    await waitFor(() => expect(field).toHaveAccessibleDescription('このコードは使えません'));
    expect(field).toHaveFocus();
    expect(field).toHaveValue(' SPRING10 ');

    await user.click(screen.getByRole('button', { name: '適用する' }));
    const off = await screen.findByRole('button', { name: 'クーポン SPRING10 を外す' });
    expect(off).toHaveTextContent('外す');
    expect(off).toHaveFocus();
    expect(document.querySelector('.g-cart-coupon-applied')).toHaveTextContent('クーポン SPRING10 を適用しています');
    expect(screen.getByRole('status')).toHaveTextContent('クーポンを適用しました');
    expect(screen.queryByRole('textbox', { name: 'クーポンコード' })).toBeNull();
    expect(amounts()).toEqual({ 小計: '￥19,580', 送料: '￥550', クーポン: '-￥1,000', '合計（税込）': '￥19,130' });
  });

  it('P-49 使っているクーポンを外すと、欄に戻してフォーカスを移し、見えない知らせで読み上げる', async () => {
    const user = userEvent.setup();
    renderInSite(<CouponCart apply={() => undefined} />);
    await user.type(screen.getByRole('textbox', { name: 'クーポンコード' }), 'SPRING10{Enter}');
    await user.click(await screen.findByRole('button', { name: 'クーポン SPRING10 を外す' }));
    const field = await screen.findByRole('textbox', { name: 'クーポンコード' });
    expect(field).toHaveFocus();
    expect(field).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('クーポンを外しました');
    expect(amounts()).toEqual({ 小計: '￥19,580', 送料: '￥550', '合計（税込）': '￥20,130' });
  });
});

/* -------------------------------------------------------------------------- */
/* CheckoutPage                                                               */
/* -------------------------------------------------------------------------- */

const ITEMS: OrderItem[] = [
  { name: 'リネンのシャツ', href: '/products/shirt', options: 'ネイビー・M', quantity: 2, price: 8800 },
  { name: '磁器のマグ', quantity: 1, price: 1980 },
];

const SHIPPING: CheckoutMethod[] = [
  { value: 'standard', label: '通常配送', description: '3〜5 日でお届け', end: '￥550' },
  { value: 'express', label: 'お急ぎ便', description: '翌日にお届け', end: '￥990', content: <p>お急ぎ便は、時間帯を選べません。</p> },
];

const PAYMENT: CheckoutMethod[] = [
  { value: 'card', label: 'クレジットカード', content: <p>カードの番号は、次の欄に入力します。</p> },
  { value: 'cod', label: '代金引換', end: '手数料 ￥330' },
  { value: 'bank', label: '銀行振込', disabled: true },
];

const checkout = (props: Partial<CheckoutPageProps> = {}): ReactNode => <CheckoutPage items={ITEMS} shippingMethods={SHIPPING} paymentMethods={PAYMENT} onSubmit={() => undefined} {...props} />;

/** お名前・住所・電話番号を入れる。 */
async function fillAddress(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.type(screen.getByRole('textbox', { name: '姓' }), '佐藤');
  await user.type(screen.getByRole('textbox', { name: '名' }), '花');
  await user.type(screen.getByRole('textbox', { name: '郵便番号' }), '1000001');
  await user.selectOptions(screen.getByRole('combobox', { name: '都道府県' }), '東京都');
  await user.type(screen.getByRole('textbox', { name: '市区町村' }), '千代田区');
  await user.type(screen.getByRole('textbox', { name: '町名・番地' }), '千代田1-1');
  await user.type(screen.getByRole('textbox', { name: '電話番号必須' }), '09012345678');
}

const summaryLinks = (): string[] => [...document.querySelectorAll('.g-form-summary a')].map((link) => link.textContent ?? '');

describe('注文の手続き / P-50', () => {
  it('P-50 注文の手続きは、連絡先・お届け先・配送の方法・お支払いの方法の節と、注文の内容（商品と金額）を並べ、まだ確定しないことを書く', () => {
    renderInSite(checkout({ cartHref: '/cart', discounts: [{ label: 'クーポン', amount: 1000 }] }));
    expect(screen.getByRole('heading', { level: 1, name: 'ご注文の手続き' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['連絡先', 'お届け先', '配送の方法', 'お支払いの方法', 'ご注文の内容']);

    // メールアドレスは、確認のメールの送り先だと説明する。住所は配送先として自動入力を受ける
    expect(screen.getByRole('textbox', { name: 'メールアドレス必須' })).toHaveAccessibleDescription(expect.stringContaining('ご注文の確認のメールを、このアドレスへお送りします。'));
    expect(screen.getByRole('textbox', { name: '姓' })).toHaveAttribute('autocomplete', 'shipping family-name');
    expect(screen.getByRole('textbox', { name: '名' })).toHaveAttribute('autocomplete', 'shipping given-name');
    expect(screen.getByRole('textbox', { name: '郵便番号' })).toHaveAttribute('autocomplete', 'shipping postal-code');
    const phone = screen.getByRole('textbox', { name: '電話番号必須' });
    expect(phone).toHaveAttribute('type', 'tel');
    expect(phone).toHaveAttribute('autocomplete', 'shipping tel');
    // フリガナは、頼まれなければ出さない
    expect(screen.queryByRole('textbox', { name: 'セイ' })).toBeNull();

    // 方法は、節の見出しと同じ名前の束（legend）の中の radio。補足と値段は説明として読む
    const shipping = screen.getByRole('group', { name: '配送の方法' });
    expect(within(shipping).getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual(['standard', 'express']);
    expect(within(shipping).getByRole('radio', { name: '通常配送' })).toHaveAccessibleDescription('3〜5 日でお届け ￥550');
    expect(within(shipping).getByRole('radio', { name: '通常配送' })).not.toBeChecked();
    const payment = screen.getByRole('group', { name: 'お支払いの方法' });
    expect(within(payment).getByRole('radio', { name: '銀行振込' })).toBeDisabled();
    // 束の名前は見出しと同じことを言うので、目には見せず（.g-sr-only）、場所も取らせない
    expect(shipping.querySelector('legend .g-sr-only')).toHaveTextContent('配送の方法');
    expect(templatesCss).toContain('.g-checkout-choice > legend { position: absolute; inline-size: auto; }');

    // 注文の内容は、商品の表と金額。送料は、配送の方法を選ぶまで決まらないと書く
    const order = screen.getByRole('region', { name: 'ご注文の内容' });
    const rows = within(order).getAllByRole('row');
    expect(within(rows[1] as HTMLElement).getByRole('rowheader')).toHaveTextContent('リネンのシャツネイビー・M単価 ￥8,800');
    expect(within(rows[1] as HTMLElement).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['2 点', '￥17,600']);
    expect(amounts()).toEqual({ 小計: '￥19,580', 送料: '配送の方法を選ぶと決まります', クーポン: '-￥1,000', '合計（税込）': '￥18,580' });

    expect(within(order).getByRole('button', { name: '注文内容の確認へ進む' })).toHaveAttribute('type', 'submit');
    expect(order).toHaveTextContent('まだ注文は確定しません。次の画面で内容を確かめられます。');
    const back = screen.getByRole('link', { name: 'カートに戻る' });
    expect(back).toHaveAttribute('href', '/cart');
    expect(back).toHaveAttribute('data-router');
    // 送るまでは、欄を責めない
    expect(screen.queryByRole('alert')).toBeNull();
    expect(document.querySelector('[aria-invalid="true"], [data-invalid]')).toBeNull();
  });

  it('P-50 送るまでは欄を責めず、直す所があれば上にまとめを出してフォーカスを移す。まとめは欄か束ごとに 1 行で、押すと束の中の最初の直す所へ移る', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderInSite(checkout({ onSubmit }));
    await user.click(screen.getByRole('button', { name: '注文内容の確認へ進む' }));
    expect(onSubmit).not.toHaveBeenCalled();
    const summary = document.querySelector('.g-form-summary') as HTMLElement;
    expect(summary).toHaveFocus();
    expect(within(summary).getByRole('alert')).toHaveTextContent('入力内容を確認してください');
    expect(summaryLinks()).toEqual([
      'メールアドレスを入力してください',
      'お名前を入力してください',
      '住所を入力してください',
      '電話番号を入力してください',
      '配送の方法を選んでください',
      'お支払いの方法を選んでください',
    ]);
    // 欄にも付ける。束の中は、欄ごとに付ける
    expect(screen.getByRole('textbox', { name: '姓' })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('textbox', { name: '市区町村' })).toHaveAccessibleDescription('住所を入力してください');
    expect(screen.getByRole('textbox', { name: '建物名・部屋番号任意' })).not.toHaveAttribute('aria-invalid');
    expect(screen.getByRole('group', { name: '配送の方法' })).toHaveAccessibleDescription('配送の方法を選んでください');

    // 欄を指す行は欄へ、束を指す行は、束の中の最初の直す所（選択肢の束なら、最初の選択肢）へ移る
    await user.click(within(summary).getByRole('link', { name: 'メールアドレスを入力してください' }));
    expect(screen.getByRole('textbox', { name: 'メールアドレス必須' })).toHaveFocus();
    await user.type(screen.getByRole('textbox', { name: '姓' }), '佐藤');
    await user.click(within(summary).getByRole('link', { name: 'お名前を入力してください' }));
    expect(screen.getByRole('textbox', { name: '名' })).toHaveFocus();
    await user.click(within(summary).getByRole('link', { name: '住所を入力してください' }));
    expect(screen.getByRole('textbox', { name: '郵便番号' })).toHaveFocus();
    await user.click(within(summary).getByRole('link', { name: 'お支払いの方法を選んでください' }));
    expect(screen.getByRole('radio', { name: 'クレジットカード' })).toHaveFocus();

    // 以後は、打つたびに直す。形の違いも拾う（メール・郵便番号・電話番号）
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス必須' }), 'hana');
    await user.type(screen.getByRole('textbox', { name: '郵便番号' }), '100');
    await user.type(screen.getByRole('textbox', { name: '電話番号必須' }), '0312');
    await user.click(screen.getByRole('radio', { name: '通常配送' }));
    expect(summaryLinks()).toEqual([
      'メールアドレスの形で入力してください（例: name@example.com）',
      'お名前を入力してください',
      '郵便番号は 7 桁の数字で入力してください',
      '電話番号の桁の数を確かめてください',
      'お支払いの方法を選んでください',
    ]);
    expect(screen.getByRole('group', { name: '配送の方法' })).not.toHaveAccessibleDescription();
  });

  it('P-50 そろえて送ると、値（連絡先・お名前・住所・電話番号・選んだ方法）を渡す。失敗は role="alert" で伝え、入力は消さない', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(values: CheckoutValues) => SubmitResult>().mockReturnValueOnce({ error: '在庫が無くなった商品があります。カートを確かめてください。' });
    renderInSite(checkout({ onSubmit, shippingFee: 550 }));
    await user.type(screen.getByRole('textbox', { name: 'メールアドレス必須' }), 'hana@example.com');
    await fillAddress(user);
    await user.click(screen.getByRole('radio', { name: '通常配送' }));
    await user.click(screen.getByRole('radio', { name: '代金引換' }));
    await user.click(screen.getByRole('button', { name: '注文内容の確認へ進む' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenLastCalledWith({
      email: 'hana@example.com',
      addressId: null,
      name: { familyName: '佐藤', givenName: '花', familyNameKana: '', givenNameKana: '' },
      address: { postalCode: '100-0001', prefecture: '東京都', city: '千代田区', line1: '千代田1-1', line2: '' },
      phone: '09012345678',
      shipping: 'standard',
      payment: 'cod',
    });
    expect(document.querySelector('.g-form-summary')).toBeNull();
    const order = screen.getByRole('region', { name: 'ご注文の内容' });
    expect(await within(order).findByRole('alert')).toHaveTextContent('在庫が無くなった商品があります。カートを確かめてください。');
    expect(screen.getByRole('textbox', { name: 'メールアドレス必須' })).toHaveValue('hana@example.com');
    expect(screen.getByRole('radio', { name: '代金引換' })).toBeChecked();
    expect(amounts().送料).toBe('￥550');

    // 送り直して成功したら、失敗の文を消す
    await user.click(screen.getByRole('button', { name: '注文内容の確認へ進む' }));
    expect(onSubmit).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(within(order).queryByRole('alert')).toBeNull());
  });

  it('P-50 登録済みのお届け先を渡すと 1 つ目を選んでおき、欄を出さない。「新しいお届け先を入力する」を選ぶと欄を出し、addressId は null で渡す', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(values: CheckoutValues) => SubmitResult>();
    renderInSite(
      checkout({
        onSubmit,
        askEmail: false,
        savedAddresses: [
          { id: 'home', name: '佐藤 花', lines: ['〒100-0001 東京都千代田区千代田 1-1', '090-1234-5678'] },
          { id: 'office', name: '佐藤 花（勤務先）', lines: ['〒150-0002 東京都渋谷区渋谷 2-2', '03-1234-5678'] },
        ],
        defaultValues: { shipping: 'standard', payment: 'cod' },
      }),
    );
    const saved = screen.getByRole('group', { name: '登録済みのお届け先' });
    const home = within(saved).getByRole('radio', { name: '佐藤 花' });
    expect(home).toBeChecked();
    expect(home).toHaveAccessibleDescription('〒100-0001 東京都千代田区千代田 1-1 090-1234-5678');
    expect(screen.queryByRole('textbox', { name: '姓' })).toBeNull();
    // 初めの値で、方法も選んである
    expect(screen.getByRole('radio', { name: '通常配送' })).toBeChecked();

    await user.click(within(saved).getByRole('radio', { name: '佐藤 花（勤務先）' }));
    await user.click(screen.getByRole('button', { name: '注文内容の確認へ進む' }));
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ addressId: 'office', shipping: 'standard', payment: 'cod' }));

    await user.click(within(saved).getByRole('radio', { name: '新しいお届け先を入力する' }));
    expect(screen.getByRole('textbox', { name: '姓' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '注文内容の確認へ進む' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(summaryLinks()).toEqual(['お名前を入力してください', '住所を入力してください', '電話番号を入力してください']);
    await fillAddress(user);
    await user.click(screen.getByRole('button', { name: '注文内容の確認へ進む' }));
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ addressId: null, name: expect.objectContaining({ familyName: '佐藤' }) as unknown, phone: '09012345678' }));
    // 登録済みへ戻すと、打ちかけの欄は確かめない
    await user.click(within(saved).getByRole('radio', { name: '佐藤 花' }));
    expect(document.querySelector('.g-form-summary')).toBeNull();
  });

  it('P-50 選んでいる方法の中身（お届けの日時・カードの欄）を、その節の中に出す。値が変わるたびに onValuesChange で知らせる', async () => {
    const user = userEvent.setup();
    const onValuesChange = vi.fn<(values: CheckoutValues) => void>();
    renderInSite(checkout({ onValuesChange }));
    expect(screen.queryByText('お急ぎ便は、時間帯を選べません。')).toBeNull();
    await user.click(screen.getByRole('radio', { name: 'お急ぎ便' }));
    expect(onValuesChange).toHaveBeenLastCalledWith(expect.objectContaining({ shipping: 'express', payment: '' }));
    expect(screen.getByRole('region', { name: '配送の方法' })).toHaveTextContent('お急ぎ便は、時間帯を選べません。');
    await user.click(screen.getByRole('radio', { name: 'クレジットカード' }));
    expect(screen.getByRole('region', { name: 'お支払いの方法' })).toHaveTextContent('カードの番号は、次の欄に入力します。');
    await user.click(screen.getByRole('radio', { name: '代金引換' }));
    expect(screen.queryByText('カードの番号は、次の欄に入力します。')).toBeNull();
    expect(onValuesChange).toHaveBeenLastCalledWith(expect.objectContaining({ shipping: 'express', payment: 'cod' }));
    await user.type(screen.getByRole('textbox', { name: '電話番号必須' }), '03');
    expect(onValuesChange).toHaveBeenLastCalledWith(expect.objectContaining({ phone: '03' }));
  });

  it('P-50 askEmail={false} なら連絡先の節を出さず、メールアドレスを確かめない。足した節（children）は、お支払いの方法の後ろに置く', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(values: CheckoutValues) => SubmitResult>();
    renderInSite(
      checkout({
        onSubmit,
        askEmail: false,
        kana: 'katakana',
        submitLabel: '次へ',
        children: (
          <section aria-label="ギフト包装">
            <p>ギフト包装は、次の画面で選べます。</p>
          </section>
        ),
      }),
    );
    expect(screen.queryByRole('heading', { name: '連絡先' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'メールアドレス必須' })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'セイ' })).toBeInTheDocument();
    const gift = screen.getByRole('region', { name: 'ギフト包装' });
    expect(screen.getByRole('region', { name: 'お支払いの方法' }).compareDocumentPosition(gift) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(gift.compareDocumentPosition(screen.getByRole('region', { name: 'ご注文の内容' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await fillAddress(user);
    await user.click(screen.getByRole('radio', { name: '通常配送' }));
    await user.click(screen.getByRole('radio', { name: 'クレジットカード' }));
    await user.click(screen.getByRole('button', { name: '次へ' }));
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ email: '', payment: 'card' }));
  });
});

/* -------------------------------------------------------------------------- */
/* OrderDetailPage                                                            */
/* -------------------------------------------------------------------------- */

const DETAIL: OrderDetailPageProps = {
  orderNumber: 'A-20261218-0042',
  placedAt: '2026-12-18T05:30:00Z',
  status: { label: '発送済み', tone: 'info' },
  items: ITEMS,
  shippingFee: 550,
  discounts: [{ label: 'クーポン', amount: 1000 }],
  shippingAddress: ['佐藤 花', '〒100-0001 東京都千代田区千代田 1-1', '090-1234-5678'],
  delivery: { method: '通常配送', timing: '12月21日ごろにお届け' },
  payment: { method: 'クレジットカード', timing: 'ご注文のときにお支払い済み' },
};

describe('注文の詳細 / P-51', () => {
  it('P-51 注文の詳細は、注文番号・注文日・状態と、商品・お届け先・お届け・お支払いの節、金額を並べる（節の見出しは最終確認と同じ）', () => {
    renderInSite(<OrderDetailPage {...DETAIL} breadcrumbs={[{ label: 'ご注文の履歴', href: '/orders' }, { label: 'A-20261218-0042' }]} />);
    expect(screen.getByRole('heading', { level: 1, name: 'ご注文の詳細' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ご注文の履歴' })).toHaveAttribute('href', '/orders');
    const terms = [...document.querySelectorAll('.g-order-detail > .g-dl dt')].map((term) => term.textContent);
    expect(terms).toEqual(['注文番号', '注文日', '状態']);
    expect(screen.getByText('A-20261218-0042', { selector: 'dd' })).toBeInTheDocument();
    const time = document.querySelector('.g-order-detail > .g-dl time') as HTMLElement;
    expect(time).toHaveTextContent('2026年12月18日');
    expect(time).toHaveAttribute('datetime', '2026-12-18T05:30:00.000Z');
    const badge = screen.getByText('発送済み').closest('.g-badge');
    expect(badge).toHaveAttribute('data-tone', 'info');

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'ご注文の商品',
      'お届け先',
      'お届けの方法と時期',
      'お支払いの方法と時期',
      'お支払い金額',
    ]);
    expect(screen.getByRole('region', { name: 'お届け先' }).querySelector('address')).toHaveTextContent('佐藤 花〒100-0001 東京都千代田区千代田 1-1090-1234-5678');
    expect(screen.getByRole('region', { name: 'お届けの方法と時期' })).toHaveTextContent('方法通常配送時期12月21日ごろにお届け');
    expect(amounts()).toEqual({ 小計: '￥19,580', 送料: '￥550', クーポン: '-￥1,000', '合計（税込）': '￥19,130' });
    // お届け先の行と合計の名前も、語の途中では折らない（韓国語の「합계(세금 포함)」と住所が、狭い幅で語の途中で折れた）
    expect([...document.querySelectorAll('.g-order-address > span > .g-phrase')].map((line) => line.textContent)).toEqual(['佐藤 花', '〒100-0001 東京都千代田区千代田 1-1']);
    expect(document.querySelector('.g-order-total dt > .g-phrase')).toHaveTextContent('合計（税込）');
    // 注文した後のページなので、送るボタンは無い
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('P-51 進み具合は手順で示し、今の段に aria-current を付ける。追跡番号には、配送業者のページへのリンクを添える', () => {
    const { rerender } = renderInSite(
      <OrderDetailPage
        {...DETAIL}
        progress={{ steps: [{ label: 'ご注文の受付' }, { label: '発送の準備' }, { label: '発送' }, { label: 'お届け' }], current: 2 }}
        shipment={{ carrier: 'ヤマト運輸', trackingNumber: '1234-5678-9012', trackingHref: 'https://carrier.example/track/123456789012' }}
      />,
    );
    const progress = screen.getByRole('region', { name: 'お届けの状況' });
    const steps = within(progress).getByRole('list', { name: 'お届けの状況' });
    expect(within(steps).getAllByRole('listitem').map((step) => step.getAttribute('data-state'))).toEqual(['complete', 'complete', 'current', 'upcoming']);
    expect(steps.querySelector('[aria-current="step"]')).toHaveTextContent('発送');
    expect(progress).toHaveTextContent('配送業者ヤマト運輸');
    expect(progress).toHaveTextContent('追跡番号1234-5678-9012');
    expect(within(progress).getByRole('link', { name: '配送の状況を見る' })).toHaveAttribute('href', 'https://carrier.example/track/123456789012');
    // 節は、注文番号などの後ろ、商品の前に置く
    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('お届けの状況');

    // 追跡のページが無ければ、番号だけを書く。手順が無ければ、追跡だけを出す
    rerender(
      <Site>
        <OrderDetailPage {...DETAIL} shipment={{ carrier: 'ヤマト運輸', trackingNumber: '1234-5678-9012' }} />
      </Site>,
    );
    expect(screen.getByRole('region', { name: 'お届けの状況' })).toHaveTextContent('追跡番号1234-5678-9012');
    expect(screen.queryByRole('link', { name: '配送の状況を見る' })).toBeNull();
    expect(document.querySelector('.g-steps')).toBeNull();
  });

  it('P-51 進み具合と追跡を渡さなければ節を出さない。見出しの横の操作と、見出しの下の知らせを置ける', () => {
    renderInSite(
      <OrderDetailPage {...DETAIL} status={{ label: 'キャンセル済み' }} title="ご注文ありがとうございます" actions={<Button>領収書を表示</Button>}>
        <Banner tone="success">ご注文を受け付けました。確認のメールをお送りしました。</Banner>
      </OrderDetailPage>,
    );
    expect(screen.queryByRole('region', { name: 'お届けの状況' })).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'ご注文ありがとうございます' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '領収書を表示' })).toBeInTheDocument();
    const banner = screen.getByText('ご注文を受け付けました。確認のメールをお送りしました。').closest('.g-banner') as HTMLElement;
    // 知らせは、見出しの帯のすぐ後ろ（注文番号の前）
    expect(banner.previousElementSibling).toHaveClass('g-page-header');
    expect(banner.nextElementSibling).toHaveClass('g-dl');
    expect(screen.getByText('キャンセル済み').closest('.g-badge')).not.toBeNull();
  });

  it('P-51 商品に href を渡すと、名前が商品のページへのリンクになる（最終確認の表でも同じ）', () => {
    const { unmount } = renderInSite(<OrderDetailPage {...DETAIL} />);
    const link = screen.getByRole('link', { name: 'リネンのシャツ' });
    expect(link).toHaveAttribute('href', '/products/shirt');
    expect(link).toHaveAttribute('data-router');
    expect(link.closest('th')).toHaveAttribute('scope', 'row');
    expect(screen.queryByRole('link', { name: '磁器のマグ' })).toBeNull();
    unmount();
    renderInSite(
      <OrderReviewPage
        items={ITEMS}
        shippingFee={550}
        shippingAddress={DETAIL.shippingAddress}
        delivery={DETAIL.delivery}
        payment={DETAIL.payment}
        cancellationPolicy="商品の到着から 8 日以内なら返品できます。"
        onSubmit={() => undefined}
      />,
    );
    expect(screen.getByRole('link', { name: 'リネンのシャツ' })).toHaveAttribute('href', '/products/shirt');
  });
});

/* -------------------------------------------------------------------------- */
/* 形と data-*                                                                */
/* -------------------------------------------------------------------------- */

describe('買うためのページの形と data-* / P-49 P-50 P-51 D-11', () => {
  it('P-49 CSS: 行は絵の横に名前・数量・金額を縦に積み、一覧の幅（器）が 520px 以上なら 1 行に並べる（失敗の文は、行の幅いっぱい）', () => {
    expect(templatesCss).toMatch(/\.g-cart-lines \{ container-type: inline-size;/);
    expect(templatesCss).toMatch(/\.g-cart-main \{ flex: 1; display: grid; grid-template-columns: minmax\(0, 1fr\);/);
    expect(templatesCss).toMatch(/@container \(min-width: 520px\) \{\s*\.g-cart-main \{ grid-template-columns: minmax\(0, 1fr\) auto minmax\(5\.5rem, auto\); \}\s*\.g-cart-main > \.g-alert \{ grid-column: 1 \/ -1; \}/);
    // フォーカスを受け取る見出しと、商品が無いことの知らせには、枠を出す
    expect(templatesCss).toMatch(/:is\([^)]*\.g-cart-heading, \.g-cart-empty\):focus-visible \{[^}]*outline: 2px solid var\(--g-focus\)/);
  });

  it('P-50 CSS: カート・注文の手続き・注文の詳細は、自分を器にして、最終確認と同じ 2 列の形（760px 以上で金額を右の列）を使う', () => {
    const roots = /:is\(([^)]*)\) \{\s*container-type: inline-size;/.exec(templatesCss)?.[1] ?? '';
    expect(roots.split(',').map((name) => name.trim())).toEqual(expect.arrayContaining(['.g-order-review', '.g-cart', '.g-checkout', '.g-order-detail']));
    expect(templatesCss).toMatch(/@container \(min-width: 760px\) \{\s*\.g-order-review-layout \{ grid-template-columns: minmax\(0, 1fr\) minmax\(16rem, 20rem\); \}/);
    renderInSite(
      <>
        <Cart />
        {checkout()}
        <OrderDetailPage {...DETAIL} />
      </>,
    );
    for (const root of ['.g-cart', '.g-checkout', '.g-order-detail']) {
      const layout = document.querySelector(`${root} .g-order-review-layout`) as HTMLElement;
      expect(layout.querySelector(':scope > .g-order-review-main')).not.toBeNull();
      expect(layout.querySelector(':scope > .g-order-summary')).not.toBeNull();
    }
    // 注文の手続きは、列の全体が 1 つのフォーム（金額の面の送るボタンで、左の列の欄を送る）
    expect(document.querySelector('.g-checkout .g-order-review-layout')?.tagName).toBe('FORM');
  });

  it('W-02 CSS: ページのテンプレートの根と PageHeader の列は、器の幅まで（minmax(0, 1fr)）。折れない 1 文節の題で、ページを横に押し広げない', () => {
    // grid の列の既定（auto）は、中身の最小幅まで広がる。1 文節の長い題（「ご注文ありがとうございます」）で、320px の画面からはみ出した
    expect(templatesCss).toMatch(/:is\([^)]*\.g-cart, \.g-checkout, \.g-order-detail[^)]*\) \{\s*container-type: inline-size;\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\);/);
    expect(stylesCss).toContain('.g-page-header { display: grid; grid-template-columns: minmax(0, 1fr);');
    expect(stylesCss).toContain('.g-page-header-heading { display: grid; grid-template-columns: minmax(0, 1fr);');
  });

  it('買うためのテンプレートは data-* を外側の要素へ渡す', () => {
    renderInSite(
      <>
        <CartPage lines={LINES} checkoutHref="/checkout" onQuantityChange={() => undefined} onRemove={() => undefined} data-testid="cart" className="mine" />
        {checkout({ 'data-testid': 'checkout', className: 'mine' })}
        <OrderDetailPage {...DETAIL} data-testid="order" className="mine" />
      </>,
    );
    for (const [id, name] of [
      ['cart', 'g-cart'],
      ['checkout', 'g-checkout'],
      ['order', 'g-order-detail'],
    ] as const) {
      const root = screen.getByTestId(id);
      expect(root).toHaveClass(name, 'mine');
    }
  });
});
