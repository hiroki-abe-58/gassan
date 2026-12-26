/**
 * 写真の編集のページ（P-68）。
 *
 * jsdom は絵の画素も Canvas も持たない。絵の画素数（naturalWidth / naturalHeight）は差し替え、書き出し（renderImage）と
 * 分布の読み取り（readImageHistogram）は、呼ばれた値を見るために差し替える。画素は、実ブラウザで確かめる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FULL_CROP, GassanProvider, NO_ADJUSTMENTS, PhotoEditorPage, SiteProvider, englishLabels, englishTemplateLabels, type ImageHistogramData, type PhotoEdits } from '../src';
import type * as ImageEdit from '../src/image-edit';
import { readImageHistogram, renderImage } from '../src/image-edit';

vi.mock('../src/image-edit', async (original) => ({
  ...(await original<typeof ImageEdit>()),
  renderImage: vi.fn(),
  readImageHistogram: vi.fn(),
}));

const templatesCss = readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const BLOB = new Blob(['photo'], { type: 'image/png' });
const bins = (level: number): number[] => Array.from({ length: 256 }, (_, index) => (index === level ? 4 : 0));
const HISTOGRAM: ImageHistogramData = { red: bins(10), green: bins(100), blue: bins(200), luma: bins(100), total: 4 };

beforeEach(() => {
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 400 });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 200 });
  vi.mocked(renderImage).mockReset().mockResolvedValue(BLOB);
  vi.mocked(readImageHistogram).mockReset().mockResolvedValue(HISTOGRAM);
});

afterEach(() => {
  Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalWidth');
  Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalHeight');
});

type Props = Partial<Parameters<typeof PhotoEditorPage>[0]>;

function mount(props: Props = {}) {
  const onSave = vi.fn();
  const onValueChange = vi.fn<(edits: PhotoEdits) => void>();
  const view = render(<PhotoEditorPage title="写真を編集" src="/photo.jpg" alt="湖と山" onSave={onSave} onValueChange={onValueChange} {...props} />);
  // 絵が読めてから、枠と数値の欄が出る
  fireEvent.load(screen.getByRole('img', { name: '湖と山' }));
  return { ...view, onSave, onValueChange };
}

const tab = (name: string): HTMLElement => screen.getByRole('tab', { name });
const button = (name: string): HTMLElement => screen.getByRole('button', { name });
const slider = (name: string): HTMLElement => screen.getByRole('slider', { name });
const move = (name: string, value: number): void => {
  fireEvent.change(slider(name), { target: { value: String(value) } });
};
/** タブを替えた後は、絵が描き直されるので、もう一度「読めた」ことにする。 */
const open = (name: string): void => {
  fireEvent.click(tab(name));
  fireEvent.load(screen.getByRole('img', { name: '湖と山' }));
};
const photo = (): HTMLElement => screen.getByRole('img', { name: '湖と山' });
const last = (fn: ReturnType<typeof vi.fn<(edits: PhotoEdits) => void>>): PhotoEdits => fn.mock.calls.at(-1)?.[0] as PhotoEdits;

describe('写真の編集 / P-68', () => {
  it('P-68 見出し・道具のタブ・元に戻す・やり直す・保存を出す。初めは切り抜きで、比率の選択肢と枠を出す', () => {
    mount({ description: '切り抜いて、色を整える。' });
    expect(screen.getByRole('heading', { level: 1, name: '写真を編集' })).toBeInTheDocument();
    expect(screen.getByText('切り抜いて、色を整える。')).toBeInTheDocument();
    const tabs = within(screen.getByRole('tablist', { name: '編集の道具' })).getAllByRole('tab');
    expect(tabs.map((node) => node.textContent)).toEqual(['切り抜き', '調整', 'フィルター']);
    expect(tab('切り抜き')).toHaveAttribute('aria-selected', 'true');
    // 戻すものが無い間は、押せないことを伝える（フォーカスは残す）
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(button('やり直す')).toHaveAttribute('aria-disabled', 'true');
    expect(button('保存')).toBeInTheDocument();
    const aspects = screen.getByRole('radiogroup', { name: '比率' });
    expect(within(aspects).getAllByRole('radio').map((node) => node.parentElement?.textContent)).toEqual(['自由', '1:1', '4:3', '16:9']);
    expect(within(aspects).getByRole('radio', { name: '自由' })).toBeChecked();
    expect(screen.getByRole('group', { name: '切り抜き' })).toBeInTheDocument();
    expect(button('切り抜く範囲')).toBeInTheDocument();
    expect(document.querySelector('.g-photo-editor-body')).toHaveAttribute('data-tool', 'crop');
  });

  it('P-68 タブを替えると、調整ではヒストグラムとスライダー、フィルターでは見本の並びを出す。絵は、編集を掛けた表示に替わる', async () => {
    mount();
    open('調整');
    expect(screen.queryByRole('group', { name: '切り抜き' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: '比率' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: '調整' })).getAllByRole('slider')).toHaveLength(7);
    expect(document.querySelector('.g-image-preview')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('img', { name: 'ヒストグラム' })).toHaveAccessibleDescription('暗い所 0%、中間 100%、明るい所 0%'));
    expect(document.querySelector('.g-photo-editor-body')).toHaveAttribute('data-tool', 'adjust');
    open('フィルター');
    expect(screen.queryByRole('group', { name: '調整' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('radiogroup', { name: 'フィルター' })).getAllByRole('radio')).toHaveLength(7);
    expect(document.querySelector('.g-photo-editor-body')).toHaveAttribute('data-tool', 'filter');
  });

  it('P-68 調整を変えると、編集の値を知らせて、絵に掛ける。同じスライダーを続けて動かした分は、1 回で戻る', () => {
    const { onValueChange } = mount();
    open('調整');
    expect(photo().style.filter).toBe('');
    move('明るさ', 10);
    move('明るさ', 20);
    move('明るさ', 30);
    expect(last(onValueChange)).toEqual({ crop: FULL_CROP, adjustments: { ...NO_ADJUSTMENTS, brightness: 30 }, filter: 'none' });
    expect(photo().style.filter).toMatch(/^url\(/);
    move('コントラスト', -40);
    expect(last(onValueChange).adjustments).toMatchObject({ brightness: 30, contrast: -40 });
    // 1 回目: コントラストだけ戻る。2 回目: 明るさの 3 回ぶんが、まとめて戻る
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).adjustments).toMatchObject({ brightness: 30, contrast: 0 });
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).adjustments).toEqual(NO_ADJUSTMENTS);
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(slider('明るさ')).toHaveValue('0');
    expect(photo().style.filter).toBe('');
  });

  it('P-68 元に戻す・やり直すは、結果を読み上げる。戻した後に変えると、やり直す先は消える', () => {
    const { onValueChange } = mount();
    open('調整');
    const status = (): string | null | undefined => document.querySelector('.g-photo-editor > [role="status"]')?.textContent;
    move('明るさ', 30);
    expect(status()).toBe('');
    expect(button('やり直す')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button('元に戻す'));
    expect(status()).toBe('元に戻しました');
    expect(button('やり直す')).not.toHaveAttribute('aria-disabled');
    fireEvent.click(button('やり直す'));
    expect(status()).toBe('やり直しました');
    expect(last(onValueChange).adjustments.brightness).toBe(30);
    // 戻してから、同じスライダーを動かす（まとめずに、新しい 1 回として積む）
    fireEvent.click(button('元に戻す'));
    move('明るさ', -20);
    expect(status()).toBe('');
    expect(button('やり直す')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).adjustments.brightness).toBe(0);
    // 押せない間は、押しても何も起きない
    const calls = onValueChange.mock.calls.length;
    fireEvent.click(button('元に戻す'));
    expect(onValueChange).toHaveBeenCalledTimes(calls);
  });

  it('P-68 リセットは、いくつ変えていても 1 回で戻る', () => {
    const { onValueChange } = mount();
    open('調整');
    move('明るさ', 30);
    move('彩度', -50);
    fireEvent.click(within(screen.getByRole('group', { name: '調整' })).getByRole('button', { name: 'リセット' }));
    expect(last(onValueChange).adjustments).toEqual(NO_ADJUSTMENTS);
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).adjustments).toMatchObject({ brightness: 30, saturation: -50 });
  });

  it('P-68 フィルターを選ぶと、編集の値と絵が変わる。選ぶたびに 1 回ずつ戻る', () => {
    const { onValueChange } = mount();
    open('フィルター');
    fireEvent.click(screen.getByRole('radio', { name: 'モノクロ' }));
    expect(last(onValueChange).filter).toBe('mono');
    expect(photo().style.filter).toMatch(/^url\(/);
    fireEvent.click(screen.getByRole('radio', { name: 'セピア' }));
    expect(last(onValueChange).filter).toBe('sepia');
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).filter).toBe('mono');
    expect(screen.getByRole('radio', { name: 'モノクロ' })).toBeChecked();
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).filter).toBe('none');
  });

  it('P-68 「元の色を見る」は押すたびに切り替わり、押している間は、絵に調整とフィルターを掛けない（切り抜きは残す）', () => {
    const crop = { ...FULL_CROP, x: 0.25, width: 0.5 };
    mount({ defaultValue: { crop, adjustments: { brightness: 40 }, filter: 'mono' } });
    open('調整');
    const toggle = button('元の色を見る');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(photo().style.filter).toMatch(/^url\(/);
    const ratio = (): string | undefined => document.querySelector<HTMLElement>('.g-image-preview')?.style.getPropertyValue('--g-preview-ratio');
    expect(ratio()).toBe('1');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(photo().style.filter).toBe('');
    expect(ratio()).toBe('1');
    // 値は変えない
    expect(slider('明るさ')).toHaveValue('40');
    fireEvent.click(toggle);
    expect(photo().style.filter).toMatch(/^url\(/);
    // 押したまま値を変えたら、変えた結果を見せる（元の色のままだと、スライダーが効いていないように見える）
    fireEvent.click(toggle);
    move('明るさ', 10);
    expect(button('元の色を見る')).toHaveAttribute('aria-pressed', 'false');
    expect(photo().style.filter).toMatch(/^url\(/);
    // 道具を替えても、押していない状態に戻る
    fireEvent.click(button('元の色を見る'));
    open('フィルター');
    expect(button('元の色を見る')).toHaveAttribute('aria-pressed', 'false');
    // 押している間は、地の色を替える（強制カラーでは Highlight）
    expect(templatesCss).toMatch(/\.g-photo-editor-stage > \.g-btn\[aria-pressed="true"\] \{[^}]*background: color-mix\(in srgb, var\(--g-accent\) 14%, var\(--g-surface\)\);/);
    expect(templatesCss).toMatch(/@media \(forced-colors: active\) \{\s*\.g-photo-editor-stage > \.g-btn\[aria-pressed="true"\] \{ forced-color-adjust: none; background: Highlight; color: HighlightText; \}/);
  });

  it('P-68 スライダーを 1 本だけ動かした後のリセットも、1 回ぶんとして戻せる（直前のスライダーの分とまとめない）', () => {
    const { onValueChange } = mount();
    open('調整');
    move('明るさ', 20);
    move('明るさ', 30);
    fireEvent.click(within(screen.getByRole('group', { name: '調整' })).getByRole('button', { name: 'リセット' }));
    expect(last(onValueChange).adjustments).toEqual(NO_ADJUSTMENTS);
    // 1 回目: リセットだけ戻る。2 回目: 明るさの 2 回ぶんが、まとめて戻る
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).adjustments).toEqual({ ...NO_ADJUSTMENTS, brightness: 30 });
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).adjustments).toEqual(NO_ADJUSTMENTS);
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('P-68 枠を動かした後の切り抜きのリセットも、1 回ぶんとして戻せる（比率を固定していても）', () => {
    const reset = (): HTMLElement => within(screen.getByRole('group', { name: '切り抜き' })).getByRole('button', { name: 'リセット' });
    const { onValueChange, unmount } = mount({ defaultValue: { crop: { ...FULL_CROP, x: 0.2, y: 0.2, width: 0.5, height: 0.5 } } });
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowRight' });
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowRight' });
    fireEvent.click(reset());
    expect(last(onValueChange).crop).toEqual(FULL_CROP);
    // 1 回目: リセットだけ戻る。2 回目: 動かした 2 回ぶんが、まとめて戻る
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).crop.x).toBeCloseTo(0.22);
    expect(last(onValueChange).crop.width).toBe(0.5);
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).crop.x).toBeCloseTo(0.2);
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    unmount();

    // 比率を固定したページのリセットは、その比率で収まる最大の枠を、中央に置く（絵は 400 × 200。正方形なら、幅が半分）
    const fixed = mount({ aspects: [{ id: 'square', label: '1:1', value: 1 }] });
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowRight' });
    expect(last(fixed.onValueChange).crop.x).toBeCloseTo(0.26);
    fireEvent.click(reset());
    expect(last(fixed.onValueChange).crop).toMatchObject({ x: 0.25, width: 0.5, height: 1 });
    fireEvent.click(button('元に戻す'));
    expect(last(fixed.onValueChange).crop.x).toBeCloseTo(0.26);
  });

  it('P-68 何も変わらない操作（変えていないときのリセット・端での矢印キー）は、履歴に積まない。やり直す先も消さない', () => {
    const { onValueChange } = mount();
    // 初めの枠は、絵いっぱい。リセットしても、左の端で ← を押しても、何も変わらない
    fireEvent.click(within(screen.getByRole('group', { name: '切り抜き' })).getByRole('button', { name: 'リセット' }));
    fireEvent.keyDown(button('切り抜く範囲'), { key: 'ArrowLeft' });
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(onValueChange).not.toHaveBeenCalled();
    open('調整');
    fireEvent.click(within(screen.getByRole('group', { name: '調整' })).getByRole('button', { name: 'リセット' }));
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(onValueChange).not.toHaveBeenCalled();
    // 戻した後に、何も変わらない操作をしても、やり直せる
    move('明るさ', 30);
    fireEvent.click(button('元に戻す'));
    fireEvent.click(within(screen.getByRole('group', { name: '調整' })).getByRole('button', { name: 'リセット' }));
    expect(button('やり直す')).not.toHaveAttribute('aria-disabled');
    fireEvent.click(button('やり直す'));
    expect(last(onValueChange).adjustments.brightness).toBe(30);
  });

  it('P-68 元に戻す・やり直すを続けて押しても、そのたびに読み上げる（同じ文でも、読み上げの節を作り直す）', () => {
    mount();
    open('調整');
    move('明るさ', 30);
    move('彩度', -50);
    const status = (): Element | null => document.querySelector('.g-photo-editor > [role="status"]');
    fireEvent.click(button('元に戻す'));
    expect(status()).toHaveTextContent('元に戻しました');
    const first = status()?.firstElementChild;
    expect(first).toBeInstanceOf(HTMLElement);
    fireEvent.click(button('元に戻す'));
    expect(status()).toHaveTextContent('元に戻しました');
    expect(status()?.firstElementChild).not.toBe(first);
    fireEvent.click(button('やり直す'));
    const redone = status()?.firstElementChild;
    fireEvent.click(button('やり直す'));
    expect(status()).toHaveTextContent('やり直しました');
    expect(status()?.firstElementChild).not.toBe(redone);
  });

  it('P-68 切り抜きの枠を続けて動かした分は 1 回で戻り、回す・反転は 1 回ずつ戻る', () => {
    const { onValueChange } = mount({ defaultValue: { crop: { ...FULL_CROP, x: 0.2, y: 0.2, width: 0.5, height: 0.5 } } });
    const frame = button('切り抜く範囲');
    fireEvent.keyDown(frame, { key: 'ArrowRight' });
    fireEvent.keyDown(frame, { key: 'ArrowRight' });
    expect(last(onValueChange).crop.x).toBeCloseTo(0.22);
    fireEvent.click(button('右に 90 度回す'));
    expect(last(onValueChange).crop.rotate).toBe(90);
    fireEvent.click(button('右に 90 度回す'));
    expect(last(onValueChange).crop.rotate).toBe(180);
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).crop.rotate).toBe(90);
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).crop).toMatchObject({ rotate: 0 });
    expect(last(onValueChange).crop.x).toBeCloseTo(0.22);
    fireEvent.click(button('元に戻す'));
    expect(last(onValueChange).crop.x).toBeCloseTo(0.2);
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('P-68 比率を選ぶと、枠をその比率にする。aspects を 1 つだけ渡すと、選択肢を出さずに、その比率に固定する', () => {
    const { onValueChange, unmount } = mount();
    fireEvent.click(screen.getByRole('radio', { name: '1:1' }));
    // 絵は 400 × 200。正方形で収まる最大の枠は、幅が半分
    expect(last(onValueChange).crop).toMatchObject({ width: 0.5, height: 1 });
    unmount();
    const fixed = mount({ aspects: [{ id: 'banner', label: '4:1', value: 4 }] });
    expect(screen.queryByRole('radiogroup', { name: '比率' })).not.toBeInTheDocument();
    expect(last(fixed.onValueChange).crop).toMatchObject({ width: 1, height: 0.5 });
  });

  it('P-68 比率を替えたことは 1 回で戻り、比率の選択も一緒に戻る。部品が比率に合わせて直した分は、履歴に積まない', () => {
    const { onValueChange, unmount } = mount();
    fireEvent.click(screen.getByRole('radio', { name: '1:1' }));
    expect(last(onValueChange).crop).toMatchObject({ width: 0.5, height: 1 });
    fireEvent.click(button('元に戻す'));
    // 比率だけ残すと、戻した枠を、切り抜きの部品がまた正方形に直してしまう
    expect(last(onValueChange).crop).toEqual(FULL_CROP);
    expect(screen.getByRole('radio', { name: '自由' })).toBeChecked();
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(button('やり直す'));
    expect(screen.getByRole('radio', { name: '1:1' })).toBeChecked();
    expect(last(onValueChange).crop).toMatchObject({ width: 0.5, height: 1 });
    expect(button('やり直す')).toHaveAttribute('aria-disabled', 'true');
    unmount();
    // 比率を固定したページでは、絵が読めたときに枠を直す。人が変えたのではないので、戻すものは無いまま
    const fixed = mount({ aspects: [{ id: 'square', label: '1:1', value: 1 }] });
    expect(last(fixed.onValueChange).crop).toMatchObject({ width: 0.5, height: 1 });
    expect(button('元に戻す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('P-68 保存は、編集と output を renderImage に渡して、書き出した絵と編集で onSave を呼ぶ', async () => {
    const { onSave } = mount({ output: { type: 'image/jpeg', quality: 0.9, maxSize: 1600 } });
    open('調整');
    move('明るさ', 25);
    open('フィルター');
    fireEvent.click(screen.getByRole('radio', { name: 'ウォーム' }));
    fireEvent.click(button('保存'));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const edits = { crop: FULL_CROP, adjustments: { ...NO_ADJUSTMENTS, brightness: 25 }, filter: 'warm' };
    expect(onSave).toHaveBeenCalledWith(BLOB, edits);
    expect(renderImage).toHaveBeenCalledWith('/photo.jpg', {
      type: 'image/jpeg',
      quality: 0.9,
      maxSize: 1600,
      crop: FULL_CROP,
      adjustments: edits.adjustments,
      filter: expect.objectContaining({ id: 'warm' }),
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('P-68 保存に失敗したら、理由をページの上に出して、編集は残す。もう一度押すと、理由を消してやり直す', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { onSave } = mount();
    open('調整');
    move('明るさ', 25);
    onSave.mockResolvedValueOnce({ error: '容量がいっぱいです。' });
    fireEvent.click(button('保存'));
    expect(await screen.findByRole('alert')).toHaveTextContent('容量がいっぱいです。');
    expect(slider('明るさ')).toHaveValue('25');
    // 絵を書き出せなかったとき（別のオリジンの絵など）は、既定の文を出す
    vi.mocked(renderImage).mockRejectedValueOnce(new Error('tainted'));
    fireEvent.click(button('保存'));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('保存できませんでした。もう一度お試しください。'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalled();
    fireEvent.click(button('保存'));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    error.mockRestore();
  });

  it('P-68 ヒストグラムは、調整のタブの間だけ、編集を掛けた絵から数える。読めない絵では、空のままにする', async () => {
    mount({ defaultValue: { filter: 'mono' } });
    expect(readImageHistogram).not.toHaveBeenCalled();
    open('調整');
    await waitFor(() => expect(readImageHistogram).toHaveBeenCalledTimes(1));
    expect(readImageHistogram).toHaveBeenLastCalledWith('/photo.jpg', { crop: FULL_CROP, adjustments: NO_ADJUSTMENTS, filter: expect.objectContaining({ id: 'mono' }) });
    await waitFor(() => expect(document.querySelectorAll('.g-histogram-area')).toHaveLength(1));
    vi.mocked(readImageHistogram).mockRejectedValueOnce(new Error('tainted'));
    move('明るさ', 10);
    await waitFor(() => expect(document.querySelectorAll('.g-histogram-area')).toHaveLength(0));
    expect(readImageHistogram).toHaveBeenLastCalledWith('/photo.jpg', expect.objectContaining({ adjustments: { ...NO_ADJUSTMENTS, brightness: 10 } }));
    open('フィルター');
    const calls = vi.mocked(readImageHistogram).mock.calls.length;
    fireEvent.click(screen.getByRole('radio', { name: 'セピア' }));
    await act(async () => undefined);
    expect(readImageHistogram).toHaveBeenCalledTimes(calls);
  });

  it('P-68 filters で並べるフィルターを替えられる。初めは 1 つ目で、保存にも同じフィルターを渡す', async () => {
    const filters = [
      { id: 'plain', label: 'そのまま', adjustments: {} },
      { id: 'film', label: 'フィルム', adjustments: { fade: 30, warmth: 20 } },
    ];
    const { onSave, onValueChange } = mount({ filters });
    open('フィルター');
    expect(screen.getAllByRole('radio').map((node) => node.parentElement?.textContent)).toEqual(['そのまま', 'フィルム']);
    expect(screen.getByRole('radio', { name: 'そのまま' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'フィルム' }));
    expect(last(onValueChange).filter).toBe('film');
    fireEvent.click(button('保存'));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(vi.mocked(renderImage).mock.calls[0]?.[1]?.filter).toBe(filters[1]);
  });

  it('P-68 actions は、元に戻す・やり直す・保存の前に置く。道筋・data-*・className を受ける', () => {
    mount({
      actions: <a href="/photos">やめる</a>,
      breadcrumbs: [{ label: '写真', href: '/photos' }, { label: '編集' }],
      className: 'mine',
      'data-testid': 'editor',
    });
    const root = screen.getByTestId('editor');
    expect(root).toHaveClass('g-photo-editor', 'mine');
    expect(within(root).getByRole('navigation').textContent).toContain('写真');
    const actions = [...root.querySelectorAll('.g-page-header a[href="/photos"]:not([aria-current]), .g-page-header button:not([role="tab"])')];
    expect(actions.map((node) => node.getAttribute('aria-label') ?? node.textContent).slice(-4)).toEqual(['やめる', '元に戻す', 'やり直す', '保存']);
  });

  it('P-68 文言は英語にできる（部品の文言は GassanProvider、ページの文言は SiteProvider）', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <SiteProvider name="Atlas" links={{ home: '/' }} labels={englishTemplateLabels}>
          <PhotoEditorPage title="Edit photo" src="/photo.jpg" alt="Lake" onSave={() => undefined} />
        </SiteProvider>
      </GassanProvider>,
    );
    fireEvent.load(screen.getByRole('img', { name: 'Lake' }));
    expect(within(screen.getByRole('tablist', { name: 'Editing tools' })).getAllByRole('tab').map((node) => node.textContent)).toEqual(['Crop', 'Adjust', 'Filters']);
    expect(within(screen.getByRole('radiogroup', { name: 'Aspect ratio' })).getByRole('radio', { name: 'Free' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Adjust' }));
    expect(screen.getByRole('button', { name: 'Show original colors' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Adjust' })).toBeInTheDocument();
  });

  it('P-68 CSS: 器が広いときは、調整とフィルターの面を絵の横に置く。切り抜きは 1 列のまま。列は器の幅まで', () => {
    // 根と、2 列になる器の形は、画像の生成（P-69）・描き直し（P-70）と同じ規則
    expect(templatesCss).toMatch(/:is\(\.g-photo-editor\b[^)]*\) \{ container-type: inline-size; display: grid; grid-template-columns: minmax\(0, 1fr\);/);
    expect(templatesCss).toMatch(/:is\(\.g-photo-editor-body, \.g-generation-body, \.g-inpaint-body\) \{ display: grid; grid-template-columns: minmax\(0, 1fr\); align-items: start; gap: 24px; \}/);
    expect(templatesCss).toMatch(/@container \(min-width: 52rem\) \{\s*\.g-photo-editor-body:not\(\[data-tool="crop"\]\) \{ grid-template-columns: minmax\(0, 1fr\) 20rem; \}\s*\}/);
    // 並びは、DOM の順のまま（見た目の順だけを入れ替えない）
    expect(templatesCss).not.toMatch(/\.g-photo-editor[^{]*\{[^}]*\border:/);
  });
});
