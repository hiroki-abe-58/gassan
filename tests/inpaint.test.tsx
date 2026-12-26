/**
 * 描き直しのページ（P-70）。
 *
 * 塗る面（U-66）と前後の比較（U-50）の中身は、それぞれのテストで確かめている。ここでは、ページがつなぐ所
 * （足りない所の責め方・渡す値・面の切り替えとフォーカスの行き先）を確かめる。形は CSS なので、ヘッドレス Chrome で見る。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  Button,
  GassanProvider,
  InpaintPage,
  SiteProvider,
  englishLabels,
  englishTemplateLabels,
  type InpaintPageProps,
  type InpaintRequest,
  type MaskStroke,
  type SubmitResult,
} from '../src';

const templatesCss = readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const STROKES: MaskStroke[] = [{ tool: 'brush', size: 0.08, points: [[0.25, 0.5], [0.5, 0.5]] }];
const RESULT = { src: '/after.jpg', alt: '湖と山。空に気球' };

beforeEach(() => {
  // 絵が読めた後の形にする（塗る面は、絵の画素数が分かってから出る）
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 1200 });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 800 });
  // キャンバスに描く中身は、塗る面のテストで確かめている。ここでは、呼ばれても何もしない面を返す
  const noop = (): void => undefined;
  const context = new Proxy({}, { get: () => noop, set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => context as unknown as CanvasRenderingContext2D);
});

afterEach(() => {
  Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalWidth');
  Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalHeight');
  vi.restoreAllMocks();
});

type PageProps = Partial<InpaintPageProps>;

const page = (props: PageProps, handlers: Pick<InpaintPageProps, 'onGenerate' | 'onAccept' | 'onDiscard'>): ReactNode => (
  <InpaintPage title="描き直す" src="/before.jpg" alt="湖と山" width={1200} height={800} {...handlers} {...props} />
);

function mountPage(props: PageProps = {}) {
  const handlers = {
    onGenerate: vi.fn<(request: InpaintRequest) => SubmitResult | Promise<SubmitResult>>(),
    onAccept: vi.fn<() => SubmitResult | Promise<SubmitResult>>(),
    onDiscard: vi.fn<() => void>(),
  };
  const view = render(page(props, handlers));
  fireEvent.load(screen.getByRole('img', { name: '湖と山' }));
  return { ...view, ...handlers, show: (next: PageProps) => view.rerender(page(next, handlers)) };
}

const promptField = (): HTMLElement => screen.getByRole('textbox', { name: 'プロンプト' });
const surface = (): HTMLElement => screen.getByRole('button', { name: 'マスクを塗る面' });
const redraw = (): HTMLElement => screen.getByRole('button', { name: '描き直す' });
/** キーで、線を 1 本塗る（Space / Enter は、ボタンの click になる）。 */
const paint = (): void => {
  fireEvent.click(surface(), { detail: 0 });
  fireEvent.keyDown(surface(), { key: 'ArrowRight' });
  fireEvent.click(surface(), { detail: 0 });
};

describe('描き直しのページ / P-70', () => {
  it('P-70 InpaintPage は見出し・塗る面・指示のフォームを出す。初めは、前後の比較を出さない', () => {
    mountPage({ description: '塗った所だけを描き直す。' });
    expect(screen.getByRole('heading', { level: 1, name: '描き直す' })).toBeInTheDocument();
    expect(screen.getByText('描き直したい所を、ブラシで塗ってください。')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: '描き直す範囲' })).toContainElement(surface());
    const form = screen.getByRole('form', { name: '描き直しの指示' });
    expect(form).toHaveAttribute('novalidate');
    expect(within(form).getByRole('textbox', { name: 'プロンプト' })).toBeRequired();
    expect(within(form).getByRole('button', { name: '描き直す' })).toHaveAttribute('type', 'submit');
    // 塗る面が先、フォームが後
    expect(surface().compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('group', { name: '描き直しの前後' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('P-70 範囲を塗らずに送ると、送らずに塗る面へフォーカスを移して、理由を面の上に出す。塗ると消える', async () => {
    const user = userEvent.setup();
    const { onGenerate } = mountPage({ defaultValue: { prompt: '空に気球を足す' } });
    await user.click(redraw());
    expect(onGenerate).not.toHaveBeenCalled();
    expect(surface()).toHaveFocus();
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('描き直す範囲を塗ってください。');
    expect(alert.compareDocumentPosition(surface()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // 消しゴムだけの線は、塗ったことにしない
    paint();
    expect(screen.queryByRole('alert')).toBeNull();
    await user.click(redraw());
    expect(onGenerate).toHaveBeenCalledTimes(1);
  });

  it('P-70 プロンプトが空なら、送らずに欄へフォーカスを戻す。範囲も無ければ、先にある塗る面から直させる。promptRequired={false} なら、空でも送れる', async () => {
    const user = userEvent.setup();
    const { onGenerate, unmount } = mountPage({ defaultValue: { strokes: STROKES } });
    await user.click(redraw());
    expect(onGenerate).not.toHaveBeenCalled();
    expect(promptField()).toHaveFocus();
    expect(promptField()).toHaveAccessibleDescription('プロンプトを入力してください。');
    expect(promptField()).toBeInvalid();
    await user.type(promptField(), '気球');
    expect(promptField()).toBeValid();
    unmount();

    // 両方とも足りない
    const both = mountPage();
    await user.click(redraw());
    expect(surface()).toHaveFocus();
    expect(screen.getByRole('alert')).toHaveTextContent('描き直す範囲を塗ってください。');
    expect(promptField()).toBeInvalid();
    both.unmount();

    // 消しゴムだけの線は、塗ったことにしない
    const erased = mountPage({ defaultValue: { prompt: '気球', strokes: [{ ...STROKES[0]!, tool: 'eraser' }] } });
    await user.click(redraw());
    expect(erased.onGenerate).not.toHaveBeenCalled();
    erased.unmount();

    const optional = mountPage({ promptRequired: false, defaultValue: { strokes: STROKES } });
    // 必須でない欄は、ラベルに「任意」の札が付く
    expect(screen.getByRole('textbox', { name: /^プロンプト/ })).not.toBeRequired();
    await user.click(redraw());
    expect(optional.onGenerate).toHaveBeenCalledWith({ prompt: '', strokes: STROKES });
  });

  it('P-70 「描き直す」で、前後の空白を除いたプロンプトと塗った範囲を渡す。待つ間は二度送らず、範囲を塗れない', async () => {
    const user = userEvent.setup();
    let finish: (result: SubmitResult) => void = () => undefined;
    const { onGenerate } = mountPage({ maxLength: 200 });
    onGenerate.mockImplementation(() => new Promise<SubmitResult>((done) => (finish = done)));
    paint();
    await user.type(promptField(), '  空に気球を足す  ');
    expect(promptField()).toHaveAccessibleDescription(/11 \/ 200/);
    // ⌘ / Ctrl + Enter でも送れる
    fireEvent.keyDown(promptField(), { key: 'Enter', ctrlKey: true });
    expect(onGenerate).toHaveBeenCalledTimes(1);
    const request = onGenerate.mock.calls[0]![0];
    expect(request.prompt).toBe('空に気球を足す');
    expect(request.strokes).toHaveLength(1);
    expect(request.strokes[0]).toMatchObject({ tool: 'brush', size: 0.08 });
    expect(request.strokes[0]!.points.length).toBeGreaterThanOrEqual(2);
    expect(redraw()).toHaveAttribute('aria-busy', 'true');
    expect(surface()).toBeDisabled();
    await user.click(redraw());
    expect(onGenerate).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish(undefined);
      await Promise.resolve();
    });
    expect(redraw()).not.toHaveAttribute('aria-busy');
    expect(surface()).toBeEnabled();
    // 送った後も、プロンプトは残る
    expect(promptField()).toHaveValue('  空に気球を足す  ');
  });

  it('P-70 error が返ったら、理由をフォームの上に出して、範囲とプロンプトを残す。例外なら、決まった文を出す', async () => {
    const user = userEvent.setup();
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { onGenerate } = mountPage({ defaultValue: { prompt: '気球', strokes: STROKES } });
    onGenerate.mockResolvedValueOnce({ error: '混み合っています。' });
    await user.click(redraw());
    const form = screen.getByRole('form', { name: '描き直しの指示' });
    expect(await within(form).findByRole('alert')).toHaveTextContent('混み合っています。');
    expect(promptField()).toHaveValue('気球');
    onGenerate.mockRejectedValueOnce(new Error('network'));
    await user.click(redraw());
    await waitFor(() => expect(within(form).getByRole('alert')).toHaveTextContent('描き直せませんでした。もう一度お試しください。'));
    // 例外は、握りつぶさずに console へ出す
    expect(logged).toHaveBeenCalledTimes(1);
    // 3 度目は通る。範囲は、初めのまま渡る
    onGenerate.mockResolvedValueOnce(undefined);
    await user.click(redraw());
    await waitFor(() => expect(within(form).queryByRole('alert')).toBeNull());
    expect(onGenerate.mock.calls[2]![0]).toEqual({ prompt: '気球', strokes: STROKES });
  });

  it('P-70 result が渡ると、前後の比較に替わり、見出しへフォーカスを移す。比較の形は、絵の画素数から決める', () => {
    const { show } = mountPage({ defaultValue: { prompt: '気球', strokes: STROKES } });
    redraw().focus();
    show({ result: RESULT });
    const heading = screen.getByRole('heading', { level: 2, name: '描き直しの前後' });
    expect(heading).toHaveFocus();
    expect(screen.getByRole('region', { name: '描き直しの前後' })).toContainElement(heading);
    const compare = screen.getByRole('group', { name: '描き直しの前後' });
    expect(compare.style.getPropertyValue('--g-ratio')).toBe('1200 / 800');
    const images = within(compare).getAllByRole('img');
    expect(images.map((image) => [image.getAttribute('src'), image.getAttribute('alt')])).toEqual([
      ['/before.jpg', '湖と山'],
      ['/after.jpg', '湖と山。空に気球'],
    ]);
    expect(within(compare).getByRole('slider')).toBeInTheDocument();
    // 塗る面とフォームは出さない
    expect(screen.queryByRole('form')).toBeNull();
    expect(screen.queryByRole('button', { name: 'マスクを塗る面' })).toBeNull();
  });

  it('P-70 「戻って直す」で onDiscard を呼ぶ。result が外れると、塗った範囲とプロンプトを残したまま塗る面に戻り、プロンプトへフォーカスを移す', async () => {
    const user = userEvent.setup();
    const { show, onGenerate, onDiscard } = mountPage({ defaultValue: { prompt: '気球', strokes: STROKES } });
    show({ result: RESULT });
    await user.click(screen.getByRole('button', { name: '戻って直す' }));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    // 外すのは、利用側（result を渡し続ければ、比較のまま）
    expect(screen.getByRole('group', { name: '描き直しの前後' })).toBeInTheDocument();
    show({ result: null });
    fireEvent.load(screen.getByRole('img', { name: '湖と山' }));
    expect(promptField()).toHaveFocus();
    expect(promptField()).toHaveValue('気球');
    await user.click(redraw());
    expect(onGenerate).toHaveBeenCalledWith({ prompt: '気球', strokes: STROKES });
  });

  it('P-70 「この絵にする」は onAccept を呼び、待つ間は二度押せない。error が返ったら、理由を比較の上に出す', async () => {
    const user = userEvent.setup();
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { onAccept } = mountPage({ result: RESULT });
    onAccept.mockResolvedValueOnce({ error: '保存先がいっぱいです。' });
    await user.click(screen.getByRole('button', { name: 'この絵にする' }));
    const region = screen.getByRole('region', { name: '描き直しの前後' });
    const alert = await within(region).findByRole('alert');
    expect(alert).toHaveTextContent('保存先がいっぱいです。');
    expect(alert.compareDocumentPosition(screen.getByRole('group', { name: '描き直しの前後' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    onAccept.mockRejectedValueOnce(new Error('network'));
    await user.click(screen.getByRole('button', { name: 'この絵にする' }));
    await waitFor(() => expect(within(region).getByRole('alert')).toHaveTextContent('保存できませんでした。もう一度お試しください。'));
    expect(logged).toHaveBeenCalledTimes(1);
    onAccept.mockResolvedValueOnce(undefined);
    await user.click(screen.getByRole('button', { name: 'この絵にする' }));
    await waitFor(() => expect(within(region).queryByRole('alert')).toBeNull());
    expect(onAccept).toHaveBeenCalledTimes(3);
  });

  it('P-70 result が渡ったとき、フォーカスがページの外にあれば、奪わない。塗る面に戻るときも同じ', () => {
    const handlers = { onGenerate: () => undefined, onAccept: () => undefined, onDiscard: () => undefined };
    const view = (result: typeof RESULT | null): ReactNode => (
      <>
        <input aria-label="検索" />
        <InpaintPage title="描き直す" src="/before.jpg" alt="湖と山" width={1200} height={800} result={result} {...handlers} />
      </>
    );
    const { rerender } = render(view(null));
    // 待つ間に、ページの外（アプリの検索欄）で打っている
    const outside = screen.getByRole('textbox', { name: '検索' });
    outside.focus();
    rerender(view(RESULT));
    expect(screen.getByRole('heading', { level: 2, name: '描き直しの前後' })).toBeInTheDocument();
    expect(outside).toHaveFocus();
    rerender(view(null));
    expect(outside).toHaveFocus();
  });

  it('P-70 前の「この絵にする」の失敗は、次の結果の比較には出さない', async () => {
    const user = userEvent.setup();
    let settle: (result: SubmitResult) => void = () => undefined;
    const { show, onAccept } = mountPage({ result: RESULT, defaultValue: { prompt: '気球', strokes: STROKES } });
    onAccept.mockImplementationOnce(() => new Promise<SubmitResult>((done) => (settle = done)));
    await user.click(screen.getByRole('button', { name: 'この絵にする' }));
    // 待つ間に戻って、その後で、前の絵の保存が失敗する
    await user.click(screen.getByRole('button', { name: '戻って直す' }));
    show({ result: null });
    await act(async () => {
      settle({ error: '保存先がいっぱいです。' });
      await Promise.resolve();
    });
    show({ result: { src: '/after-2.jpg', alt: '湖と山。空に気球が 2 つ' } });
    expect(within(screen.getByRole('region', { name: '描き直しの前後' })).queryByRole('alert')).toBeNull();
  });

  it('P-70 src が替わったら、前の絵に塗った範囲を消す（プロンプトは残す）', async () => {
    const user = userEvent.setup();
    const { show, onGenerate } = mountPage({ defaultValue: { prompt: '気球', strokes: STROKES } });
    show({ src: '/another.jpg', defaultValue: { prompt: '気球', strokes: STROKES } });
    fireEvent.load(screen.getByRole('img', { name: '湖と山' }));
    expect(promptField()).toHaveValue('気球');
    // 前の絵の範囲のままでは、送れない（新しい絵に、塗り直す）
    await user.click(redraw());
    expect(onGenerate).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('描き直す範囲を塗ってください');
    paint();
    await user.click(redraw());
    expect(onGenerate).toHaveBeenCalledTimes(1);
    expect(onGenerate.mock.calls[0]![0].strokes).toHaveLength(1);
    expect(onGenerate.mock.calls[0]![0].strokes).not.toEqual(STROKES);
  });

  it('P-70 初めから result があるときは、フォーカスを動かさない。比較のまま絵が替わっても、動かさない', () => {
    const view = (result: typeof RESULT): ReactNode => (
      <>
        <Button>外のボタン</Button>
        <InpaintPage title="描き直す" src="/before.jpg" alt="湖と山" width={1200} height={800} result={result} onGenerate={() => undefined} onAccept={() => undefined} onDiscard={() => undefined} />
      </>
    );
    const { rerender } = render(view(RESULT));
    expect(document.body).toHaveFocus();
    screen.getByRole('button', { name: '外のボタン' }).focus();
    rerender(view({ src: '/after-2.jpg', alt: '湖と山。空に気球が 2 つ' }));
    expect(screen.getByRole('img', { name: '湖と山。空に気球が 2 つ' })).toHaveAttribute('src', '/after-2.jpg');
    expect(screen.getByRole('button', { name: '外のボタン' })).toHaveFocus();
  });

  it('P-70 道筋・見出しの横の操作・data-*・className を受ける', () => {
    const { container } = mountPage({
      breadcrumbs: [{ label: '写真', href: '/photos' }, { label: '描き直す' }],
      actions: <Button>履歴</Button>,
      className: 'studio',
      'data-testid': 'inpaint',
    });
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass('g-inpaint', 'studio');
    expect(root).toHaveAttribute('data-testid', 'inpaint');
    expect(screen.getByRole('link', { name: '写真' })).toHaveAttribute('href', '/photos');
    expect(screen.getByRole('button', { name: '履歴' })).toBeInTheDocument();
  });

  it('P-70 文言は英語にできる（部品の文言は GassanProvider、ページの文言は SiteProvider）', async () => {
    const user = userEvent.setup();
    const handlers = { onGenerate: vi.fn(), onAccept: vi.fn(), onDiscard: vi.fn() };
    const english = (props: PageProps): ReactNode => (
      <GassanProvider labels={englishLabels}>
        <SiteProvider name="Atlas" links={{ home: '/' }} labels={englishTemplateLabels}>
          <InpaintPage title="Redraw" src="/before.jpg" alt="Lake and mountains" width={1200} height={800} {...handlers} {...props} />
        </SiteProvider>
      </GassanProvider>
    );
    const { rerender } = render(english({}));
    fireEvent.load(screen.getByRole('img', { name: 'Lake and mountains' }));
    expect(screen.getByRole('group', { name: 'Area to redraw' })).toBeInTheDocument();
    expect(screen.getByText('Paint over the part you want redrawn.')).toBeInTheDocument();
    const form = screen.getByRole('form', { name: 'Redraw instructions' });
    await user.click(within(form).getByRole('button', { name: 'Redraw' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Paint the area to redraw.');
    expect(within(form).getByRole('textbox', { name: 'Prompt' })).toHaveAccessibleDescription('Enter a prompt.');
    rerender(english({ result: { src: '/after.jpg', alt: 'Lake and mountains with a balloon' } }));
    expect(screen.getByRole('heading', { level: 2, name: 'Before and after' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Use this image' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go back and edit' })).toBeInTheDocument();
  });

  it('P-70 器が広いときだけ、フォームを絵の横に置く。比較は、塗る面と同じ大きさにする（幅は器で決め、画面の幅では決めない）', () => {
    expect(templatesCss).toMatch(/:is\([^)]*\.g-inpaint\b[^)]*\) \{[^}]*container-type: inline-size/);
    expect(templatesCss).toMatch(/:is\(\.g-photo-editor-body, \.g-generation-body, \.g-inpaint-body\) \{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
    expect(templatesCss).toMatch(/@container \(min-width: 52rem\) \{\s*\.g-inpaint-body \{ grid-template-columns: minmax\(0, 1fr\) 20rem; \}/);
    expect(templatesCss).toMatch(/\.g-inpaint-compare > \.g-image-compare \{ inline-size: min\(100%, calc\(var\(--g-mask-max-block-size, 26rem\) \* var\(--g-ratio\)\)\); margin-inline: auto; \}/);
    // 比較も同じ 2 列（ボタンは、フォームのあった側）。見出しと理由の帯は、上に通す。面が替わっても、絵の位置が変わらない
    expect(templatesCss).toMatch(/\.g-inpaint-compare \{ grid-template-columns: minmax\(0, 1fr\) 20rem; column-gap: 24px; \}\s*\.g-inpaint-compare > :not\(\.g-image-compare, \.g-inpaint-actions\) \{ grid-column: 1 \/ -1; \}/);
    // 面が替わったときにフォーカスを受ける見出しは、輪を消さない
    expect(templatesCss).toMatch(/\.g-inpaint-heading:focus-visible \{ outline: 2px solid var\(--g-focus\); outline-offset: 2px; \}/);
    expect(templatesCss).not.toMatch(/g-inpaint[^{]*\{[^}]*@media[^{]*width/);
  });
});
