/**
 * レイヤーの一覧（U-65 LayerPanel・flattenLayers）と、マスクのブラシ（U-66 MaskPainter・renderMask）。
 *
 * jsdom はキャンバスの画素を持たない。ここでは、線をキャンバスへどう描くか（呼び出しの列）・部品が値をどう知らせるか・
 * キーとポインタでどう動くかを見る。塗った線と書き出したマスクの画素が合うこと、重ねた絵の色は、
 * ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, LayerPanel, MaskPainter, englishLabels, flattenLayers, renderMask, type ImageLayer, type LayerChange, type MaskStroke } from '../src';
import { maskPoint, paintMask } from '../src/internal/mask';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** キャンバスへの呼び出しの記録。 */
interface Recorded {
  calls: string[];
  /** 塗りつぶし（fillRect）ごとの、合成の仕方と色。 */
  floods: { operation: string; color: string }[];
  /** 絵を描く（drawImage）ごとの、絵の幅と不透明度と、描いた先の大きさ。 */
  draws: { source: number; alpha: number; width: number; height: number }[];
  /** 線（stroke）と点（fill）ごとの、合成の仕方・色・太さ。 */
  marks: { operation: string; color: string; lineWidth: number }[];
  made: HTMLCanvasElement[];
}

/** キャンバスを、呼び出しを記録する偽物に替える。available を false にすると、2D を使えない環境になる。 */
function mockCanvas(available = true): Recorded {
  const recorded: Recorded = { calls: [], floods: [], draws: [], marks: [], made: [] };
  const fixed = (value: number): string => String(Math.round(value * 100) / 100);
  const context = {
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    imageSmoothingQuality: 'low',
    clearRect: (): void => {
      recorded.calls.push('clearRect');
    },
    beginPath: (): void => {
      recorded.calls.push('beginPath');
    },
    moveTo: (x: number, y: number): void => {
      recorded.calls.push(`moveTo ${fixed(x)},${fixed(y)}`);
    },
    lineTo: (x: number, y: number): void => {
      recorded.calls.push(`lineTo ${fixed(x)},${fixed(y)}`);
    },
    arc: (x: number, y: number, radius: number): void => {
      recorded.calls.push(`arc ${fixed(x)},${fixed(y)} r${fixed(radius)}`);
    },
    stroke(this: { globalCompositeOperation: string; strokeStyle: string; lineWidth: number }): void {
      recorded.calls.push('stroke');
      recorded.marks.push({ operation: this.globalCompositeOperation, color: this.strokeStyle, lineWidth: this.lineWidth });
    },
    fill(this: { globalCompositeOperation: string; fillStyle: string; lineWidth: number }): void {
      recorded.calls.push('fill');
      recorded.marks.push({ operation: this.globalCompositeOperation, color: this.fillStyle, lineWidth: this.lineWidth });
    },
    fillRect(this: { globalCompositeOperation: string; fillStyle: string }): void {
      recorded.calls.push('fillRect');
      recorded.floods.push({ operation: this.globalCompositeOperation, color: this.fillStyle });
    },
    drawImage(this: { globalAlpha: number }, image: { width: number }, _x: number, _y: number, width: number, height: number): void {
      recorded.calls.push('drawImage');
      recorded.draws.push({ source: image.width, alpha: this.globalAlpha, width, height });
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    recorded.made.push(this);
    return available ? (context as unknown as CanvasRenderingContext2D) : null;
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback, type) => callback(new Blob(['x'], { type })));
  return recorded;
}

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

describe('マスクの線 / U-66', () => {
  it('U-66 paintMask は、線を割合から画素に直して描く。太さは幅に対する割合で、端と角は丸い', () => {
    const recorded = mockCanvas();
    const context = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
    paintMask(
      context,
      [
        {
          tool: 'brush',
          size: 0.1,
          points: [
            [0.1, 0.2],
            [0.5, 0.5],
            [1, 0],
          ],
        },
      ],
      200,
      100,
    );
    expect(recorded.calls).toEqual(['beginPath', 'moveTo 20,20', 'lineTo 100,50', 'lineTo 200,0', 'stroke']);
    expect(recorded.marks).toEqual([{ operation: 'source-over', color: '#fff', lineWidth: 20 }]);
    expect([context.lineCap, context.lineJoin]).toEqual(['round', 'round']);
  });

  it('U-66 paintMask は、1 点だけの線を丸い点にする。消しゴムは塗った所を透かし、終わったら合成の仕方を戻す', () => {
    const recorded = mockCanvas();
    const context = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
    paintMask(
      context,
      [
        { tool: 'brush', size: 0.2, points: [[0.5, 0.5]] },
        {
          tool: 'eraser',
          size: 0.05,
          points: [
            [0, 0],
            [1, 1],
          ],
        },
        { tool: 'brush', size: 0.2, points: [] },
      ],
      200,
      100,
      'rgb(1, 2, 3)',
    );
    expect(recorded.calls).toEqual(['beginPath', 'arc 100,50 r20', 'fill', 'beginPath', 'moveTo 0,0', 'lineTo 200,100', 'stroke']);
    expect(recorded.marks.map((mark) => mark.operation)).toEqual(['source-over', 'destination-out']);
    expect(recorded.marks[0]?.color).toBe('rgb(1, 2, 3)');
    expect(recorded.marks[1]?.lineWidth).toBe(10);
    expect(context.globalCompositeOperation).toBe('source-over');
  });

  it('U-66 paintMask の太さは、1 画素より細くしない。maskPoint は、絵の外を端に丸めて、小数 4 桁にする', () => {
    const recorded = mockCanvas();
    const context = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
    paintMask(
      context,
      [
        {
          tool: 'brush',
          size: 0.001,
          points: [
            [0, 0],
            [1, 0],
          ],
        },
      ],
      100,
      100,
    );
    expect(recorded.marks[0]?.lineWidth).toBe(1);
    expect(maskPoint(-0.2, 1.4)).toEqual([0, 1]);
    expect(maskPoint(0.123456, 0.5)).toEqual([0.1235, 0.5]);
  });
});

describe('マスクの書き出し / U-66', () => {
  const STROKES: MaskStroke[] = [
    {
      tool: 'brush',
      size: 0.1,
      points: [
        [0.25, 0.5],
        [0.75, 0.5],
      ],
    },
  ];

  it('U-66 renderMask は、絵の大きさのキャンバスに線を白で描いて、ほかを黒で埋める（既定）。PNG で書き出す', async () => {
    const recorded = mockCanvas();
    const blob = await renderMask(STROKES, { width: 1024, height: 512 });
    expect([recorded.made[0]?.width, recorded.made[0]?.height]).toEqual([1024, 512]);
    expect(recorded.calls).toEqual(['beginPath', 'moveTo 256,256', 'lineTo 768,256', 'stroke', 'fillRect']);
    expect(recorded.marks).toEqual([{ operation: 'source-over', color: '#fff', lineWidth: 102.4 }]);
    expect(recorded.floods).toEqual([{ operation: 'destination-over', color: '#000' }]);
    expect(blob.type).toBe('image/png');
  });

  it('U-66 renderMask の alpha は、塗っていない所を透明のままにする（埋めない）', async () => {
    const recorded = mockCanvas();
    await renderMask(STROKES, { width: 100, height: 100, alpha: true });
    expect(recorded.floods).toEqual([]);
    expect(recorded.calls.at(-1)).toBe('stroke');
  });

  it('U-66 renderMask の invert は、白と黒を入れ替える。alpha と合わせると、塗った所だけが透ける', async () => {
    const solid = mockCanvas();
    await renderMask(STROKES, { width: 100, height: 100, invert: true });
    expect(solid.floods).toEqual([
      { operation: 'source-in', color: '#000' },
      { operation: 'destination-over', color: '#fff' },
    ]);
    vi.restoreAllMocks();
    const clear = mockCanvas();
    await renderMask(STROKES, { width: 100, height: 100, invert: true, alpha: true });
    expect(clear.floods).toEqual([{ operation: 'source-out', color: '#fff' }]);
  });

  it('U-66 renderMask は、type で形式を替えられる。2D のキャンバスを使えないときは、理由を付けて失敗する', async () => {
    mockCanvas();
    expect((await renderMask([], { width: 10, height: 10, type: 'image/webp' })).type).toBe('image/webp');
    vi.restoreAllMocks();
    mockCanvas(false);
    await expect(renderMask(STROKES, { width: 10, height: 10 })).rejects.toThrow('renderMask: 2D のキャンバスを使えない。');
  });
});

describe('レイヤーを重ねて書き出す / U-65', () => {
  /** 幅で見分ける絵。 */
  const picture = (width: number, height = width / 2): HTMLCanvasElement => Object.assign(document.createElement('canvas'), { width, height });

  it('U-65 flattenLayers は、奥のレイヤーから順に、それぞれの不透明度で、全面に描く。隠したレイヤーと不透明度 0 は描かない', async () => {
    const recorded = mockCanvas();
    const blob = await flattenLayers([
      { source: picture(100), opacity: 50 },
      { source: picture(200), visible: false },
      { source: picture(300), opacity: 0 },
      { source: picture(400) },
    ]);
    expect(recorded.draws).toEqual([
      { source: 400, alpha: 1, width: 400, height: 200 },
      { source: 100, alpha: 0.5, width: 400, height: 200 },
    ]);
    // 大きさは、いちばん奥のレイヤー。PNG は、地を埋めない
    const output = recorded.made.at(-1);
    expect([output?.width, output?.height]).toEqual([400, 200]);
    expect(recorded.floods).toEqual([]);
    expect(blob.type).toBe('image/png');
  });

  it('U-65 flattenLayers の大きさは width と height で決められる。JPEG は、地を白で埋める（background で替えられる）', async () => {
    const jpeg = mockCanvas();
    const blob = await flattenLayers([{ source: picture(100) }, { source: picture(400) }], { width: 640, height: 480, type: 'image/jpeg' });
    expect(jpeg.draws.map((draw) => [draw.width, draw.height])).toEqual([
      [640, 480],
      [640, 480],
    ]);
    expect(jpeg.floods).toEqual([{ operation: 'destination-over', color: '#fff' }]);
    expect(blob.type).toBe('image/jpeg');
    vi.restoreAllMocks();
    const png = mockCanvas();
    await flattenLayers([{ source: picture(100) }], { background: '#123456' });
    expect(png.floods).toEqual([{ operation: 'destination-over', color: '#123456' }]);
  });

  it('U-65 flattenLayers は、不透明度を 0〜100 に収める。レイヤーが無いと、理由を付けて失敗する', async () => {
    const recorded = mockCanvas();
    await flattenLayers([{ source: picture(100), opacity: 250 }, { source: picture(200) }]);
    expect(recorded.draws.map((draw) => draw.alpha)).toEqual([1, 1]);
    await expect(flattenLayers([])).rejects.toThrow('flattenLayers: レイヤーが無い。');
  });

  it('U-65 flattenLayers は、数でない不透明度を 100 として描く（下のレイヤーの濃さを引き継がない）', async () => {
    const recorded = mockCanvas();
    await flattenLayers([{ source: picture(100), opacity: Number.NaN }, { source: picture(200), opacity: 30 }]);
    expect(recorded.draws.map((draw) => draw.alpha)).toEqual([0.3, 1]);
  });
});

/** 自分の値（絵）を足したレイヤー。 */
interface PhotoLayer extends ImageLayer {
  source: string;
}

const LAYERS: PhotoLayer[] = [
  { id: 'waves', name: '波', opacity: 60, source: 'waves.jpg', thumbnail: 'waves.thumb.jpg' },
  { id: 'swirl', name: '渦', visible: false, source: 'swirl.jpg' },
  { id: 'base', name: '背景', locked: true, source: 'base.jpg' },
];

describe('レイヤーの一覧 / U-65', () => {
  /** 値を持つ、利用側の役。 */
  function Panel({ onChange, initial = LAYERS, ...props }: { onChange?: (next: PhotoLayer[], change: LayerChange) => void; initial?: PhotoLayer[]; defaultSelectedId?: string; disabled?: boolean }): ReactNode {
    const [layers, setLayers] = useState(initial);
    return (
      <LayerPanel
        label="レイヤー"
        layers={layers}
        onLayersChange={(next, change) => {
          onChange?.(next, change);
          setLayers(next);
        }}
        {...props}
      />
    );
  }
  const select = (name: string): HTMLElement => screen.getByRole('button', { name: `「${name}」を選ぶ` });
  const show = (name: string): HTMLElement => screen.getByRole('button', { name: `「${name}」を表示する` });
  const lock = (name: string): HTMLElement => screen.getByRole('button', { name: `「${name}」をロックする` });
  const rename = (name: string): HTMLElement => screen.getByRole('button', { name: `レイヤーの名前「${name}」を編集` });
  const opacity = (): HTMLInputElement => screen.getByRole('slider', { name: '不透明度' });
  const names = (): string[] => [...document.querySelectorAll('.g-layer .g-inline-edit-text')].map((node) => node.textContent ?? '');

  it('U-65 一覧は名前のある並びで、先頭が手前。行ごとに、選ぶ・名前・表示・ロックを持ち、状態は aria-pressed で伝える', () => {
    render(<Panel defaultSelectedId="waves" />);
    const list = screen.getByRole('list', { name: 'レイヤー' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(names()).toEqual(['波', '渦', '背景']);
    expect(select('波')).toHaveAttribute('aria-pressed', 'true');
    expect(select('渦')).toHaveAttribute('aria-pressed', 'false');
    expect(show('波')).toHaveAttribute('aria-pressed', 'true');
    expect(show('渦')).toHaveAttribute('aria-pressed', 'false');
    expect(lock('波')).toHaveAttribute('aria-pressed', 'false');
    expect(lock('背景')).toHaveAttribute('aria-pressed', 'true');
    // 見本の絵は飾り（名前は、ボタンが持つ）。絵が無いレイヤーは、空の箱
    expect(select('波').querySelector('img')).toHaveAttribute('src', 'waves.thumb.jpg');
    expect(select('波').querySelector('img')).toHaveAttribute('alt', '');
    expect(select('渦').querySelector('img')).toBeNull();
    expect(select('渦').querySelector('.g-layer-thumb')).not.toBeNull();
    // 並べ替えのつまみは、SortableList のもの
    expect(screen.getByRole('button', { name: '「波」を並べ替える' })).toBeInTheDocument();
    expect(select('波').closest('.g-layer')).toHaveAttribute('data-selected');
    expect(select('渦').closest('.g-layer')).toHaveAttribute('data-hidden');
  });

  it('U-65 見本のボタンで選ぶ。行の余白を押しても選べる。ほかのボタンの上では選ばない', () => {
    const onSelectedChange = vi.fn();
    render(<LayerPanel label="レイヤー" layers={LAYERS} onLayersChange={() => undefined} onSelectedChange={onSelectedChange} />);
    expect(screen.queryAllByRole('button', { pressed: true, name: /を選ぶ/ })).toHaveLength(0);
    fireEvent.click(select('渦'));
    expect(select('渦')).toHaveAttribute('aria-pressed', 'true');
    expect(onSelectedChange).toHaveBeenLastCalledWith('swirl');
    fireEvent.click(select('背景').closest('.g-layer') as HTMLElement);
    expect(select('背景')).toHaveAttribute('aria-pressed', 'true');
    expect(select('渦')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(show('波'));
    expect(select('背景')).toHaveAttribute('aria-pressed', 'true');
    expect(onSelectedChange).toHaveBeenCalledTimes(2);
  });

  it('U-65 selectedId を渡すと制御になる（知らせるだけで、自分では変えない）', () => {
    const onSelectedChange = vi.fn();
    const { rerender } = render(<LayerPanel label="レイヤー" layers={LAYERS} onLayersChange={() => undefined} selectedId="waves" onSelectedChange={onSelectedChange} />);
    fireEvent.click(select('渦'));
    expect(onSelectedChange).toHaveBeenCalledWith('swirl');
    expect(select('波')).toHaveAttribute('aria-pressed', 'true');
    rerender(<LayerPanel label="レイヤー" layers={LAYERS} onLayersChange={() => undefined} selectedId="swirl" onSelectedChange={onSelectedChange} />);
    expect(select('渦')).toHaveAttribute('aria-pressed', 'true');
  });

  it('U-65 表示とロックを切り替えると、変えた後の並びと、何が変わったかを知らせる。足した値は、そのまま返る', () => {
    const onChange = vi.fn<(next: PhotoLayer[], change: LayerChange) => void>();
    render(<Panel onChange={onChange} />);
    fireEvent.click(show('渦'));
    expect(onChange).toHaveBeenLastCalledWith([LAYERS[0], { ...LAYERS[1], visible: true }, LAYERS[2]], { type: 'visible', id: 'swirl' });
    expect(show('渦')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(show('波'));
    expect(onChange.mock.lastCall?.[0][0]).toEqual({ ...LAYERS[0], visible: false });
    fireEvent.click(lock('波'));
    expect(onChange.mock.lastCall?.[1]).toEqual({ type: 'locked', id: 'waves' });
    expect(onChange.mock.lastCall?.[0][0]).toMatchObject({ locked: true, source: 'waves.jpg' });
    fireEvent.click(lock('背景'));
    expect(lock('背景')).toHaveAttribute('aria-pressed', 'false');
  });

  it('U-65 不透明度のスライダーは、選んでいるレイヤーに効く。選んでいない・ロックしている間は、動かせない', () => {
    const onChange = vi.fn<(next: PhotoLayer[], change: LayerChange) => void>();
    render(<Panel onChange={onChange} />);
    expect(opacity()).toBeDisabled();
    expect(opacity()).toHaveValue('100');
    fireEvent.click(select('波'));
    expect(opacity()).toBeEnabled();
    expect(opacity()).toHaveValue('60');
    expect(opacity()).toHaveAttribute('aria-valuetext', '60%');
    expect([opacity().min, opacity().max]).toEqual(['0', '100']);
    fireEvent.change(opacity(), { target: { value: '25' } });
    expect(onChange).toHaveBeenLastCalledWith([{ ...LAYERS[0], opacity: 25 }, LAYERS[1], LAYERS[2]], { type: 'opacity', id: 'waves' });
    expect(opacity()).toHaveValue('25');
    // 不透明度を持たないレイヤーは 100
    fireEvent.click(select('渦'));
    expect(opacity()).toHaveValue('100');
    fireEvent.click(select('背景'));
    expect(opacity()).toBeDisabled();
    fireEvent.click(lock('背景'));
    expect(opacity()).toBeEnabled();
  });

  it('U-65 範囲の外の不透明度は 0〜100 に収め、数でない不透明度は 100 として見せる（スライダー・横の字・読み上げをそろえる）', () => {
    const shown = (): (string | null | undefined)[] => [opacity().value, opacity().getAttribute('aria-valuetext'), document.querySelector('.g-layers .g-adjust-row .g-slider-value')?.textContent];
    const layers = (value: number): PhotoLayer[] => [{ id: 'waves', name: '波', opacity: value, source: 'waves.jpg' }];
    const { rerender } = render(<LayerPanel label="レイヤー" layers={layers(150)} onLayersChange={vi.fn()} selectedId="waves" />);
    expect(shown()).toEqual(['100', '100%', '100%']);
    rerender(<LayerPanel label="レイヤー" layers={layers(-20)} onLayersChange={vi.fn()} selectedId="waves" />);
    expect(shown()).toEqual(['0', '0%', '0%']);
    rerender(<LayerPanel label="レイヤー" layers={layers(Number.NaN)} onLayersChange={vi.fn()} selectedId="waves" />);
    expect(shown()).toEqual(['100', '100%', '100%']);
  });

  it('U-65 名前は、その場で変えられる。前後の空白は削る。空の名前は保存せずに、理由を出す', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(next: PhotoLayer[], change: LayerChange) => void>();
    render(<Panel onChange={onChange} />);
    await user.click(rename('波'));
    const field = screen.getByRole('textbox', { name: 'レイヤーの名前' });
    expect(field).toHaveValue('波');
    await user.clear(field);
    await user.keyboard('  夕方の波  {Enter}');
    expect(await screen.findByRole('button', { name: 'レイヤーの名前「夕方の波」を編集' })).toHaveFocus();
    expect(onChange).toHaveBeenLastCalledWith([{ ...LAYERS[0], name: '夕方の波' }, LAYERS[1], LAYERS[2]], { type: 'name', id: 'waves' });
    expect(select('夕方の波')).toBeInTheDocument();
    await user.click(rename('渦'));
    await user.clear(screen.getByRole('textbox', { name: 'レイヤーの名前' }));
    await user.keyboard('   {Enter}');
    expect(await screen.findByText('名前を入力してください。')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'レイヤーの名前' })).toBeInTheDocument();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('U-65 ロックしたレイヤーは、名前を変えられない（ボタンにしない）。ロックを外すと、変えられる', () => {
    render(<Panel />);
    expect(screen.queryByRole('button', { name: 'レイヤーの名前「背景」を編集' })).toBeNull();
    expect(names()).toContain('背景');
    fireEvent.click(lock('背景'));
    expect(rename('背景')).toBeInTheDocument();
  });

  it('U-65 並べ替えは、変えた後の並びと、動かした元と先を知らせる（つまみの上の Alt + 矢印）', () => {
    const onChange = vi.fn<(next: PhotoLayer[], change: LayerChange) => void>();
    render(<Panel onChange={onChange} defaultSelectedId="waves" />);
    const handle = screen.getByRole('button', { name: '「波」を並べ替える' });
    handle.focus();
    fireEvent.keyDown(handle, { key: 'ArrowDown', altKey: true });
    expect(names()).toEqual(['渦', '波', '背景']);
    expect(onChange).toHaveBeenLastCalledWith([LAYERS[1], LAYERS[0], LAYERS[2]], { type: 'reorder', id: 'waves', from: 0, to: 1 });
    // 選んでいるレイヤーは、動かしても選んだまま
    expect(select('波')).toHaveAttribute('aria-pressed', 'true');
  });

  it('U-65 利用側が受け入れなかった並べ替えは、読み上げない', () => {
    const onLayersChange = vi.fn();
    render(<LayerPanel label="レイヤー" layers={LAYERS} onLayersChange={onLayersChange} />);
    const handle = screen.getByRole('button', { name: '「波」を並べ替える' });
    handle.focus();
    fireEvent.keyDown(handle, { key: 'ArrowDown', altKey: true });
    expect(onLayersChange).toHaveBeenCalledTimes(1);
    expect(names()).toEqual(['波', '渦', '背景']);
    // 一覧の中の読み上げ（並べ替え・名前の編集）は、どれも黙ったまま
    expect([...document.querySelectorAll('.g-sortable [role="status"]')].map((node) => node.textContent).join('')).toBe('');
  });

  it('U-65 disabled は、選ぶ・切り替える・不透明度・名前・並べ替えを、まとめて止める', () => {
    const onChange = vi.fn();
    render(<Panel onChange={onChange} defaultSelectedId="waves" disabled />);
    expect(select('波')).toBeDisabled();
    expect(show('波')).toBeDisabled();
    expect(lock('波')).toBeDisabled();
    expect(opacity()).toBeDisabled();
    expect(screen.queryByRole('button', { name: /を編集$/ })).toBeNull();
    fireEvent.click(select('渦').closest('.g-layer') as HTMLElement);
    expect(select('波')).toHaveAttribute('aria-pressed', 'true');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('U-65 文言は英語にできる。data-* と className は、根に付く', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <LayerPanel label="Layers" layers={[{ id: 'a', name: 'Sky' }]} onLayersChange={() => undefined} className="mine" data-testid="panel" />
      </GassanProvider>,
    );
    expect(screen.getByRole('button', { name: 'Select “Sky”' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show “Sky”' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lock “Sky”' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Opacity' })).toBeInTheDocument();
    expect(screen.getByTestId('panel')).toHaveClass('g-layers', 'mine');
  });

  it('U-65 CSS: 選んだ行は枠の色と見本の輪で示す。編集中は切り替えのボタンを隠す。強制カラーでも、選んだ行が分かる', () => {
    expect(css).toMatch(/\.g-sortable-item:has\(> \.g-sortable-content > \.g-layer\[data-selected\]\) \{\s*border-color: var\(--g-accent\);/);
    expect(css).toMatch(/\.g-layer-select\[aria-pressed="true"\] > \.g-layer-thumb \{ box-shadow: 0 0 0 2px var\(--g-surface\), 0 0 0 4px var\(--g-accent\); \}/);
    expect(css).toMatch(/\.g-layer-select:focus-visible \{ outline: 2px solid var\(--g-focus\); outline-offset: 2px; \}/);
    expect(css).toMatch(/\.g-layer-select \{[^}]*inline-size: var\(--g-tap\);\s*block-size: var\(--g-tap\);/);
    expect(css).toMatch(/\.g-layer:has\(\.g-inline-edit-row\) > \.g-iconbtn \{ display: none; \}/);
    // 狭い器では、見本と名前の段・切り替えの段の 2 段に折り返す（DOM の順のまま）。広い器では 1 段
    expect(css).toMatch(/\.g-layer-name \{ flex: 1 1 calc\(100% - var\(--g-tap\) - 4px\); min-inline-size: 0; \}/);
    expect(css).toMatch(/\.g-layer-name \+ \.g-iconbtn \{ margin-inline-start: auto; \}/);
    expect(css).toMatch(/@container \(min-width: 22rem\) \{\s*\.g-layer-name,\s*\.g-layer-name:has\(> \.g-inline-edit-row\) \{ flex-basis: 5rem; \}\s*\.g-layer-name \+ \.g-iconbtn \{ margin-inline-start: 0; \}\s*\}/);
    expect(css).toMatch(/\.g-layer\[data-hidden\] \.g-layer-thumb \{ opacity: 0\.4; \}/);
    expect(css).toMatch(/\.g-sortable-item:has\(> \.g-sortable-content > \.g-layer\[data-selected\]\) \{ border-color: Highlight; \}/);
    expect(css).toMatch(/\.g-layer-select\[aria-pressed="true"\] > \.g-layer-thumb \{ outline: 2px solid Highlight; outline-offset: 1px; \}/);
  });
});

describe('マスクのブラシ / U-66', () => {
  const stage = (): HTMLElement => document.querySelector('.g-mask-stage') as HTMLElement;
  const surface = (): HTMLElement => document.querySelector('.g-mask-surface') as HTMLElement;
  const tool = (name: string): HTMLElement => screen.getByRole('button', { name });
  const size = (): HTMLInputElement => screen.getByRole('slider', { name: '太さ' });
  const status = (): string => document.querySelector('.g-mask [role="status"]')?.textContent ?? '';

  /** 面を、左上が (0, 0) の 400 × 200 にする。 */
  function mount(ui: ReactNode): Recorded {
    const recorded = mockCanvas();
    render(ui);
    stage().getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200, toJSON: () => ({}) });
    return recorded;
  }
  /** (x, y) から (x2, y2) まで、ポインタでなぞる。 */
  function drag(from: [number, number], to: [number, number], pointerId = 1): void {
    fireEvent.pointerDown(surface(), { pointerId, button: 0, clientX: from[0], clientY: from[1] });
    fireEvent.pointerMove(surface(), { pointerId, clientX: to[0], clientY: to[1] });
    fireEvent.pointerUp(surface(), { pointerId, clientX: to[0], clientY: to[1] });
  }

  it('U-66 絵が読めるまでは、塗る面を出さない。読めたら、面は名前と説明のあるボタン', () => {
    natural = { width: 0, height: 0 };
    mockCanvas();
    render(<MaskPainter src="photo.jpg" alt="丸と線の模様" label="描き直す範囲" />);
    expect(screen.getByRole('group', { name: '描き直す範囲' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '丸と線の模様' })).toHaveAttribute('src', 'photo.jpg');
    expect(screen.queryByRole('button', { name: 'マスクを塗る面' })).toBeNull();
    expect(stage()).toHaveAttribute('data-loading');
    natural = { width: 400, height: 200 };
    fireEvent.load(screen.getByRole('img', { name: '丸と線の模様' }));
    expect(stage()).not.toHaveAttribute('data-loading');
    expect(stage().style.getPropertyValue('--g-mask-ratio')).toBe('2');
    expect(screen.getByRole('button', { name: 'マスクを塗る面' })).toBe(surface());
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
    expect(surface()).toHaveAccessibleDescription('矢印キーで動かす。Space か Enter で、塗り始める・塗り終える。Shift を押しながらで、大きく動かす');
    expect(document.querySelector('.g-mask-canvas')).toHaveAttribute('aria-hidden', 'true');
    // 道具は、名前のあるツールバーに並ぶ
    const tools = screen.getByRole('toolbar', { name: 'マスクの操作' });
    expect(within(tools).getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent)).toEqual(['ブラシ', '消しゴム', '元に戻す', 'やり直す', 'すべて消す']);
  });

  it('U-66 なぞると、線が 1 本増える。位置は絵に対する割合で、太さは絵の幅に対する割合', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 0, clientX: 100, clientY: 50 });
    expect(stage()).toHaveAttribute('data-dragging');
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.pointerMove(surface(), { pointerId: 1, clientX: 200, clientY: 100 });
    // 絵の外へ出たら、端に丸める
    fireEvent.pointerMove(surface(), { pointerId: 1, clientX: 500, clientY: -20 });
    fireEvent.pointerUp(surface(), { pointerId: 1, clientX: 500, clientY: -20 });
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith([
      {
        tool: 'brush',
        size: 0.08,
        points: [
          [0.25, 0.25],
          [0.5, 0.5],
          [1, 0],
        ],
      },
    ]);
    expect(stage()).not.toHaveAttribute('data-dragging');
    expect(status()).toBe('線は 1 本');
    // ポインタで押した後の click では、キーの塗り始めにしない
    fireEvent.click(surface(), { detail: 1 });
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
  });

  it('U-66 押して離すだけでも、点が 1 つ塗れる。ほとんど動いていない点は足さない', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 0, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(surface(), { pointerId: 1, clientX: 200.4, clientY: 100.2 });
    fireEvent.pointerUp(surface(), { pointerId: 1 });
    expect(onValueChange).toHaveBeenCalledWith([{ tool: 'brush', size: 0.08, points: [[0.5, 0.5]] }]);
  });

  it('U-66 主でないボタンと、ほかのポインタは無視する。取り消されたら（pointercancel）、線を捨てる', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 2, clientX: 100, clientY: 50 });
    expect(stage()).not.toHaveAttribute('data-dragging');
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 0, clientX: 100, clientY: 50 });
    // 2 本目の指は、線を足さないし、線を終えもしない
    fireEvent.pointerDown(surface(), { pointerId: 2, button: 0, clientX: 300, clientY: 150 });
    fireEvent.pointerMove(surface(), { pointerId: 2, clientX: 320, clientY: 160 });
    fireEvent.pointerUp(surface(), { pointerId: 2 });
    expect(stage()).toHaveAttribute('data-dragging');
    fireEvent.pointerCancel(surface(), { pointerId: 1 });
    expect(stage()).not.toHaveAttribute('data-dragging');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('U-66 消しゴムにすると、消す線を足す。道具は、押されているかで示す', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    expect(tool('ブラシ')).toHaveAttribute('aria-pressed', 'true');
    expect(tool('消しゴム')).toHaveAttribute('aria-pressed', 'false');
    drag([100, 50], [200, 100]);
    fireEvent.click(tool('消しゴム'));
    expect(tool('ブラシ')).toHaveAttribute('aria-pressed', 'false');
    expect(tool('消しゴム')).toHaveAttribute('aria-pressed', 'true');
    drag([120, 60], [160, 80]);
    const value = onValueChange.mock.lastCall?.[0] as MaskStroke[];
    expect(value.map((stroke) => stroke.tool)).toEqual(['brush', 'eraser']);
    expect(status()).toBe('線は 2 本');
  });

  it('U-66 太さのスライダーで、次の線の太さが変わる。初めの太さは defaultBrushSize（1〜40 に収める）', () => {
    const onValueChange = vi.fn();
    mockCanvas();
    const { unmount } = render(<MaskPainter src="photo.jpg" alt="" label="マスク" defaultBrushSize={90} />);
    expect(size()).toHaveValue('40');
    unmount();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} defaultBrushSize={20} />);
    expect(size()).toHaveValue('20');
    expect(size()).toHaveAttribute('aria-valuetext', '20%');
    expect([size().min, size().max]).toEqual(['1', '40']);
    expect((document.querySelector('.g-mask-cursor') as HTMLElement).style.inlineSize).toBe('20%');
    fireEvent.change(size(), { target: { value: '5' } });
    drag([100, 50], [200, 100]);
    expect((onValueChange.mock.lastCall?.[0] as MaskStroke[])[0]?.size).toBe(0.05);
    expect((document.querySelector('.g-mask-cursor') as HTMLElement).style.inlineSize).toBe('5%');
  });

  it('U-66 キーで塗れる: Space / Enter（click）で塗り始めて、矢印で動かし（Shift で大きく）、もう一度で塗り終える', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    surface().focus();
    // 塗っていない間の矢印は、ブラシを動かすだけ
    expect(fireEvent.keyDown(surface(), { key: 'ArrowLeft' })).toBe(false);
    expect((document.querySelector('.g-mask-cursor') as HTMLElement).style.left).toBe('49%');
    // Space / Enter は、ボタンの click になる（detail は 0）
    fireEvent.click(surface(), { detail: 0 });
    expect(surface()).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(surface(), { key: 'ArrowRight' });
    fireEvent.keyDown(surface(), { key: 'ArrowDown', shiftKey: true });
    fireEvent.keyDown(surface(), { key: 'ArrowUp' });
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(surface(), { detail: 0 });
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
    expect(onValueChange).toHaveBeenCalledWith([
      {
        tool: 'brush',
        size: 0.08,
        points: [
          [0.49, 0.5],
          [0.5, 0.5],
          [0.5, 0.55],
          [0.5, 0.54],
        ],
      },
    ]);
    // 修飾キーつきの矢印（ブラウザやスクリーンリーダーの操作）は、取らない
    expect(fireEvent.keyDown(surface(), { key: 'ArrowLeft', altKey: true })).toBe(true);
  });

  it('U-66 Esc は、キーで塗りかけた線だけをやめる（外へは既定の動きを伝えない）。塗っていない間の Esc は、そのまま通す', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    expect(fireEvent.keyDown(surface(), { key: 'Escape' })).toBe(true);
    fireEvent.click(surface(), { detail: 0 });
    fireEvent.keyDown(surface(), { key: 'ArrowRight' });
    expect(fireEvent.keyDown(surface(), { key: 'Escape' })).toBe(false);
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('U-66 フォーカスが外れたら、キーで塗りかけた線を確定する（黙って捨てない）', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    surface().focus();
    fireEvent.click(surface(), { detail: 0 });
    fireEvent.keyDown(surface(), { key: 'ArrowRight' });
    fireEvent.blur(surface());
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
  });

  it('U-66 元に戻す・やり直す・すべて消す。「すべて消す」も、元に戻せる。新しい線を引くと、やり直しは消える', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    const count = (): number => (onValueChange.mock.lastCall?.[0] as MaskStroke[]).length;
    drag([100, 50], [200, 100]);
    drag([120, 60], [160, 80]);
    fireEvent.click(tool('元に戻す'));
    expect(count()).toBe(1);
    expect(status()).toBe('線は 1 本');
    fireEvent.click(tool('やり直す'));
    expect(count()).toBe(2);
    fireEvent.click(tool('すべて消す'));
    expect(count()).toBe(0);
    expect(status()).toBe('マスクは空です');
    fireEvent.click(tool('元に戻す'));
    expect(count()).toBe(2);
    fireEvent.click(tool('元に戻す'));
    expect(count()).toBe(1);
    drag([10, 10], [20, 20]);
    expect(count()).toBe(2);
    expect(tool('やり直す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-66 使えない操作は aria-disabled にして（フォーカスは残す）、押しても何もしない', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    for (const name of ['元に戻す', 'やり直す', 'すべて消す']) {
      expect(tool(name)).toHaveAttribute('aria-disabled', 'true');
      expect(tool(name)).toBeEnabled();
      fireEvent.click(tool(name));
    }
    expect(onValueChange).not.toHaveBeenCalled();
    drag([100, 50], [200, 100]);
    expect(tool('元に戻す')).not.toHaveAttribute('aria-disabled');
    expect(tool('すべて消す')).not.toHaveAttribute('aria-disabled');
    expect(tool('やり直す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-66 value を渡すと制御になる（知らせるだけで、自分では変えない）。初めの値は defaultValue', () => {
    const first: MaskStroke = { tool: 'brush', size: 0.1, points: [[0.5, 0.5]] };
    const onValueChange = vi.fn();
    const recorded = mount(<MaskPainter src="photo.jpg" alt="" label="マスク" value={[first]} onValueChange={onValueChange} />);
    expect(tool('すべて消す')).not.toHaveAttribute('aria-disabled');
    drag([100, 50], [200, 100]);
    expect((onValueChange.mock.lastCall?.[0] as MaskStroke[]).length).toBe(2);
    // 値を受け取り直していないので、描くのは 1 本のまま
    recorded.calls.length = 0;
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    expect(recorded.calls.filter((call) => call === 'fill' || call === 'stroke')).toHaveLength(2);
    fireEvent.pointerCancel(surface(), { pointerId: 1 });
  });

  it('U-66 線は、面の大きさ（× 画面の画素の比）のキャンバスに、キャンバスの color で描く。引いている間は、途中の線も描く', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    const recorded = mount(<MaskPainter src="photo.jpg" alt="" label="マスク" defaultValue={[{ tool: 'brush', size: 0.1, points: [[0.5, 0.5]] }]} />);
    const canvas = document.querySelector('.g-mask-canvas') as HTMLCanvasElement;
    canvas.style.color = 'rgb(51, 70, 211)';
    recorded.calls.length = 0;
    recorded.marks.length = 0;
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 0, clientX: 100, clientY: 50 });
    expect([canvas.width, canvas.height]).toEqual([800, 400]);
    // 描き直すたびに、面を空にしてから、全部の線を描く
    expect(recorded.calls).toEqual(['clearRect', 'beginPath', 'arc 400,200 r40', 'fill', 'beginPath', 'arc 200,100 r32', 'fill']);
    expect(recorded.marks.every((mark) => mark.color === 'rgb(51, 70, 211)')).toBe(true);
    recorded.calls.length = 0;
    fireEvent.pointerMove(surface(), { pointerId: 1, clientX: 200, clientY: 100 });
    expect(recorded.calls).toEqual(['clearRect', 'beginPath', 'arc 400,200 r40', 'fill', 'beginPath', 'moveTo 200,100', 'lineTo 400,200', 'stroke']);
    fireEvent.pointerUp(surface(), { pointerId: 1 });
    vi.unstubAllGlobals();
  });

  it('U-66 ブラシの丸い印は、ポインタの位置に出す。面を出たら消す（キーの位置に戻る）', () => {
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" />);
    const cursor = (): HTMLElement => document.querySelector('.g-mask-cursor') as HTMLElement;
    expect(stage()).not.toHaveAttribute('data-active');
    fireEvent.pointerMove(surface(), { pointerId: 1, clientX: 100, clientY: 150 });
    expect(stage()).toHaveAttribute('data-active');
    expect([cursor().style.left, cursor().style.top]).toEqual(['25%', '75%']);
    fireEvent.pointerLeave(surface(), { pointerId: 1 });
    expect(stage()).not.toHaveAttribute('data-active');
    expect([cursor().style.left, cursor().style.top]).toEqual(['50%', '50%']);
  });

  it('U-66 disabled は、塗る面と太さを止めて、道具を aria-disabled にする', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" defaultValue={[{ tool: 'brush', size: 0.1, points: [[0.5, 0.5]] }]} onValueChange={onValueChange} disabled />);
    expect(surface()).toBeDisabled();
    expect(size()).toBeDisabled();
    for (const name of ['ブラシ', '消しゴム', '元に戻す', 'やり直す', 'すべて消す']) expect(tool(name)).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(tool('消しゴム'));
    expect(tool('ブラシ')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(tool('すべて消す'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('U-66 disabled の間は、ポインタでも塗れない（ブラウザは、押せないボタンにも pointerdown を届ける）。塗っている途中で disabled になったら、塗りかけを捨てる', () => {
    const onValueChange = vi.fn();
    mockCanvas();
    const { rerender } = render(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} disabled />);
    stage().getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200, toJSON: () => ({}) });
    drag([100, 50], [200, 100]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(stage()).not.toHaveAttribute('data-dragging');
    // 引いている途中で disabled になる。離しても、線にしない
    rerender(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    fireEvent.pointerDown(surface(), { pointerId: 1, button: 0, clientX: 100, clientY: 50 });
    expect(stage()).toHaveAttribute('data-dragging');
    rerender(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} disabled />);
    expect(stage()).not.toHaveAttribute('data-dragging');
    fireEvent.pointerUp(surface(), { pointerId: 1, clientX: 200, clientY: 100 });
    expect(onValueChange).not.toHaveBeenCalled();
    // キーで塗っている途中も同じ（押されたままにしない）
    rerender(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    surface().focus();
    fireEvent.click(surface(), { detail: 0 });
    fireEvent.keyDown(surface(), { key: 'ArrowRight' });
    expect(surface()).toHaveAttribute('aria-pressed', 'true');
    rerender(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} disabled />);
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
    rerender(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('U-66 Enter の押しっぱなし（repeat）から来た click では、塗り始めと塗り終わりを繰り返さない', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    surface().focus();
    // 1 回目の Enter で塗り始める。押し続けると、ブラウザは keydown（repeat）と click を繰り返し届ける
    fireEvent.keyDown(surface(), { key: 'Enter' });
    fireEvent.click(surface(), { detail: 0 });
    for (let i = 0; i < 5; i += 1) {
      fireEvent.keyDown(surface(), { key: 'Enter', repeat: true });
      fireEvent.click(surface(), { detail: 0 });
    }
    fireEvent.keyUp(surface(), { key: 'Enter' });
    expect(surface()).toHaveAttribute('aria-pressed', 'true');
    expect(onValueChange).not.toHaveBeenCalled();
    // 離してから、もう一度押すと、塗り終える
    fireEvent.keyDown(surface(), { key: 'Enter' });
    fireEvent.click(surface(), { detail: 0 });
    expect(surface()).toHaveAttribute('aria-pressed', 'false');
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('U-66 利用側が受け入れなかった変更は、読み上げず、履歴にも積まない', () => {
    const onValueChange = vi.fn();
    const fixed: MaskStroke[] = [];
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" value={fixed} onValueChange={onValueChange} />);
    drag([100, 50], [200, 100]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(status()).toBe('');
    expect(tool('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(tool('やり直す')).toHaveAttribute('aria-disabled', 'true');
  });

  it('U-66 自分が出した値と違う value が外から来たら、履歴を捨てる（前の絵の線へ、元に戻せない）', () => {
    const counts: number[] = [];
    function Host(): ReactNode {
      const [strokes, setStrokes] = useState<readonly MaskStroke[]>([]);
      return (
        <>
          <button type="button" onClick={() => setStrokes([])}>
            次の絵
          </button>
          <MaskPainter
            src="photo.jpg"
            alt=""
            label="マスク"
            value={strokes}
            onValueChange={(next) => {
              counts.push(next.length);
              setStrokes(next);
            }}
          />
        </>
      );
    }
    mount(<Host />);
    drag([100, 50], [200, 100]);
    drag([120, 60], [160, 80]);
    // 受け入れられた変更は、履歴に積む（元に戻せる・やり直せる）
    fireEvent.click(tool('元に戻す'));
    expect(counts).toEqual([1, 2, 1]);
    expect(tool('やり直す')).not.toHaveAttribute('aria-disabled');
    expect(status()).toBe('線は 1 本');
    fireEvent.click(screen.getByRole('button', { name: '次の絵' }));
    expect(tool('元に戻す')).toHaveAttribute('aria-disabled', 'true');
    expect(tool('やり直す')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(tool('元に戻す'));
    expect(counts).toEqual([1, 2, 1]);
    // 読み上げの文も空に戻す（次に引いた 1 本目が、前と同じ文でも伝わる）
    expect(status()).toBe('');
    drag([100, 50], [200, 100]);
    expect(status()).toBe('線は 1 本');
  });

  it('U-66 value を渡していないとき、絵を替えたら、線と履歴を空にして知らせる', () => {
    const onValueChange = vi.fn();
    mockCanvas();
    const { rerender } = render(<MaskPainter src="photo.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    stage().getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200, toJSON: () => ({}) });
    drag([100, 50], [200, 100]);
    drag([120, 60], [160, 80]);
    rerender(<MaskPainter src="other.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    fireEvent.load(document.querySelector('.g-mask-image') as HTMLElement);
    for (const name of ['元に戻す', 'やり直す', 'すべて消す']) expect(tool(name)).toHaveAttribute('aria-disabled', 'true');
    // 線が無いままなら、絵を替えても知らせない
    const calls = onValueChange.mock.calls.length;
    rerender(<MaskPainter src="third.jpg" alt="" label="マスク" onValueChange={onValueChange} />);
    expect(onValueChange).toHaveBeenCalledTimes(calls);
  });

  it('U-66 defaultBrushSize が数でなければ、既定の太さ（8）にする', () => {
    const onValueChange = vi.fn();
    mount(<MaskPainter src="photo.jpg" alt="" label="マスク" defaultBrushSize={Number.NaN} onValueChange={onValueChange} />);
    expect(size().value).toBe('8');
    expect((document.querySelector('.g-mask-cursor') as HTMLElement).style.inlineSize).toBe('8%');
    drag([100, 50], [200, 100]);
    expect((onValueChange.mock.lastCall?.[0] as MaskStroke[])[0]?.size).toBe(0.08);
  });

  it('U-66 文言は英語にできる。data-* と className は根に付き、crossOrigin は絵に付く', () => {
    mount(
      <GassanProvider labels={englishLabels}>
        <MaskPainter src="photo.jpg" alt="" label="Mask" className="mine" data-testid="mask" crossOrigin="anonymous" />
      </GassanProvider>,
    );
    expect(screen.getByRole('button', { name: 'Mask painting surface' })).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Mask tools' })).toBeInTheDocument();
    for (const name of ['Brush', 'Eraser', 'Undo', 'Redo', 'Clear all']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Size' })).toBeInTheDocument();
    drag([100, 50], [200, 100]);
    expect(status()).toBe('1 stroke');
    drag([100, 50], [200, 100]);
    expect(status()).toBe('2 strokes');
    expect(screen.getByTestId('mask')).toHaveClass('g-mask', 'mine');
    expect(document.querySelector('.g-mask-image')).toHaveAttribute('crossorigin', 'anonymous');
  });

  it('U-66 CSS: 面は絵の比率の箱で、引いている間にページを送らせない。線はアクセント色を半透明で重ね、位置は文書の向きで入れ替えない', () => {
    expect(css).toMatch(/\.g-mask-stage \{[^}]*direction: ltr;[^}]*inline-size: min\(100%, calc\(var\(--g-mask-max-block-size, 26rem\) \* var\(--g-mask-ratio, 1\)\)\);\s*aspect-ratio: var\(--g-mask-ratio, auto\);/);
    expect(css).toMatch(/\.g-mask-canvas \{[^}]*color: var\(--g-accent\); opacity: 0\.55; pointer-events: none; \}/);
    expect(css).toMatch(/\.g-mask-surface \{[^}]*cursor: crosshair; touch-action: none; \}/);
    expect(css).toMatch(/\.g-mask-surface:focus-visible \{ outline: 2px solid var\(--g-focus\); outline-offset: -3px; \}/);
    expect(css).toMatch(/\.g-mask-cursor \{[^}]*pointer-events: none;\s*visibility: hidden;/);
    expect(css).toMatch(/\.g-mask-stage\[data-active\] > \.g-mask-cursor,\s*\.g-mask-surface:focus-visible ~ \.g-mask-cursor \{ visibility: visible; \}/);
    expect(css).toMatch(/\.g-mask-canvas \{ forced-color-adjust: none; color: Highlight; \}/);
    // 名前つきのスライダーの行は、調整のパネルと同じもの
    expect(css).toMatch(/\.g-adjust-row \.g-slider-value \{ min-inline-size: 4ch; \}/);
  });
});
