/**
 * 絵の書き出し（U-60・U-61・U-65・U-66）。切り抜き・回転・反転・色の調整を、Canvas 2D で画素に適用する。
 * マスクの線を絵にする・レイヤーを 1 枚に重ねるのも、ここ。
 * ブラウザでだけ動く（呼ぶまで DOM に触らないので、サーバーで import しても壊れない）。
 */
import { applyColorMatrix, countHistogram, imageColorMatrix, type ImageAdjustments, type ImageFilter, type ImageHistogramData } from './internal/color-matrix';
import { cropPixels, displayedSize, FULL_CROP, type ImageCrop } from './internal/crop';
import { paintMask, type MaskStroke } from './internal/mask';

/** 書き出す元の絵。文字列は URL（別のオリジンなら、CORS で読めること）。 */
export type ImageSource = string | Blob | HTMLImageElement | HTMLCanvasElement | ImageBitmap;

/** 絵に掛ける編集。 */
export interface ImageEditOptions {
  /** 切り抜き・回転・反転（ImageCropper の値）。省くと、絵の全体をそのまま。 */
  crop?: ImageCrop;
  /** 色の調整（ImageAdjustPanel の値）。 */
  adjustments?: Partial<ImageAdjustments>;
  /** フィルター（ImageFilterPicker の値）。調整より先に掛かる。 */
  filter?: ImageFilter;
}

export interface RenderImageOptions extends ImageEditOptions {
  /** 書き出す形式。既定 'image/png'。 */
  type?: string;
  /** JPEG / WebP の品質（0〜1）。省くと、ブラウザの既定。 */
  quality?: number;
  /** 長い辺の上限（画素）。超えるときは、比率を保って縮める。 */
  maxSize?: number;
  /** 透けた所の地の色。JPEG は透けを持てないので、既定は白（ほかの形式では、透けたまま）。 */
  background?: string;
}

interface Loaded {
  image: CanvasImageSource;
  width: number;
  height: number;
  /** 読むために作ったものを片づける。 */
  release?: () => void;
}

async function load(source: ImageSource): Promise<Loaded> {
  if (typeof source === 'string') {
    const image = new Image();
    // 別のオリジンの絵は、CORS で読めないと、キャンバスから取り出せない（読めなければ、ここで失敗する）
    image.crossOrigin = 'anonymous';
    image.src = source;
    await image.decode();
    return { image, width: image.naturalWidth, height: image.naturalHeight };
  }
  if (source instanceof Blob) {
    const bitmap = await createImageBitmap(source);
    return { image: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
  }
  if ('naturalWidth' in source) {
    if (!source.complete || source.naturalWidth === 0) await source.decode();
    return { image: source, width: source.naturalWidth, height: source.naturalHeight };
  }
  return { image: source, width: source.width, height: source.height };
}

interface Surface {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
}

/** 書き出し用のキャンバスを作る。大きさは、1 画素以上の整数にする。 */
function surface(width: number, height: number, caller: string): Surface {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext('2d');
  if (!context) throw new Error(`${caller}: 2D のキャンバスを使えない。`);
  context.imageSmoothingQuality = 'high';
  return { canvas, context };
}

/** 面の全体を、合成の仕方を決めて、1 色で塗る。 */
function flood({ canvas, context }: Surface, operation: GlobalCompositeOperation, color: string): void {
  context.globalCompositeOperation = operation;
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

/** キャンバスを Blob にする。 */
function toBlob(canvas: HTMLCanvasElement, type: string, quality: number | undefined, caller: string): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(`${caller}: 絵を書き出せなかった。`))), type, quality);
  });
}

/** 編集を掛けた絵を、新しいキャンバスに描く。maxSize を渡すと、長い辺をそこまで縮める。 */
function paint({ image, width, height }: Loaded, edits: ImageEditOptions, maxSize: number | undefined, caller: string): Surface {
  const crop = edits.crop ?? FULL_CROP;
  const shown = displayedSize(crop.rotate, { width, height });
  const area = cropPixels(crop, width, height);
  const scale = maxSize ? Math.min(1, maxSize / Math.max(area.width, area.height)) : 1;
  const { canvas, context } = surface(area.width * scale, area.height * scale, caller);
  context.save();
  // 絵の中心を原点にして、反転 → 回転 → 切り抜く範囲の左上をキャンバスの左上へ → 縮小、の順に掛かる
  context.scale(canvas.width / area.width, canvas.height / area.height);
  context.translate(shown.width / 2 - area.x, shown.height / 2 - area.y);
  context.rotate((crop.rotate * Math.PI) / 180);
  context.scale(crop.flipX ? -1 : 1, crop.flipY ? -1 : 1);
  context.drawImage(image, -width / 2, -height / 2, width, height);
  context.restore();
  const matrix = imageColorMatrix(edits.adjustments, edits.filter);
  if (matrix) {
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    applyColorMatrix(pixels.data, matrix);
    context.putImageData(pixels, 0, 0);
  }
  return { canvas, context };
}

/**
 * 絵を、切り抜き・回転・反転・色の調整を適用して書き出す。
 *
 * ```ts
 * const blob = await renderImage(file, { crop, adjustments, type: 'image/jpeg', quality: 0.9, maxSize: 1024 });
 * ```
 */
export async function renderImage(source: ImageSource, options: RenderImageOptions = {}): Promise<Blob> {
  const loaded = await load(source);
  try {
    const painted = paint(loaded, options, options.maxSize, 'renderImage');
    const type = options.type ?? 'image/png';
    const background = options.background ?? (type === 'image/jpeg' ? '#fff' : undefined);
    // 地は、絵の下に敷く（色の調整は、地には掛けない）
    if (background) flood(painted, 'destination-over', background);
    return await toBlob(painted.canvas, type, options.quality, 'renderImage');
  } finally {
    loaded.release?.();
  }
}

/** 分布を数えるときの、絵の長い辺（画素）。分布の形を見るには、これで足りる。 */
const HISTOGRAM_SIZE = 256;

/**
 * 絵の明るさの分布を数える（編集を掛けた後の絵で）。ImageHistogram に渡す。
 *
 * ```ts
 * const data = await readImageHistogram(image, { adjustments });
 * ```
 */
export async function readImageHistogram(source: ImageSource, options: ImageEditOptions = {}): Promise<ImageHistogramData> {
  const loaded = await load(source);
  try {
    const { canvas, context } = paint(loaded, options, HISTOGRAM_SIZE, 'readImageHistogram');
    return countHistogram(context.getImageData(0, 0, canvas.width, canvas.height).data);
  } finally {
    loaded.release?.();
  }
}

export interface RenderMaskOptions {
  /** 書き出すマスクの幅と高さ（画素）。ふつうは、元の絵の画素数。 */
  width: number;
  height: number;
  /** true にすると、黒で埋めずに透かす（既定は、塗った所が白・ほかが黒の、不透明な絵）。 */
  alpha?: boolean;
  /** true にすると、塗った所と、塗っていない所を入れ替える。 */
  invert?: boolean;
  /** 書き出す形式。既定 'image/png'（透かすなら、透けを持てる形式にする）。 */
  type?: string;
}

/**
 * マスクの線（MaskPainter の値）を、絵にして書き出す。U-66。
 *
 * 既定は、塗った所が白・ほかが黒。受け取る側の決まりに合わせて、alpha と invert で替える
 * （alpha: 塗った所だけが白で、ほかは透ける。alpha + invert: 塗った所だけが透ける）。
 *
 * ```ts
 * const mask = await renderMask(strokes, { width: image.naturalWidth, height: image.naturalHeight });
 * ```
 */
export async function renderMask(strokes: readonly MaskStroke[], options: RenderMaskOptions): Promise<Blob> {
  const mask = surface(options.width, options.height, 'renderMask');
  paintMask(mask.context, strokes, mask.canvas.width, mask.canvas.height);
  if (options.invert) {
    // 塗った所の外だけを白にする。透かさないなら、塗った所を黒にしてから、下に白を敷く
    if (options.alpha) flood(mask, 'source-out', '#fff');
    else {
      flood(mask, 'source-in', '#000');
      flood(mask, 'destination-over', '#fff');
    }
  } else if (!options.alpha) flood(mask, 'destination-over', '#000');
  return toBlob(mask.canvas, options.type ?? 'image/png', undefined, 'renderMask');
}

/** 重ねるレイヤー（LayerPanel の ImageLayer に、絵を足したもの）。 */
export interface FlattenLayer {
  source: ImageSource;
  /** 既定 true。false のレイヤーは描かない。 */
  visible?: boolean;
  /** 不透明度（0〜100）。既定 100。 */
  opacity?: number;
}

export interface FlattenLayersOptions {
  /** 書き出す絵の幅と高さ（画素）。省くと、いちばん下（並びの最後）のレイヤーの画素数。 */
  width?: number;
  height?: number;
  /** 書き出す形式。既定 'image/png'。 */
  type?: string;
  /** JPEG / WebP の品質（0〜1）。省くと、ブラウザの既定。 */
  quality?: number;
  /** 透けた所の地の色。JPEG は透けを持てないので、既定は白（ほかの形式では、透けたまま）。 */
  background?: string;
}

/**
 * レイヤーを 1 枚の絵に重ねて書き出す。U-65。
 *
 * 並びは LayerPanel と同じで、先頭が手前。どのレイヤーも、面いっぱいに描く（位置や大きさは持たない）。
 *
 * ```ts
 * const blob = await flattenLayers(layers.map((layer) => ({ ...layer, source: sources[layer.id] })));
 * ```
 */
export async function flattenLayers(layers: readonly FlattenLayer[], options: FlattenLayersOptions = {}): Promise<Blob> {
  // 奥から順に読んで、描く（大きさを決めるのが、いちばん奥のレイヤーなので）
  const stack = [...layers].reverse();
  const loaded: Loaded[] = [];
  try {
    for (const layer of stack) loaded.push(await load(layer.source));
    const base = loaded[0];
    if (!base) throw new Error('flattenLayers: レイヤーが無い。');
    const flat = surface(options.width ?? base.width, options.height ?? base.height, 'flattenLayers');
    stack.forEach((layer, index) => {
      const image = loaded[index]?.image;
      // 数でない値を globalAlpha に入れると、ブラウザは無視して、前のレイヤーの濃さのまま描く。持たないときと同じ 100 にする
      const opacity = layer.opacity === undefined || Number.isNaN(layer.opacity) ? 100 : Math.min(100, Math.max(0, layer.opacity));
      if (!image || layer.visible === false || opacity === 0) return;
      flat.context.globalAlpha = opacity / 100;
      flat.context.drawImage(image, 0, 0, flat.canvas.width, flat.canvas.height);
    });
    flat.context.globalAlpha = 1;
    const type = options.type ?? 'image/png';
    const background = options.background ?? (type === 'image/jpeg' ? '#fff' : undefined);
    if (background) flood(flat, 'destination-over', background);
    return await toBlob(flat.canvas, type, options.quality, 'flattenLayers');
  } finally {
    for (const item of loaded) item.release?.();
  }
}
