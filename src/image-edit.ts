/**
 * 絵の書き出し（U-60・U-61）。切り抜き・回転・反転・色の調整を、Canvas 2D で画素に適用する。
 * ブラウザでだけ動く（呼ぶまで DOM に触らないので、サーバーで import しても壊れない）。
 */
import { applyColorMatrix, countHistogram, imageColorMatrix, type ImageAdjustments, type ImageFilter, type ImageHistogramData } from './internal/color-matrix';
import { cropPixels, displayedSize, FULL_CROP, type ImageCrop } from './internal/crop';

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

/** 編集を掛けた絵を、新しいキャンバスに描く。maxSize を渡すと、長い辺をそこまで縮める。 */
function paint({ image, width, height }: Loaded, edits: ImageEditOptions, maxSize: number | undefined, caller: string): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const crop = edits.crop ?? FULL_CROP;
  const shown = displayedSize(crop.rotate, { width, height });
  const area = cropPixels(crop, width, height);
  const scale = maxSize ? Math.min(1, maxSize / Math.max(area.width, area.height)) : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error(`${caller}: 2D のキャンバスを使えない。`);
  context.imageSmoothingQuality = 'high';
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
    const { canvas, context } = paint(loaded, options, options.maxSize, 'renderImage');
    const type = options.type ?? 'image/png';
    const background = options.background ?? (type === 'image/jpeg' ? '#fff' : undefined);
    if (background) {
      // 地は、絵の下に敷く（色の調整は、地には掛けない）
      context.globalCompositeOperation = 'destination-over';
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('renderImage: 絵を書き出せなかった。'))), type, options.quality);
    });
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
