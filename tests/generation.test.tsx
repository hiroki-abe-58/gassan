/**
 * 生成 AI の制作（U-67 生成の待ち行列・U-68 サムネイルの一覧・P-69 画像の生成のページ）。
 *
 * 形（升目・列）は CSS なので、ヘッドレス Chrome で確かめる。ここでは並び・名前・読み上げる領域・
 * フォーカスの行き先・渡す値を確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  Button,
  GassanProvider,
  GenerationQueue,
  GenerationStudioPage,
  SiteProvider,
  ThumbnailGrid,
  englishLabels,
  englishTemplateLabels,
  type GenerationJob,
  type GenerationRequest,
  type GenerationResult,
  type GenerationStudioPageProps,
  type SubmitResult,
  type ThumbnailItem,
} from '../src';

import { pressEscape } from './utils';

const templatesCss = readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const JOBS: GenerationJob[] = [
  { id: 'j1', name: '夜の港', detail: '4 枚', status: 'done' },
  { id: 'j2', name: '雪の山小屋', detail: '2 枚', status: 'running', progress: 0.3 },
  { id: 'j3', name: '砂漠の列車', status: 'error', error: '混み合っています。少し待ってから、もう一度お試しください。' },
  { id: 'j4', name: '朝の市場', status: 'queued' },
];

describe('生成の待ち行列 / U-67', () => {
  it('U-67 GenerationQueue は残りと失敗の数を role="status" で伝え、作っている行に名前のある進捗を出す', () => {
    const { rerender } = render(<GenerationQueue items={JOBS} data-probe="queue" />);
    const group = screen.getByRole('group', { name: '生成の待ち行列' });
    expect(group).toHaveAttribute('data-probe', 'queue');
    expect(screen.getByRole('status')).toHaveTextContent('残り 2 件、1 件が失敗');
    expect(screen.getByRole('progressbar', { name: '雪の山小屋' })).toHaveAttribute('aria-valuenow', '30');
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    const rows = within(group).getAllByRole('listitem');
    expect(rows.map((row) => row.getAttribute('data-status'))).toEqual(['done', 'running', 'error', 'queued']);
    expect(rows.map((row) => row.querySelector('.g-uploads-state')?.textContent)).toEqual(['完了', '30%', '失敗', '待機中']);
    expect(rows[0]).toHaveTextContent('4 枚');
    expect(rows[2]).toHaveTextContent('混み合っています');

    // 割合が分からない間は「どれだけ進んだか分からない」進捗にし、段階を言葉で出す
    rerender(<GenerationQueue label="動画の生成" items={[{ id: 'j2', name: '雪の山小屋', status: 'running' }]} />);
    expect(screen.getByRole('group', { name: '動画の生成' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '雪の山小屋' })).not.toHaveAttribute('aria-valuenow');
    expect(document.querySelector('.g-uploads-state')).toHaveTextContent('生成中');
    expect(screen.getByRole('status')).toHaveTextContent('残り 1 件');

    // 失敗だけが残ったら失敗の数だけ、どちらも無ければ「すべて完了」
    rerender(<GenerationQueue items={[JOBS[2] as GenerationJob]} />);
    expect(screen.getByRole('status')).toHaveTextContent(/^1 件が失敗$/);
    rerender(<GenerationQueue items={[JOBS[0] as GenerationJob]} />);
    expect(screen.getByRole('status')).toHaveTextContent('すべて完了');
    // 空でも、読み上げの領域は置いたままにする
    rerender(<GenerationQueue items={[]} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('U-67 GenerationQueue のやめる・やり直す・消すボタンは名前に行の名前を持ち、押した行が消えたら、同じ位置の行へフォーカスを移す', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    function Harness(): ReactNode {
      const [items, setItems] = useState(JOBS);
      const drop = (id: string): void => setItems((current) => current.filter((item) => item.id !== id));
      return (
        <GenerationQueue
          items={items}
          onCancel={drop}
          onRemove={drop}
          onRetry={(id) => {
            onRetry(id);
            setItems((current) => current.map((item) => (item.id === id ? { ...item, status: 'queued', error: undefined } : item)));
          }}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByRole('button', { name: '夜の港 を取り除く' })).toBeInTheDocument();

    // やり直すと、失敗の行は待機中の行に変わり、押したボタンは消える。同じ行のやめるボタンへ移す
    await user.click(screen.getByRole('button', { name: '砂漠の列車 をもう一度生成' }));
    expect(onRetry).toHaveBeenCalledWith('j3');
    expect(screen.getByRole('button', { name: '砂漠の列車 の生成をやめる' })).toHaveFocus();

    // 行が消えたら、同じ位置に来た行へ移す
    await user.click(screen.getByRole('button', { name: '雪の山小屋 の生成をやめる' }));
    expect(screen.getByRole('button', { name: '砂漠の列車 の生成をやめる' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: '朝の市場 の生成をやめる' }));
    await user.click(screen.getByRole('button', { name: '砂漠の列車 の生成をやめる' }));
    await user.click(screen.getByRole('button', { name: '夜の港 を取り除く' }));
    // 最後の行が消えたら、一覧そのものへ移す
    expect(screen.getByRole('group', { name: '生成の待ち行列' })).toHaveFocus();
  });

  it('U-67 GenerationQueue は、やめるを押してから行が消えるまでに、ほかの行の段階が変わっても、消えた後でフォーカスを同じ位置の行へ移す', () => {
    // やめるのに時間が掛かる利用側（返事を待つ間は、行を残す）
    const actions = { onCancel: () => undefined, onRetry: () => undefined, onRemove: () => undefined };
    const { rerender } = render(<GenerationQueue items={[JOBS[1] as GenerationJob, JOBS[3] as GenerationJob, JOBS[2] as GenerationJob]} {...actions} />);
    const cancel = screen.getByRole('button', { name: '雪の山小屋 の生成をやめる' });
    cancel.focus();
    fireEvent.click(cancel);
    // 返事を待つ間に、ほかの行が進む。押した行は、そのまま
    rerender(<GenerationQueue items={[JOBS[1] as GenerationJob, { ...(JOBS[3] as GenerationJob), status: 'running' }, JOBS[2] as GenerationJob]} {...actions} />);
    expect(cancel).toHaveFocus();
    // 返事が来て、押した行が消える
    rerender(<GenerationQueue items={[{ ...(JOBS[3] as GenerationJob), status: 'running' }, JOBS[2] as GenerationJob]} {...actions} />);
    expect(screen.getByRole('button', { name: '朝の市場 の生成をやめる' })).toHaveFocus();
  });

  it('U-67 GenerationQueue は、押した行がそのままなら、ほかの行の段階が変わっても、フォーカスを動かさない。押した行が変わっても、フォーカスがほかへ移っていたら奪わない', () => {
    const actions = { onCancel: () => undefined, onRetry: () => undefined, onRemove: () => undefined };
    const { rerender } = render(
      <>
        <button type="button">ほかの所</button>
        <GenerationQueue items={[JOBS[2] as GenerationJob, JOBS[1] as GenerationJob]} {...actions} />
      </>,
    );
    // 利用側は、すぐには状態を変えない。その間に、ページの余白を押す（フォーカスは body）
    const retry = screen.getByRole('button', { name: '砂漠の列車 をもう一度生成' });
    retry.focus();
    fireEvent.click(retry);
    retry.blur();
    expect(document.body).toHaveFocus();
    rerender(
      <>
        <button type="button">ほかの所</button>
        <GenerationQueue items={[JOBS[2] as GenerationJob, { ...(JOBS[1] as GenerationJob), status: 'done' }]} {...actions} />
      </>,
    );
    expect(document.body).toHaveFocus();
    // ほかの所へ移った後で、押した行が変わる
    screen.getByRole('button', { name: 'ほかの所' }).focus();
    rerender(
      <>
        <button type="button">ほかの所</button>
        <GenerationQueue items={[{ ...(JOBS[2] as GenerationJob), status: 'queued' }, { ...(JOBS[1] as GenerationJob), status: 'done' }]} {...actions} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'ほかの所' })).toHaveFocus();
  });

  it('U-67 GenerationQueue は、範囲の外の進み具合を 0〜100% に収めて、字と線をそろえる。数でない進み具合は、分からないものとして扱う', () => {
    render(
      <GenerationQueue
        items={[
          { id: 'a', name: '越えた', status: 'running', progress: 1.5 },
          { id: 'b', name: '負の数', status: 'running', progress: -0.2 },
          { id: 'c', name: '数でない', status: 'running', progress: Number.NaN },
        ]}
      />,
    );
    expect([...document.querySelectorAll('.g-uploads-state')].map((node) => node.textContent)).toEqual(['100%', '0%', '生成中']);
    expect(screen.getByRole('progressbar', { name: '越えた' })).toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByRole('progressbar', { name: '負の数' })).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByRole('progressbar', { name: '数でない' })).not.toHaveAttribute('aria-valuenow');
  });

  it('U-67 GenerationQueue の文言は、言語の表から来る（英語）。操作を渡さなければ、ボタンを出さない', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <GenerationQueue items={JOBS} />
      </GassanProvider>,
    );
    expect(screen.getByRole('group', { name: 'Generation queue' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2 remaining, 1 failed');
    expect([...document.querySelectorAll('.g-uploads-state')].map((node) => node.textContent)).toEqual(['Done', '30%', 'Failed', 'Waiting']);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

const IMAGES: ThumbnailItem[] = [
  { id: 'a', src: 'a.jpg', alt: '夜の港。青い灯り', caption: 'シード 1201' },
  { id: 'b', src: 'b.jpg', alt: '夜の港。赤い船' },
  { id: 'c', src: 'c.jpg', alt: '夜の港。霧', caption: 'シード 1203' },
];

describe('サムネイルの一覧 / U-68', () => {
  it('U-68 ThumbnailGrid は名前のある list で、絵は alt を持ち、説明は絵の下に出す。onOpen が無ければ、絵はボタンにしない', () => {
    render(<ThumbnailGrid label="生成した絵" items={IMAGES} data-probe="grid" className="mine" />);
    const list = screen.getByRole('list', { name: '生成した絵' });
    expect(list).toHaveClass('g-thumbnails', 'mine');
    expect(list).toHaveAttribute('data-probe', 'grid');
    expect(list).toHaveAttribute('data-fit', 'cover');
    const tiles = within(list).getAllByRole('listitem');
    expect(tiles).toHaveLength(3);
    expect(within(tiles[0] as HTMLElement).getByRole('img', { name: '夜の港。青い灯り' })).toHaveAttribute('src', 'a.jpg');
    expect(tiles[0]).toHaveTextContent('シード 1201');
    expect(tiles[1]?.querySelector('.g-thumbnail-caption')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    // 画面の外の絵は、近づくまで読まない
    expect(screen.getAllByRole('img').every((img) => img.getAttribute('loading') === 'lazy')).toBe(true);
  });

  it('U-68 ThumbnailGrid に onOpen を渡すと、絵は alt を名前にしたボタンになり、押した絵の番号を知らせる', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<ThumbnailGrid label="生成した絵" items={IMAGES} onOpen={onOpen} />);
    await user.click(screen.getByRole('button', { name: '夜の港。霧' }));
    expect(onOpen).toHaveBeenLastCalledWith(2);
    // キーボードでも押せる（ネイティブの button）
    screen.getByRole('button', { name: '夜の港。青い灯り' }).focus();
    await user.keyboard('{Enter}');
    expect(onOpen).toHaveBeenLastCalledWith(0);
  });

  it('U-68 ThumbnailGrid の比率と収め方は、CSS の変数と data-fit で渡す', () => {
    const { rerender } = render(<ThumbnailGrid label="生成した絵" items={IMAGES} ratio="16 / 9" fit="contain" />);
    const list = screen.getByRole('list', { name: '生成した絵' });
    expect(list.style.getPropertyValue('--g-ratio')).toBe('16 / 9');
    expect(list).toHaveAttribute('data-fit', 'contain');
    rerender(<ThumbnailGrid label="生成した絵" items={IMAGES} />);
    expect(list.style.getPropertyValue('--g-ratio')).toBe('');
  });

  it('U-68 ThumbnailGrid の操作を押した絵が消えたら、フォーカスを同じ位置の絵（無ければ一覧）へ移す。消えていなければ、動かさない', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    function Harness(): ReactNode {
      const [items, setItems] = useState(IMAGES);
      return (
        <ThumbnailGrid
          label="生成した絵"
          items={items}
          onOpen={() => undefined}
          actions={(item, index) => (
            <>
              <Button size="sm" onClick={() => onSave(item.id, index)}>{`${item.alt} を保存`}</Button>
              <Button size="sm" onClick={() => setItems((current) => current.filter((other) => other.id !== item.id))}>{`${item.alt} を削除`}</Button>
            </>
          )}
        />
      );
    }
    render(<Harness />);
    // 消さない操作では、フォーカスは押したボタンに残る
    await user.click(screen.getByRole('button', { name: '夜の港。赤い船 を保存' }));
    expect(onSave).toHaveBeenCalledWith('b', 1);
    expect(screen.getByRole('button', { name: '夜の港。赤い船 を保存' })).toHaveFocus();

    // 消すと、同じ位置に来た絵のボタンへ移す
    await user.click(screen.getByRole('button', { name: '夜の港。赤い船 を削除' }));
    expect(screen.getByRole('button', { name: '夜の港。霧' })).toHaveFocus();
    // 最後の升を消したら、1 つ前の升へ
    await user.click(screen.getByRole('button', { name: '夜の港。霧 を削除' }));
    expect(screen.getByRole('button', { name: '夜の港。青い灯り' })).toHaveFocus();
    // 升が無くなったら、一覧そのものへ
    await user.click(screen.getByRole('button', { name: '夜の港。青い灯り を削除' }));
    expect(screen.getByRole('list', { name: '生成した絵' })).toHaveFocus();
  });

  it('U-68 ThumbnailGrid は、押した後でフォーカスがほかへ移っていたら、絵が消えても奪わない', async () => {
    const user = userEvent.setup();
    function Harness(): ReactNode {
      const [items, setItems] = useState(IMAGES);
      return (
        <>
          <ThumbnailGrid label="生成した絵" items={items} actions={(item) => <Button size="sm">{`${item.alt} を保存`}</Button>} />
          <Button onClick={() => setItems((current) => current.slice(1))}>古い絵を片づける</Button>
        </>
      );
    }
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: '夜の港。青い灯り を保存' }));
    await user.click(screen.getByRole('button', { name: '古い絵を片づける' }));
    expect(screen.getByRole('button', { name: '古い絵を片づける' })).toHaveFocus();
  });
});

const SIZES = [
  { id: 'square', label: '正方形' },
  { id: 'wide', label: '横長 16:9' },
  { id: 'tall', label: '縦長 9:16' },
];

const RESULTS: GenerationResult[] = [
  { id: 'r1', src: '/r1.thumb.jpg', fullSrc: '/r1.jpg', alt: '夜の港。青い灯り', caption: 'シード 1201', width: 1024, height: 1024 },
  { id: 'r2', src: '/r2.jpg', alt: '夜の港。赤い船', caption: 'シード 1202' },
  { id: 'r3', src: '/r3.jpg', alt: '夜の港。霧' },
];

type PageProps = Partial<GenerationStudioPageProps>;

function mountPage(props: PageProps = {}) {
  const onGenerate = vi.fn<(request: GenerationRequest) => SubmitResult | Promise<SubmitResult>>();
  const view = render(<GenerationStudioPage title="画像を作る" sizes={SIZES} onGenerate={onGenerate} results={[]} {...props} />);
  return { ...view, onGenerate };
}

const promptField = (): HTMLElement => screen.getByRole('textbox', { name: 'プロンプト' });
const generate = (): HTMLElement => screen.getByRole('button', { name: '生成する' });
/** ビューアで、いま見えている絵（見えていない絵は inert。jsdom では、属性ではなくプロパティに入る）。 */
const shownImage = (): HTMLImageElement | null =>
  ([...(document.querySelector('.g-viewer-track')?.children ?? [])] as HTMLElement[]).find((slide) => !slide.inert)?.querySelector('img') ?? null;
/** Esc で閉じて、閉じる動きが終わるまで待つ。 */
const closeViewer = async (): Promise<void> => {
  act(() => {
    pressEscape(screen.getByRole<HTMLDialogElement>('dialog', { name: '結果' }));
  });
  await act(async () => {
    await new Promise((done) => setTimeout(done, 250));
  });
};

describe('画像の生成のページ / P-69', () => {
  it('P-69 GenerationStudioPage は見出し・設定のフォーム・結果を出し、結果が無ければ、空の状態を出す', () => {
    mountPage({ description: 'プロンプトから絵を作ります。', 'data-probe': 'studio', className: 'mine' });
    expect(document.querySelector('[data-probe="studio"]')).toHaveClass('g-generation', 'mine');
    expect(screen.getByRole('heading', { level: 1, name: '画像を作る' })).toBeInTheDocument();
    const form = screen.getByRole('form', { name: '生成の設定' });
    expect(within(form).getByRole('textbox', { name: 'プロンプト' })).toHaveAttribute('aria-required', 'true');
    expect(within(within(form).getByRole('group', { name: '大きさ' })).getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual(['square', 'wide', 'tall']);
    expect(within(form).getByRole('radio', { name: '正方形' })).toBeChecked();
    const counts = within(within(form).getByRole('group', { name: '枚数' })).getAllByRole('radio');
    expect(counts.map((radio) => radio.getAttribute('value'))).toEqual(['1', '2', '3', '4']);
    expect(counts[0]).toBeChecked();
    const seed = within(form).getByRole('spinbutton', { name: /^シード/ });
    expect(seed).toHaveValue(null);
    expect(seed).toHaveAttribute('placeholder', 'ランダム');
    expect(seed).toHaveAccessibleDescription(/空のままなら、毎回ちがう絵になります/);
    // 入れたくないものの欄は、頼んだときだけ
    expect(screen.queryByRole('textbox', { name: /入れたくないもの/ })).toBeNull();
    expect(generate()).toHaveAttribute('type', 'submit');

    const results = screen.getByRole('region', { name: '結果' });
    expect(within(results).getByRole('heading', { level: 2, name: '結果' })).toBeInTheDocument();
    expect(within(results).getByRole('heading', { level: 3, name: 'まだ絵がありません' })).toBeInTheDocument();
    expect(results.querySelector('.g-generation-count')).toBeNull();
    expect(screen.queryByRole('list', { name: '結果' })).toBeNull();
    // 待ち行列は、渡したときだけ
    expect(screen.queryByRole('group', { name: '生成の待ち行列' })).toBeNull();
  });

  it('P-69 プロンプトが空なら、送らずに欄へフォーカスを戻して、直す所を欄に出す。打つと消える', async () => {
    const user = userEvent.setup();
    const { onGenerate } = mountPage();
    // 送る前は、責めない
    expect(promptField()).not.toHaveAttribute('aria-invalid');
    await user.click(generate());
    expect(onGenerate).not.toHaveBeenCalled();
    expect(promptField()).toHaveFocus();
    expect(promptField()).toHaveAttribute('aria-invalid', 'true');
    expect(promptField()).toHaveAccessibleDescription('プロンプトを入力してください。');
    // 空白だけでも、空と同じ
    await user.type(promptField(), '   ');
    await user.click(generate());
    expect(onGenerate).not.toHaveBeenCalled();
    expect(promptField()).toHaveAttribute('aria-invalid', 'true');
    await user.type(promptField(), '夜の港');
    expect(promptField()).not.toHaveAttribute('aria-invalid');
  });

  it('P-69 「生成する」で、前後の空白を除いたプロンプトと設定を渡す。送った後も、プロンプトと設定は残る', async () => {
    const user = userEvent.setup();
    const { onGenerate } = mountPage({ negativePrompt: true });
    await user.type(promptField(), '  夜の港、青い灯り  ');
    await user.type(screen.getByRole('textbox', { name: /入れたくないもの/ }), ' 文字 ');
    await user.click(screen.getByRole('radio', { name: '横長 16:9' }));
    await user.click(within(screen.getByRole('group', { name: '枚数' })).getByRole('radio', { name: '3' }));
    await user.type(screen.getByRole('spinbutton', { name: /^シード/ }), '42');
    await user.click(generate());
    expect(onGenerate).toHaveBeenCalledTimes(1);
    expect(onGenerate).toHaveBeenCalledWith({ prompt: '夜の港、青い灯り', negativePrompt: '文字', size: 'wide', count: 3, seed: 42 });
    // 少し変えて、また作れる
    await waitFor(() => expect(generate()).not.toHaveAttribute('aria-busy'));
    expect(promptField()).toHaveValue('  夜の港、青い灯り  ');
    expect(screen.getByRole('radio', { name: '横長 16:9' })).toBeChecked();
    expect(screen.getByRole('spinbutton', { name: /^シード/ })).toHaveValue(42);
  });

  it('P-69 欄を出していない設定は、決まった値で渡す（大きさは undefined か 1 つだけの id・枚数は 1・シードは null・入れたくないものは空）', async () => {
    const user = userEvent.setup();
    const { onGenerate, rerender } = mountPage({ sizes: undefined, maxCount: 1, seed: false });
    expect(screen.queryByRole('group', { name: '大きさ' })).toBeNull();
    expect(screen.queryByRole('group', { name: '枚数' })).toBeNull();
    expect(screen.queryByRole('spinbutton')).toBeNull();
    await user.type(promptField(), '雪の山小屋');
    await user.click(generate());
    expect(onGenerate).toHaveBeenLastCalledWith({ prompt: '雪の山小屋', negativePrompt: '', size: undefined, count: 1, seed: null });
    await waitFor(() => expect(generate()).not.toHaveAttribute('aria-busy'));

    // 大きさが 1 つだけなら、欄は出さずに、その id を渡す
    rerender(<GenerationStudioPage key="one" title="画像を作る" sizes={[{ id: 'only', label: '正方形' }]} maxCount={1} seed={false} onGenerate={onGenerate} results={[]} />);
    expect(screen.queryByRole('group', { name: '大きさ' })).toBeNull();
    await user.type(promptField(), '朝の市場');
    await user.click(generate());
    expect(onGenerate).toHaveBeenLastCalledWith({ prompt: '朝の市場', negativePrompt: '', size: 'only', count: 1, seed: null });
  });

  it('P-69 defaultValue で、前の続きから始める。枚数は上限に収める', () => {
    mountPage({ negativePrompt: true, maxCount: 2, defaultValue: { prompt: '砂漠の列車', negativePrompt: '人', size: 'tall', count: 8, seed: 7 } });
    expect(promptField()).toHaveValue('砂漠の列車');
    expect(screen.getByRole('textbox', { name: /入れたくないもの/ })).toHaveValue('人');
    expect(screen.getByRole('radio', { name: '縦長 9:16' })).toBeChecked();
    const counts = within(screen.getByRole('group', { name: '枚数' })).getAllByRole('radio');
    expect(counts).toHaveLength(2);
    expect(counts[1]).toBeChecked();
    expect(screen.getByRole('spinbutton', { name: /^シード/ })).toHaveValue(7);
  });

  it('P-69 プロンプトの字数の上限を渡すと、数を出す。⌘ / Ctrl + Enter でも送れる', async () => {
    const user = userEvent.setup();
    const { onGenerate } = mountPage({ maxLength: 200 });
    expect(promptField()).toHaveAttribute('maxlength', '200');
    await user.type(promptField(), '朝の市場');
    expect(promptField()).toHaveAccessibleDescription(/4 \/ 200/);
    fireEvent.keyDown(promptField(), { key: 'Enter', ctrlKey: true });
    expect(onGenerate).toHaveBeenCalledWith(expect.objectContaining({ prompt: '朝の市場' }));
  });

  it('P-69 受け付けを待つ間は二度送らない。error が返ったら、理由をフォームの上に出して、プロンプトを残す。例外なら、決まった文を出す', async () => {
    const user = userEvent.setup();
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let settle: (result: SubmitResult) => void = () => undefined;
    const { onGenerate } = mountPage();
    onGenerate.mockImplementationOnce(() => new Promise<SubmitResult>((done) => (settle = done)));
    await user.type(promptField(), '夜の港');
    await user.click(generate());
    expect(generate()).toHaveAttribute('aria-busy', 'true');
    await user.click(generate());
    fireEvent.keyDown(promptField(), { key: 'Enter', metaKey: true });
    expect(onGenerate).toHaveBeenCalledTimes(1);

    await act(async () => {
      settle({ error: '今月の枚数を使い切りました。' });
      await Promise.resolve();
    });
    expect(within(screen.getByRole('form', { name: '生成の設定' })).getByRole('alert')).toHaveTextContent('今月の枚数を使い切りました。');
    expect(promptField()).toHaveValue('夜の港');
    expect(generate()).not.toHaveAttribute('aria-busy');

    // もう一度送ると、前の理由は消える。例外の文は見せない
    onGenerate.mockRejectedValueOnce(new Error('503 upstream'));
    await user.click(generate());
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('生成を始められませんでした。もう一度お試しください。'));
    expect(screen.queryByText(/503/)).toBeNull();
    expect(logged).toHaveBeenCalledTimes(1);
    logged.mockRestore();

    onGenerate.mockResolvedValueOnce(undefined);
    await user.click(generate());
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('P-69 ⌘ / Ctrl + Enter を押しっぱなしにしても、送るのは 1 回（キーの繰り返しでは送らない）', async () => {
    // すぐ戻る onGenerate（受け付けるだけ）では、待つ間がすぐ終わる。繰り返しの合図のたびに送ると、同じ絵をいくつも頼んでしまう
    const { onGenerate } = mountPage({ defaultValue: { prompt: '夜の港' } });
    fireEvent.keyDown(promptField(), { key: 'Enter', metaKey: true });
    await waitFor(() => expect(generate()).not.toHaveAttribute('aria-busy'));
    for (let turn = 0; turn < 3; turn += 1) {
      fireEvent.keyDown(promptField(), { key: 'Enter', metaKey: true, repeat: true });
      await act(async () => {
        await Promise.resolve();
      });
    }
    expect(onGenerate).toHaveBeenCalledTimes(1);
    // 離して、もう一度押せば送る
    fireEvent.keyDown(promptField(), { key: 'Enter', ctrlKey: true });
    expect(onGenerate).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(generate()).not.toHaveAttribute('aria-busy'));
  });

  it('P-69 sizes と maxCount が後から変わったら、選べる値に直して見せ、その値を送る', async () => {
    const user = userEvent.setup();
    const onGenerate = vi.fn<(request: GenerationRequest) => SubmitResult | Promise<SubmitResult>>();
    const view = (props: PageProps): ReactNode => <GenerationStudioPage title="画像を作る" onGenerate={onGenerate} results={[]} defaultValue={{ prompt: '夜の港' }} {...props} />;
    // 大きさの選択肢が、後から届く（初めは無い）
    const { rerender } = render(view({}));
    rerender(view({ sizes: SIZES }));
    expect(screen.getByRole('radio', { name: '正方形' })).toBeChecked();
    await user.click(generate());
    expect(onGenerate).toHaveBeenLastCalledWith(expect.objectContaining({ size: 'square' }));
    await waitFor(() => expect(generate()).not.toHaveAttribute('aria-busy'));

    // 選んだ後で、選択肢と上限が替わる（モデルを替えた）。無い大きさ・上限を越えた枚数は、送らない
    await user.click(screen.getByRole('radio', { name: '縦長 9:16' }));
    await user.click(within(screen.getByRole('group', { name: '枚数' })).getByRole('radio', { name: '4' }));
    rerender(view({ sizes: [{ id: 'banner', label: '帯' }, { id: 'icon', label: '小さい正方形' }], maxCount: 2 }));
    expect(screen.getByRole('radio', { name: '帯' })).toBeChecked();
    expect(within(screen.getByRole('group', { name: '枚数' })).getByRole('radio', { name: '2' })).toBeChecked();
    await user.click(generate());
    expect(onGenerate).toHaveBeenLastCalledWith(expect.objectContaining({ size: 'banner', count: 2 }));
    await waitFor(() => expect(generate()).not.toHaveAttribute('aria-busy'));

    // 選んだ値がまた選べるようになったら、その値に戻る（選んだことは、覚えている）
    rerender(view({ sizes: SIZES, maxCount: 4 }));
    expect(screen.getByRole('radio', { name: '縦長 9:16' })).toBeChecked();
    expect(within(screen.getByRole('group', { name: '枚数' })).getByRole('radio', { name: '4' })).toBeChecked();
  });

  it('P-69 枚数の初めの値が数でなければ 1 にする。シードは、送るときに 0 以上の整数に直す', async () => {
    const { onGenerate } = mountPage({ defaultValue: { prompt: '夜の港', count: Number.NaN } });
    expect(within(screen.getByRole('group', { name: '枚数' })).getByRole('radio', { name: '1' })).toBeChecked();
    // 欄を離れる前に Enter で送ると、欄の下限（0）はまだ効いていない
    const seed = screen.getByRole('spinbutton', { name: /^シード/ });
    fireEvent.change(seed, { target: { value: '-5.5' } });
    fireEvent.submit(screen.getByRole('form', { name: '生成の設定' }));
    expect(onGenerate).toHaveBeenLastCalledWith(expect.objectContaining({ count: 1, seed: 0 }));
    await waitFor(() => expect(generate()).not.toHaveAttribute('aria-busy'));
    fireEvent.change(seed, { target: { value: '41.6' } });
    fireEvent.submit(screen.getByRole('form', { name: '生成の設定' }));
    expect(onGenerate).toHaveBeenLastCalledWith(expect.objectContaining({ seed: 42 }));
    await waitFor(() => expect(generate()).not.toHaveAttribute('aria-busy'));
  });

  it('P-69 jobs を渡すと、待ち行列を結果の前に出し、やめる・やり直す・消すを id で知らせる', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onRetry = vi.fn();
    const onRemove = vi.fn();
    const { rerender, onGenerate } = mountPage({ jobs: JOBS, onCancel, onRetry, onRemove });
    const queue = screen.getByRole('group', { name: '生成の待ち行列' });
    const results = screen.getByRole('region', { name: '結果' });
    expect(queue.compareDocumentPosition(results) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(queue).getByRole('status')).toHaveTextContent('残り 2 件、1 件が失敗');
    await user.click(screen.getByRole('button', { name: '雪の山小屋 の生成をやめる' }));
    await user.click(screen.getByRole('button', { name: '砂漠の列車 をもう一度生成' }));
    await user.click(screen.getByRole('button', { name: '夜の港 を取り除く' }));
    expect(onCancel).toHaveBeenCalledWith('j2');
    expect(onRetry).toHaveBeenCalledWith('j3');
    expect(onRemove).toHaveBeenCalledWith('j1');

    // 空の待ち行列でも、読み上げの領域は置いたままにする（後から足した領域は、読まれないことがある）
    rerender(<GenerationStudioPage title="画像を作る" sizes={SIZES} onGenerate={onGenerate} results={[]} jobs={[]} />);
    expect(within(screen.getByRole('group', { name: '生成の待ち行列' })).getByRole('status')).toBeEmptyDOMElement();
  });

  it('P-69 結果は、名前のある一覧に全体が見える形で並び、枚数を見出しの横に出す。絵ごとの操作には、結果と番号を渡す', () => {
    const resultActions = vi.fn((result: GenerationResult) => <Button size="sm">{`${result.alt} を保存`}</Button>);
    mountPage({ results: RESULTS, resultActions });
    const region = screen.getByRole('region', { name: '結果' });
    expect(region.querySelector('.g-generation-count')).toHaveTextContent('3 枚');
    const list = within(region).getByRole('list', { name: '結果' });
    expect(list).toHaveAttribute('data-fit', 'contain');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getByRole('img', { name: '夜の港。青い灯り' })).toHaveAttribute('src', '/r1.thumb.jpg');
    expect(list).toHaveTextContent('シード 1201');
    expect(screen.getByRole('button', { name: '夜の港。霧 を保存' })).toBeInTheDocument();
    expect(resultActions).toHaveBeenCalledWith(RESULTS[2], 2);
    expect(screen.queryByRole('heading', { name: 'まだ絵がありません' })).toBeNull();
  });

  it('P-69 結果の絵を押すと、ビューアがその絵から開く。大きい絵（fullSrc）と説明を見せ、閉じると、押した絵へフォーカスが戻る', async () => {
    const user = userEvent.setup();
    mountPage({ results: RESULTS });
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: '夜の港。青い灯り' }));
    const dialog = screen.getByRole('dialog', { name: '結果' });
    expect(shownImage()).toHaveAttribute('src', '/r1.jpg');
    expect(shownImage()).toHaveAttribute('alt', '夜の港。青い灯り');
    expect(dialog).toHaveTextContent('シード 1201');
    await closeViewer();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: '夜の港。青い灯り' })).toHaveFocus();

    // fullSrc が無ければ、一覧と同じ絵
    await user.click(screen.getByRole('button', { name: '夜の港。霧' }));
    expect(shownImage()).toHaveAttribute('src', '/r3.jpg');
  });

  it('P-69 ビューアで見ている絵は id で覚える。新しい絵が前に足されても同じ絵のままで、その絵が消えたら閉じる', async () => {
    const user = userEvent.setup();
    const { rerender, onGenerate } = mountPage({ results: RESULTS });
    const page = (results: GenerationResult[]): ReactNode => <GenerationStudioPage title="画像を作る" sizes={SIZES} onGenerate={onGenerate} results={results} />;
    await user.click(screen.getByRole('button', { name: '夜の港。赤い船' }));
    expect(shownImage()).toHaveAttribute('src', '/r2.jpg');
    rerender(page([{ id: 'r0', src: '/r0.jpg', alt: '雪の山小屋' }, ...RESULTS]));
    await waitFor(() => expect(shownImage()).toHaveAttribute('src', '/r2.jpg'));
    rerender(page(RESULTS.filter((result) => result.id !== 'r2')));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('P-69 文言は英語にできる（部品の文言は GassanProvider、ページの文言は SiteProvider）', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <SiteProvider name="Atlas" links={{ home: '/' }} labels={englishTemplateLabels}>
          <GenerationStudioPage title="Create images" sizes={SIZES} negativePrompt onGenerate={() => undefined} jobs={JOBS} results={RESULTS.slice(0, 1)} />
        </SiteProvider>
      </GassanProvider>,
    );
    const form = screen.getByRole('form', { name: 'Generation settings' });
    expect(within(form).getByRole('textbox', { name: 'Prompt' })).toBeInTheDocument();
    expect(within(form).getByRole('textbox', { name: /^Things to leave out/ })).toBeInTheDocument();
    expect(within(form).getByRole('group', { name: 'Size' })).toBeInTheDocument();
    expect(within(form).getByRole('group', { name: 'Number of images' })).toBeInTheDocument();
    expect(within(form).getByRole('spinbutton', { name: /^Seed/ })).toHaveAttribute('placeholder', 'Random');
    expect(within(form).getByRole('button', { name: 'Generate' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Generation queue' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Results' }).querySelector('.g-generation-count')).toHaveTextContent('1 image');
  });

  it('P-69 器が広いときだけ、フォームと結果を 2 列にする（幅は器で決め、画面の幅では決めない）', () => {
    expect(templatesCss).toMatch(/:is\([^)]*\.g-generation\b[^)]*\) \{[^}]*container-type: inline-size/);
    expect(templatesCss).toMatch(/@container \(min-width: 52rem\) \{\s*\.g-generation-body \{ grid-template-columns: 22rem minmax\(0, 1fr\); \}/);
    // 狭い器では 1 列（中身の最小幅に押し広げられない）
    expect(templatesCss).toMatch(/:is\(\.g-photo-editor-body, \.g-generation-body, \.g-inpaint-body\) \{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
    // 空の待ち行列は、隙間を作らない。読み上げの領域は残す（display: none にしない）
    expect(templatesCss).toMatch(/\.g-generation-output > \.g-uploads:not\(:has\(\.g-uploads-item\)\) \{ position: absolute; \}/);
  });
});
