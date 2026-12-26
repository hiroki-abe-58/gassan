/**
 * 色の調整とフィルター（U-61 ImageAdjustPanel・U-62 ImageFilterPicker・U-63 ImagePreview・U-64 ImageHistogram）と、
 * その書き出し（renderImage の adjustments / filter・readImageHistogram）。
 *
 * jsdom は絵の画素もフィルターの描画も持たない。ここでは、式（色の行列）が画素をどう変えるか・部品が値をどう知らせるか・
 * フィルターを絵にどう結ぶかを見る。画面の色（SVG のフィルター）と書き出しの画素が同じになることは、
 * ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FULL_CROP,
  GassanProvider,
  IMAGE_FILTERS,
  ImageAdjustPanel,
  ImageCropper,
  ImageFilterPicker,
  ImageHistogram,
  ImagePreview,
  Modal,
  NO_ADJUSTMENTS,
  englishLabels,
  imageColorMatrix,
  readImageHistogram,
  renderImage,
  type ImageAdjustments,
  type ImageFilter,
  type ImageHistogramData,
} from '../src';
import { applyColorMatrix, colorMatrixValues, countHistogram } from '../src/internal/color-matrix';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** 絵の画素数。0 にすると、まだ読めていない絵になる。 */
let natural = { width: 400, height: 200 };

beforeEach(() => {
  natural = { width: 400, height: 200 };
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => natural.width });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => natural.height });
});

afterEach(() => {
  Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalWidth');
  Reflect.deleteProperty(HTMLImageElement.prototype, 'naturalHeight');
  vi.restoreAllMocks();
});

/** 1 画素（赤 100・緑 200・青 40）に、調整を掛けた色。 */
function adjusted(adjustments: Partial<ImageAdjustments>, filter?: ImageFilter): number[] {
  const data = new Uint8ClampedArray([100, 200, 40, 128]);
  const matrix = imageColorMatrix(adjustments, filter);
  if (matrix) applyColorMatrix(data, matrix);
  return [...data];
}

const slider = (name: string): HTMLInputElement => screen.getByRole('slider', { name });
/** スライダーの塗りの範囲（始まりと終わり）。 */
const fill = (name: string): string[] => {
  const track = slider(name).closest<HTMLElement>('.g-slider-track');
  return [track?.style.getPropertyValue('--g-fill-start') ?? '', track?.style.getPropertyValue('--g-fill-end') ?? ''];
};
/** 絵に結んだフィルターの values。結んでいなければ null。 */
function filterValues(image: HTMLElement): string | null {
  const id = /^url\("#(.+)"\)$/.exec(image.style.filter)?.[1];
  if (!id) return null;
  return document.getElementById(id)?.querySelector('feColorMatrix')?.getAttribute('values') ?? null;
}

/** 段ごとの数が全部 0 の分布に、いくつかの段だけ数を入れる。 */
function histogram(luma: Record<number, number>, total: number): ImageHistogramData {
  const bins = (values: Record<number, number> = {}): number[] => Array.from({ length: 256 }, (_, level) => values[level] ?? 0);
  return { red: bins({ 10: 4 }), green: bins({ 20: 2 }), blue: bins({ 30: 1 }), luma: bins(luma), total };
}

describe('色の行列 / U-61', () => {
  it('U-61 調整が全部 0 のとき、行列は無い（何もしない）。範囲の外の値は端に寄せ、数でない値は 0 として扱う', () => {
    expect(imageColorMatrix()).toBeNull();
    expect(imageColorMatrix(NO_ADJUSTMENTS, { id: 'none', adjustments: {} })).toBeNull();
    expect(imageColorMatrix({ brightness: Number.NaN })).toBeNull();
    expect(imageColorMatrix({ brightness: 500 })).toEqual(imageColorMatrix({ brightness: 100 }));
    // フェードとセピアは、0 より下が無い
    expect(imageColorMatrix({ fade: -50, sepia: -50 })).toBeNull();
  });

  it('U-61 明るさ・コントラスト・彩度・色温度・色かぶり・フェード・セピアは、それぞれの式で画素を変える。透けは変えない', () => {
    // 明るさ: 0.5〜1.5 倍（255 で頭打ち）
    expect(adjusted({ brightness: 100 })).toEqual([150, 255, 60, 128]);
    expect(adjusted({ brightness: -100 })).toEqual([50, 100, 20, 128]);
    // コントラスト: 中間の灰色（127.5）を軸に、傾き 1.5（0 で底打ち）
    expect(adjusted({ contrast: 100 })).toEqual([86, 236, 0, 128]);
    // 彩度 -100 は、輝度だけのモノクロ
    expect(adjusted({ saturation: -100 })).toEqual([167, 167, 167, 128]);
    // 色温度: 赤を上げて青を下げる。色かぶり: 正で緑を下げ（マゼンタ寄り）、負で上げる
    expect(adjusted({ warmth: 100 })).toEqual([125, 200, 30, 128]);
    expect(adjusted({ tint: 100 })).toEqual([100, 150, 40, 128]);
    expect(adjusted({ tint: -100 })).toEqual([100, 250, 40, 128]);
    // フェード: 黒を持ち上げて、白を下げる
    expect(adjusted({ fade: 100 })).toEqual([121, 191, 79, 128]);
    expect(adjusted({ sepia: 100 })).toEqual([201, 179, 139, 128]);
  });

  it('U-61 フィルターを先に、調整を後に掛ける。調整の中では、彩度の後に色温度が掛かる', () => {
    const mono = IMAGE_FILTERS.find((filter) => filter.id === 'mono');
    // モノクロにしてから暖かくするので、赤 > 緑 > 青になる（逆の順なら、3 つとも同じ灰色）
    const [red = 0, green = 0, blue = 0] = adjusted({ warmth: 100 }, mono);
    expect(red).toBeGreaterThan(green);
    expect(green).toBeGreaterThan(blue);
    const [r = 0, , b = 0] = adjusted({ saturation: -100, warmth: 100 });
    expect(r).toBeGreaterThan(b);
    // 組み込みは 7 つで、1 つ目は「なし」
    expect(IMAGE_FILTERS.map((filter) => filter.id)).toEqual(['none', 'vivid', 'warm', 'cool', 'fade', 'mono', 'sepia']);
  });

  it('U-61 画面に置く SVG のフィルターの values は、同じ行列の 4 行 × 5 列（透けの行は、そのまま）', () => {
    expect(colorMatrixValues(imageColorMatrix({ brightness: 100 }) ?? [])).toBe('1.5 0 0 0 0 0 1.5 0 0 0 0 0 1.5 0 0 0 0 0 1 0');
    // 切片は、0〜1 のまま 5 列目に入る
    expect(colorMatrixValues(imageColorMatrix({ fade: 100 }) ?? [])).toBe('0.7 0 0 0 0.2 0 0.7 0 0 0.2 0 0 0.7 0 0.2 0 0 0 1 0');
  });
});

describe('スライダーの塗りの起点 / I-10', () => {
  it('I-10 origin を渡すと、起点から値までを塗る。値が起点より小さいときは、値から起点まで', () => {
    render(<Modal.Slider aria-label="左右のバランス" min={-50} max={50} origin={0} defaultValue={25} />);
    expect(fill('左右のバランス')).toEqual(['50%', '75%']);
    fireEvent.change(slider('左右のバランス'), { target: { value: '-30' } });
    expect(fill('左右のバランス')).toEqual(['20%', '50%']);
  });
});

describe('色の調整のパネル / U-61', () => {
  it('U-61 器は名前のあるまとまりで、7 つのスライダーを名前つきで並べる。0 を中心にした値は 0 から塗り、正の値に + を付けて読む', () => {
    render(<ImageAdjustPanel label="色の調整" defaultValue={{ brightness: 20, saturation: -60, fade: 40 }} />);
    const panel = screen.getByRole('group', { name: '色の調整' });
    expect(within(panel).getAllByRole('slider')).toHaveLength(7);
    expect(
      within(panel)
        .getAllByRole('slider')
        .map((input) => document.getElementById(input.getAttribute('aria-labelledby') ?? '')?.textContent),
    ).toEqual(['明るさ', 'コントラスト', '彩度', '色温度', '色かぶり', 'フェード', 'セピア']);
    expect(slider('明るさ')).toHaveAttribute('min', '-100');
    expect(slider('明るさ')).toHaveAttribute('max', '100');
    expect(slider('明るさ')).toHaveAttribute('aria-valuetext', '+20');
    expect(slider('彩度')).toHaveAttribute('aria-valuetext', '-60');
    expect(slider('コントラスト')).toHaveAttribute('aria-valuetext', '0');
    expect(fill('明るさ')).toEqual(['50%', '60%']);
    expect(fill('彩度')).toEqual(['20%', '50%']);
    expect(fill('コントラスト')).toEqual(['50%', '50%']);
    // フェードとセピアは 0〜100。左の端から塗り、符号は付けない
    expect(slider('フェード')).toHaveAttribute('min', '0');
    expect(slider('フェード')).not.toHaveAttribute('aria-valuetext');
    expect(fill('フェード')).toEqual(['0%', '40%']);
    // 値は、スライダーの横にも出す
    expect([...panel.querySelectorAll('.g-slider-value')].map((value) => value.textContent)).toEqual(['+20', '0', '-60', '0', '0', '40', '0']);
  });

  it('U-61 スライダーを動かすと、全部の項目が入った値で知らせる。リセットは 0 に戻す', () => {
    const onValueChange = vi.fn();
    render(<ImageAdjustPanel label="色の調整" onValueChange={onValueChange} />);
    fireEvent.change(slider('コントラスト'), { target: { value: '35' } });
    expect(onValueChange).toHaveBeenLastCalledWith({ ...NO_ADJUSTMENTS, contrast: 35 });
    fireEvent.change(slider('セピア'), { target: { value: '80' } });
    expect(onValueChange).toHaveBeenLastCalledWith({ ...NO_ADJUSTMENTS, contrast: 35, sepia: 80 });
    fireEvent.click(screen.getByRole('button', { name: 'リセット' }));
    expect(onValueChange).toHaveBeenLastCalledWith(NO_ADJUSTMENTS);
    expect(slider('コントラスト').valueAsNumber).toBe(0);
    // 戻すものが無くても、押せるまま（押した後に、フォーカスの行き場を無くさない）
    expect(screen.getByRole('button', { name: 'リセット' })).toBeEnabled();
  });

  it('U-61 controls で、出すスライダーと順を決める。出していない項目の値は、動かしてもリセットしても、そのまま返す', () => {
    const onValueChange = vi.fn();
    render(<ImageAdjustPanel label="明るさとコントラスト" controls={['contrast', 'brightness']} defaultValue={{ brightness: 10, sepia: 30 }} onValueChange={onValueChange} />);
    expect(screen.getAllByRole('slider').map((input) => document.getElementById(input.getAttribute('aria-labelledby') ?? '')?.textContent)).toEqual(['コントラスト', '明るさ']);
    fireEvent.change(slider('コントラスト'), { target: { value: '5' } });
    expect(onValueChange).toHaveBeenLastCalledWith({ ...NO_ADJUSTMENTS, brightness: 10, contrast: 5, sepia: 30 });
    fireEvent.click(screen.getByRole('button', { name: 'リセット' }));
    expect(onValueChange).toHaveBeenLastCalledWith({ ...NO_ADJUSTMENTS, sepia: 30 });
  });

  it('U-61 value を渡すと制御になり、渡された値だけを映す。disabled は、スライダーとリセットを止める', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ImageAdjustPanel label="色の調整" value={{ warmth: 40 }} onValueChange={onValueChange} />);
    fireEvent.change(slider('色温度'), { target: { value: '70' } });
    expect(onValueChange).toHaveBeenLastCalledWith({ ...NO_ADJUSTMENTS, warmth: 70 });
    expect(slider('色温度').valueAsNumber).toBe(40);
    rerender(<ImageAdjustPanel label="色の調整" value={{ warmth: 70 }} onValueChange={onValueChange} disabled />);
    expect(slider('色温度').valueAsNumber).toBe(70);
    for (const input of screen.getAllByRole('slider')) expect(input).toBeDisabled();
    expect(screen.getByRole('button', { name: 'リセット' })).toBeDisabled();
  });

  it('U-61 数でない値と抜けている項目は 0、範囲の外の値は端として扱う。スライダー・横の字・知らせる値をそろえる', () => {
    const onValueChange = vi.fn();
    const broken: Partial<ImageAdjustments> = { ...NO_ADJUSTMENTS, saturation: Number.NaN, brightness: 500, fade: -20 };
    delete broken.contrast;
    render(<ImageAdjustPanel label="色の調整" value={broken} onValueChange={onValueChange} />);
    expect(['明るさ', 'コントラスト', '彩度', 'フェード'].map((name) => slider(name).valueAsNumber)).toEqual([100, 0, 0, 0]);
    expect(slider('明るさ')).toHaveAttribute('aria-valuetext', '+100');
    expect(slider('彩度')).toHaveAttribute('aria-valuetext', '0');
    expect([...document.querySelectorAll('.g-adjust .g-slider-value')].map((value) => value.textContent)).toEqual(['+100', '0', '0', '0', '0', '0', '0']);
    // ほかの項目を動かしても、直した値で知らせる（数でない値・範囲の外の値を、そのまま返さない）
    fireEvent.change(slider('セピア'), { target: { value: '80' } });
    expect(onValueChange).toHaveBeenLastCalledWith({ ...NO_ADJUSTMENTS, brightness: 100, sepia: 80 });
  });

  it('U-61 スライダーとリセットの名前は、文言の表から出す（英語）', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <ImageAdjustPanel label="Color adjustments" />
      </GassanProvider>,
    );
    expect(screen.getAllByRole('slider').map((input) => document.getElementById(input.getAttribute('aria-labelledby') ?? '')?.textContent)).toEqual([
      'Brightness',
      'Contrast',
      'Saturation',
      'Warmth',
      'Tint',
      'Fade',
      'Sepia',
    ]);
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
  });
});

describe('フィルターの選択 / U-62', () => {
  const radio = (name: string): HTMLInputElement => screen.getByRole('radio', { name });
  const thumb = (name: string): HTMLImageElement => {
    const image = radio(name).closest('.g-filter')?.querySelector<HTMLImageElement>('.g-filter-image');
    if (!image) throw new Error('見本が無い');
    return image;
  };

  it('U-62 器は名前のある radiogroup で、組み込みの 7 つを名前つきの radio で並べる。初めは 1 つ目を選んでいる', () => {
    render(<ImageFilterPicker label="フィルター" src="/photo.jpg" />);
    const group = screen.getByRole('radiogroup', { name: 'フィルター' });
    const radios = within(group).getAllByRole<HTMLInputElement>('radio');
    expect(radios.map((input) => input.closest('label')?.querySelector('.g-filter-name')?.textContent)).toEqual(['なし', 'ビビッド', 'ウォーム', 'クール', 'フェード', 'モノクロ', 'セピア']);
    expect(radios.map((input) => input.checked)).toEqual([true, false, false, false, false, false, false]);
    // 1 つの束（矢印キーで移る）
    expect(new Set(radios.map((input) => input.name)).size).toBe(1);
    expect(radio('モノクロ')).toHaveAttribute('value', 'mono');
  });

  it('U-62 見本は、編集している絵にフィルターを掛けて見せる飾り。「なし」には、フィルターを置かない', () => {
    render(<ImageFilterPicker label="フィルター" src="/photo.jpg" crossOrigin="anonymous" />);
    expect(thumb('ビビッド')).toHaveAttribute('src', '/photo.jpg');
    expect(thumb('ビビッド')).toHaveAttribute('alt', '');
    expect(thumb('ビビッド')).toHaveAttribute('crossorigin', 'anonymous');
    expect(thumb('なし').style.filter).toBe('');
    expect(radio('なし').closest('.g-filter')?.querySelector('svg.g-color-filter')).toBeNull();
    const vivid = IMAGE_FILTERS.find((filter) => filter.id === 'vivid');
    expect(filterValues(thumb('ビビッド'))).toBe(colorMatrixValues(imageColorMatrix(vivid?.adjustments) ?? []));
    // フィルターの入れ物は、読み上げない。色は sRGB のまま計算させる（書き出しと同じ色にするため）
    const holder = radio('ビビッド').closest('.g-filter')?.querySelector('svg.g-color-filter');
    expect(holder).toHaveAttribute('aria-hidden', 'true');
    expect(holder?.querySelector('filter')).toHaveAttribute('color-interpolation-filters', 'sRGB');
    // フィルターごとに、別の id
    expect(thumb('ビビッド').style.filter).not.toBe(thumb('セピア').style.filter);
  });

  it('U-62 選ぶと、id とフィルターで知らせる。自分のフィルターは label を名前にし、label が無ければ id を出す', () => {
    const onValueChange = vi.fn();
    const dusk: ImageFilter = { id: 'dusk', label: '夕暮れ', adjustments: { warmth: 30, fade: 25 } };
    render(<ImageFilterPicker label="フィルター" src="/photo.jpg" filters={[...IMAGE_FILTERS, dusk, { id: 'x-1', adjustments: { tint: 10 } }]} onValueChange={onValueChange} />);
    fireEvent.click(radio('モノクロ'));
    expect(onValueChange).toHaveBeenLastCalledWith('mono', { id: 'mono', adjustments: { saturation: -100, contrast: 15 } });
    expect(radio('モノクロ')).toBeChecked();
    fireEvent.click(radio('夕暮れ'));
    expect(onValueChange).toHaveBeenLastCalledWith('dusk', dusk);
    expect(radio('x-1')).toBeInTheDocument();
  });

  it('U-62 value を渡すと制御になる。defaultValue・name・disabled を受け取る', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<ImageFilterPicker label="フィルター" src="/photo.jpg" value="warm" onValueChange={onValueChange} />);
    expect(radio('ウォーム')).toBeChecked();
    fireEvent.click(radio('クール'));
    expect(onValueChange).toHaveBeenLastCalledWith('cool', expect.objectContaining({ id: 'cool' }));
    expect(radio('ウォーム')).toBeChecked();
    rerender(<ImageFilterPicker label="フィルター" src="/photo.jpg" value="cool" onValueChange={onValueChange} />);
    expect(radio('クール')).toBeChecked();
    rerender(<ImageFilterPicker label="絞り込みではないフィルター" src="/photo.jpg" defaultValue="sepia" name="look" disabled />);
    for (const input of screen.getAllByRole('radio')) {
      expect(input).toBeDisabled();
      expect(input).toHaveAttribute('name', 'look');
    }
  });

  it('U-62 組み込みのフィルターの名前は、文言の表から出す（英語）', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <ImageFilterPicker label="Filter" src="/photo.jpg" />
      </GassanProvider>,
    );
    expect(screen.getAllByRole('radio').map((input) => input.closest('label')?.querySelector('.g-filter-name')?.textContent)).toEqual(['None', 'Vivid', 'Warm', 'Cool', 'Fade', 'Mono', 'Sepia']);
  });
});

describe('編集を掛けた絵の表示 / U-63', () => {
  const box = (): HTMLElement => {
    const element = document.querySelector<HTMLElement>('.g-image-preview');
    if (!element) throw new Error('箱が無い');
    return element;
  };
  const sheet = (): HTMLElement => box().querySelector<HTMLElement>('.g-image-preview-sheet') as HTMLElement;

  it('U-63 絵が読めるまでは、比率を出さない。読めたら、箱を絵の比率にする。絵を替えたら、読めるまで戻す', () => {
    natural = { width: 0, height: 0 };
    const { rerender } = render(<ImagePreview src="/photo.jpg" alt="湖と山" />);
    expect(box()).toHaveAttribute('data-loading');
    expect(box().style.getPropertyValue('--g-preview-ratio')).toBe('');
    natural = { width: 400, height: 200 };
    fireEvent.load(screen.getByRole('img', { name: '湖と山' }));
    expect(box()).not.toHaveAttribute('data-loading');
    expect(box().style.getPropertyValue('--g-preview-ratio')).toBe('2');
    // 切り抜きが無ければ、紙は箱と同じ大きさ
    expect(sheet().style.inlineSize).toBe('100%');
    expect(sheet().style.left).toBe('0%');
    expect(screen.getByRole('img', { name: '湖と山' })).toHaveAttribute('draggable', 'false');
    natural = { width: 0, height: 0 };
    rerender(<ImagePreview src="/other.jpg" alt="湖と山" />);
    expect(box()).toHaveAttribute('data-loading');
  });

  it('U-63 切り抜きは、箱を範囲の比率にして、中の紙を広げてずらす。回転と反転は、絵に掛ける', () => {
    const { rerender } = render(<ImagePreview src="/photo.jpg" alt="湖と山" crop={{ ...FULL_CROP, x: 0.25, y: 0.5, width: 0.5, height: 0.25 }} />);
    // 400×200 の絵の、200×50 の範囲
    expect(box().style.getPropertyValue('--g-preview-ratio')).toBe('4');
    expect(sheet().style.inlineSize).toBe('200%');
    expect(sheet().style.blockSize).toBe('400%');
    expect(sheet().style.left).toBe('-50%');
    expect(sheet().style.top).toBe('-200%');
    const image = screen.getByRole('img', { name: '湖と山' });
    expect(image.style.transform).toBe('translate(-50%, -50%) rotate(0deg) scale(1, 1)');
    // 90 度に回した絵は 200×400。その全体を出すので、箱は縦長になり、絵の幅は箱の高さに当たる
    rerender(<ImagePreview src="/photo.jpg" alt="湖と山" crop={{ ...FULL_CROP, rotate: 90, flipX: true }} />);
    expect(box().style.getPropertyValue('--g-preview-ratio')).toBe('0.5');
    expect(image.style.transform).toBe('translate(-50%, -50%) rotate(90deg) scale(-1, 1)');
    expect(image.style.inlineSize).toBe('200%');
  });

  it('U-63 色の調整とフィルターは、SVG のフィルターにして絵に結ぶ。何も変えないときは、フィルターを置かない', () => {
    const sepia = IMAGE_FILTERS.find((filter) => filter.id === 'sepia');
    const { rerender } = render(<ImagePreview src="/photo.jpg" alt="湖と山" adjustments={NO_ADJUSTMENTS} />);
    const image = screen.getByRole('img', { name: '湖と山' });
    expect(image.style.filter).toBe('');
    expect(box().querySelector('svg.g-color-filter')).toBeNull();
    rerender(<ImagePreview src="/photo.jpg" alt="湖と山" adjustments={{ brightness: 100 }} />);
    expect(filterValues(image)).toBe('1.5 0 0 0 0 0 1.5 0 0 0 0 0 1.5 0 0 0 0 0 1 0');
    rerender(<ImagePreview src="/photo.jpg" alt="湖と山" adjustments={{ brightness: 100 }} filter={sepia} />);
    expect(filterValues(image)).toBe(colorMatrixValues(imageColorMatrix({ brightness: 100 }, sepia) ?? []));
  });
});

describe('切り抜きに色を掛けて見せる / U-60', () => {
  it('U-60 adjustments と filter を渡すと、絵に掛けて見せる。切り抜きの値は変えない', () => {
    const onValueChange = vi.fn();
    render(<ImageCropper label="写真の切り抜き" src="/photo.jpg" alt="湖と山" adjustments={{ contrast: 100 }} filter={IMAGE_FILTERS[5]} onValueChange={onValueChange} />);
    const image = screen.getByRole('img', { name: '湖と山' });
    expect(filterValues(image)).toBe(colorMatrixValues(imageColorMatrix({ contrast: 100 }, IMAGE_FILTERS[5]) ?? []));
    // 回した絵の置き方は、そのまま
    expect(image.style.transform).toBe('translate(-50%, -50%) rotate(0deg) scale(1, 1)');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('ヒストグラム / U-64', () => {
  const chart = (name = 'ヒストグラム'): HTMLElement => screen.getByRole('img', { name });
  /** 面の線の、段ごとの高さ（0〜100。上が 0）。 */
  const tops = (path: Element): number[] => [...(path.getAttribute('d') ?? '').matchAll(/V([\d.]+)H/g)].map((match) => Number(match[1]));

  it('U-64 図は名前のある絵として読ませる。分布がまだ無いときは、線も説明も出さない', () => {
    const { rerender } = render(<ImageHistogram label="ヒストグラム" data={null} />);
    expect(chart().querySelectorAll('.g-histogram-area')).toHaveLength(0);
    expect(chart()).not.toHaveAttribute('aria-describedby');
    expect(chart().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    // 透けきった絵（数えた画素が 0）も、同じ
    rerender(<ImageHistogram label="ヒストグラム" data={histogram({}, 0)} />);
    expect(chart().querySelectorAll('.g-histogram-area')).toHaveLength(0);
    expect(chart()).not.toHaveAttribute('aria-describedby');
  });

  it('U-64 既定は輝度の 1 本。山のいちばん高い所を図の上の端にして、真っ黒・真っ白の段（両端）は目盛りに入れない', () => {
    render(<ImageHistogram label="ヒストグラム" data={histogram({ 0: 900, 100: 50, 200: 25, 255: 25 }, 1000)} />);
    const areas = chart().querySelectorAll('.g-histogram-area');
    expect(areas).toHaveLength(1);
    expect(areas[0]).toHaveAttribute('data-channel', 'luma');
    const heights = tops(areas[0] as Element);
    expect(heights).toHaveLength(256);
    // 目盛りは、両端を除いた最大（100 の段の 50）。それを超える両端は、上の端で頭打ち
    expect(heights[100]).toBe(0);
    expect(heights[200]).toBe(50);
    expect(heights[0]).toBe(0);
    expect(heights[255]).toBe(50);
    expect(heights[50]).toBe(100);
    expect(chart().querySelector('svg')).toHaveAttribute('preserveAspectRatio', 'none');
  });

  it('U-64 channels="rgb" は、赤・緑・青の 3 本を、同じ目盛りで重ねる', () => {
    render(<ImageHistogram label="ヒストグラム" data={histogram({ 100: 7 }, 7)} channels="rgb" />);
    const areas = [...chart().querySelectorAll('.g-histogram-area')];
    expect(areas.map((area) => area.getAttribute('data-channel'))).toEqual(['red', 'green', 'blue']);
    // 目盛りは 3 本の中の最大（赤の 4）
    expect(tops(areas[0] as Element)[10]).toBe(0);
    expect(tops(areas[1] as Element)[20]).toBe(50);
    expect(tops(areas[2] as Element)[30]).toBe(75);
  });

  it('U-64 説明は、輝度で見た暗い所・中間・明るい所の割合。足して 100 にする', () => {
    const { rerender } = render(<ImageHistogram label="ヒストグラム" data={histogram({ 0: 1, 84: 1, 85: 1, 169: 2, 170: 1, 255: 0 }, 6)} />);
    // 暗い所 2 / 6、中間 3 / 6、明るい所 1 / 6
    expect(chart()).toHaveAccessibleDescription('暗い所 33%、中間 50%、明るい所 17%');
    rerender(
      <GassanProvider labels={englishLabels}>
        <ImageHistogram label="Histogram" data={histogram({ 10: 1, 100: 1, 200: 1 }, 3)} />
      </GassanProvider>,
    );
    // 33 + 33 では 100 に足りないぶんは、明るい所に寄せる
    expect(chart('Histogram')).toHaveAccessibleDescription('Shadows 33%, midtones 33%, highlights 34%');
  });

  it('U-64 割合は、丸めても 0% を下回らない（足して 100 のまま）。山の無い分布は、線を描かない', () => {
    // 暗い所 101 / 200（50.5 → 51）、中間 99 / 200（49.5 → 50）。そのまま引くと、明るい所が -1 になる
    const { rerender } = render(<ImageHistogram label="ヒストグラム" data={histogram({ 10: 101, 100: 99 }, 200)} />);
    expect(chart()).toHaveAccessibleDescription('暗い所 51%、中間 49%、明るい所 0%');
    // 数えた画素はあるのに、段がどれも 0（数えた側の食い違い）。高さを決められないので、線は出さない
    rerender(<ImageHistogram label="ヒストグラム" data={histogram({}, 10)} />);
    expect(chart().querySelectorAll('.g-histogram-area')).toHaveLength(0);
    rerender(<ImageHistogram label="ヒストグラム" data={{ ...histogram({}, 10), red: histogram({}, 0).luma }} channels="rgb" />);
    expect([...chart().querySelectorAll('.g-histogram-area')].every((area) => !(area.getAttribute('d') ?? '').includes('NaN'))).toBe(true);
  });

  it('U-64 countHistogram は、赤・緑・青と輝度を段ごとに数える。透けきった画素は数えない', () => {
    const data = countHistogram(new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 128, 10, 20, 30, 0]));
    expect(data.total).toBe(3);
    expect(data.red[255]).toBe(2);
    expect(data.red[0]).toBe(1);
    expect(data.green[0]).toBe(2);
    expect(data.blue[255]).toBe(1);
    // 赤だけの画素の輝度は、0.2126 × 255
    expect(data.luma[54]).toBe(1);
    expect(data.luma[0]).toBe(1);
    expect(data.luma[255]).toBe(1);
    expect(data.red[10]).toBe(0);
  });
});

describe('色の調整の書き出し / U-61・U-64', () => {
  /** キャンバスの呼び出しを、順に記録する。画素は 1 つ（赤 100・緑 200・青 40）。 */
  function canvas(): { calls: string[]; put: Uint8ClampedArray[]; made: HTMLCanvasElement[]; context: { globalCompositeOperation: string; fillStyle: string } } {
    const calls: string[] = [];
    const put: Uint8ClampedArray[] = [];
    const made: HTMLCanvasElement[] = [];
    const record = (name: string) => (): void => {
      calls.push(name);
    };
    const context = {
      fillStyle: '',
      imageSmoothingQuality: '',
      globalCompositeOperation: 'source-over',
      save: record('save'),
      restore: record('restore'),
      fillRect: record('fillRect'),
      scale: record('scale'),
      translate: record('translate'),
      rotate: record('rotate'),
      drawImage: record('drawImage'),
      getImageData: (): { data: Uint8ClampedArray } => {
        calls.push('getImageData');
        return { data: new Uint8ClampedArray([100, 200, 40, 255]) };
      },
      putImageData: (pixels: { data: Uint8ClampedArray }): void => {
        calls.push('putImageData');
        put.push(pixels.data);
      },
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
      made.push(this);
      return context as unknown as CanvasRenderingContext2D;
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback, type) => callback(new Blob(['x'], { type })));
    return { calls, put, made, context };
  }

  it('U-61 renderImage は、絵を描いてから色の行列を画素に掛ける。地は、その後で絵の下に敷く（地には掛けない）', async () => {
    const { calls, put, context } = canvas();
    const source = Object.assign(document.createElement('canvas'), { width: 400, height: 200 });
    await renderImage(source, { adjustments: { brightness: 100 }, type: 'image/jpeg' });
    expect(calls).toEqual(['save', 'scale', 'translate', 'rotate', 'scale', 'drawImage', 'restore', 'getImageData', 'putImageData', 'fillRect']);
    expect([...(put[0] ?? [])]).toEqual([150, 255, 60, 255]);
    expect(context.globalCompositeOperation).toBe('destination-over');
    expect(context.fillStyle).toBe('#fff');
    // フィルターも同じ道を通る
    calls.length = 0;
    await renderImage(source, { filter: IMAGE_FILTERS[5], adjustments: { warmth: 100 } });
    expect(calls).toEqual(['save', 'scale', 'translate', 'rotate', 'scale', 'drawImage', 'restore', 'getImageData', 'putImageData']);
    expect([...(put[1] ?? [])]).toEqual(adjusted({ warmth: 100 }, IMAGE_FILTERS[5]).slice(0, 3).concat(255));
  });

  it('U-61 renderImage は、色を変えないとき（調整が全部 0）には、画素を読み書きしない', async () => {
    const { calls } = canvas();
    const source = Object.assign(document.createElement('canvas'), { width: 400, height: 200 });
    await renderImage(source, { adjustments: NO_ADJUSTMENTS, filter: IMAGE_FILTERS[0] });
    expect(calls).not.toContain('getImageData');
    expect(calls).not.toContain('putImageData');
  });

  it('U-64 readImageHistogram は、編集を掛けた絵を、長い辺 256 画素に縮めてから数える', async () => {
    const { calls, made } = canvas();
    const source = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 });
    const data = await readImageHistogram(source, { adjustments: { brightness: 100 } });
    expect(made[0]?.width).toBe(256);
    expect(made[0]?.height).toBe(128);
    // 色を掛けてから、もう 1 度読んで数える
    expect(calls).toEqual(['save', 'scale', 'translate', 'rotate', 'scale', 'drawImage', 'restore', 'getImageData', 'putImageData', 'getImageData']);
    expect(data.total).toBe(1);
    expect(data.red[100]).toBe(1);
    // 小さい絵は、広げない
    const small = Object.assign(document.createElement('canvas'), { width: 100, height: 50 });
    await readImageHistogram(small);
    expect(made[1]?.width).toBe(100);
  });
});

describe('色の調整の CSS / U-61〜U-64', () => {
  it('U-61 CSS: フィルターの入れ物は、大きさを持たせずに置く（display: none にしない）。パネルは器の幅で、名前とスライダーを横に並べる', () => {
    expect(css).toMatch(/\.g-color-filter \{ position: absolute; inline-size: 0; block-size: 0; pointer-events: none; \}/);
    expect(css).not.toMatch(/\.g-color-filter \{[^}]*display: none/);
    expect(css).toMatch(/\.g-adjust \{ container-type: inline-size;/);
    expect(css).toMatch(/@container \(min-width: 30rem\) \{\s*\.g-adjust-row \{ grid-template-columns: 8rem minmax\(0, 1fr\); gap: 12px; \}/);
    // 値の幅を先に取る（値で、スライダーの長さが変わらない）
    expect(css).toMatch(/\.g-adjust-row \.g-slider-value \{ min-inline-size: 4ch; \}/);
  });

  it('U-62 CSS: radio は面いっぱいに重ねる。選んでいることは、色のほかに、印と名前の太さでも示す。フォーカスの輪は見本に出す', () => {
    expect(css).toMatch(/\.g-filter-input \{ position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; \}/);
    expect(css).toMatch(/\.g-filter:has\(> \.g-filter-input:checked\) > \.g-filter-thumb \{ box-shadow: 0 0 0 3px var\(--g-accent\); \}/);
    expect(css).toMatch(/\.g-filter:has\(> \.g-filter-input:checked\) \.g-filter-check \{ visibility: visible; \}/);
    expect(css).toMatch(/\.g-filter:has\(> \.g-filter-input:checked\) > \.g-filter-name \{ font-weight: 650; \}/);
    expect(css).toMatch(/\.g-filter:has\(> \.g-filter-input:focus-visible\) > \.g-filter-thumb \{ outline: 2px solid var\(--g-focus\); outline-offset: 5px; \}/);
    expect(css).toMatch(/\.g-filters \{ display: grid; grid-template-columns: repeat\(auto-fill, minmax\(4\.5rem, 1fr\)\);/);
    // 強制カラーでは影（選んだ枠）が消えるので、印の地を残す
    expect(css).toMatch(/\.g-filter-check \{ forced-color-adjust: none; background: Highlight; color: HighlightText; \}/);
  });

  it('U-63 CSS: 箱は切り抜いた後の絵の比率で、はみ出す紙を切る。絵の位置は割合なので、文書の向きで入れ替えない', () => {
    expect(css).toMatch(
      /\.g-image-preview \{[^}]*direction: ltr;[^}]*overflow: hidden;[^}]*inline-size: min\(100%, calc\(var\(--g-image-preview-max-block-size, 26rem\) \* var\(--g-preview-ratio, 1\)\)\);[^}]*aspect-ratio: var\(--g-preview-ratio, auto\);/,
    );
    expect(css).toMatch(/\.g-image-preview:not\(\[data-loading\]\) > \.g-image-preview-sheet \{ position: absolute; \}/);
    expect(css).toMatch(/\.g-image-preview:not\(\[data-loading\]\) \.g-image-preview-image \{ position: absolute; top: 50%; left: 50%; \}/);
  });

  it('U-64 CSS: 横は暗い〜明るいの軸なので、文書の向きで入れ替えない。輝度は文字の色で、赤・緑・青はその色で塗る', () => {
    expect(css).toMatch(/\.g-histogram \{ direction: ltr;/);
    expect(css).toMatch(/\.g-histogram-area \{ fill: currentColor; fill-opacity: 0\.6; \}/);
    // 文字の色を混ぜて、明るい地では濃く、暗い地では明るくする（地との差は、ヘッドレス Chrome で測る）
    expect(css).toMatch(/\.g-histogram-area\[data-channel="red"\] \{ fill: color-mix\(in srgb, #e5484d 65%, var\(--g-fg\)\); \}/);
    expect(css).toMatch(/\.g-histogram-area:not\(\[data-channel="luma"\]\) \{ fill-opacity: 0\.8; \}/);
  });
});
