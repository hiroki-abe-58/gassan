import { useEffect, useState, type ReactNode } from 'react';

import { Button } from '../button';
import { ModalSegmented } from '../choices';
import { ImageAdjustPanel, ImageFilterPicker, ImageHistogram } from '../image-adjust';
import { ImageCropper } from '../image-cropper';
import { readImageHistogram, renderImage, type RenderImageOptions } from '../image-edit';
import { ImagePreview } from '../image-preview';
import { IMAGE_FILTERS, NO_ADJUSTMENTS, type ImageAdjustments, type ImageFilter, type ImageHistogramData } from '../internal/color-matrix';
import { FULL_CROP, type ImageCrop } from '../internal/crop';
import { useUndoHistory } from '../internal/history';
import { useLiveStatus } from '../internal/live-status';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { Tabs } from '../tabs';
import { FormError, runAction, type SubmitResult } from './form';
import { HistoryButtons } from './history-buttons';
import { photoEditorLabels } from './labels';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 写真に掛けた編集。画素は持たない（絵にするのは renderImage）。 */
export interface PhotoEdits {
  crop: ImageCrop;
  adjustments: ImageAdjustments;
  /** フィルターの id。 */
  filter: string;
}

/** 切り抜く比率の選択肢。 */
export interface PhotoAspect {
  id: string;
  /** 選択肢に出す名前（「1:1」など）。 */
  label: string;
  /** 幅 ÷ 高さ。省くと、比率を固定しない。 */
  value?: number;
}

export interface PhotoEditorPageProps extends DataAttributes {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  /** 編集する絵。別のオリジンなら、CORS で読めること（保存のときに、画素を取り出す）。 */
  src: string;
  /** 絵の代替テキスト。B-08。 */
  alt: string;
  crossOrigin?: 'anonymous' | 'use-credentials';
  /** 初めの編集（前に保存した編集の続きから始めるとき）。省いた所は、変えていない値から始める。 */
  defaultValue?: { crop?: ImageCrop; adjustments?: Partial<ImageAdjustments>; filter?: string };
  /** 編集が変わったとき（元に戻す・やり直す・切り抜きの部品が比率に合わせて枠を直したときも含む）。 */
  onValueChange?: (edits: PhotoEdits) => void;
  /** 並べるフィルター。既定は組み込みの 7 つ（IMAGE_FILTERS）。 */
  filters?: readonly ImageFilter[];
  /** 切り抜く比率の選択肢。既定は、自由・1:1・4:3・16:9。1 つだけ渡すと、その比率に固定して、選択肢を出さない。 */
  aspects?: readonly PhotoAspect[];
  /** 保存する絵の形式・品質・長い辺の上限・地の色（renderImage と同じ）。 */
  output?: Pick<RenderImageOptions, 'type' | 'quality' | 'maxSize' | 'background'>;
  /** 保存する。編集を掛けた絵と、編集の値を渡す。error を返すと、ページの上に出す。 */
  onSave: (image: Blob, edits: PhotoEdits) => SubmitResult | Promise<SubmitResult>;
  /** 見出しの横に足す操作（やめるリンクなど）。元に戻す・やり直す・保存の前に置く。 */
  actions?: ReactNode;
  className?: string;
}

const PHOTO_EDITOR_LABELS = { photoEditor: photoEditorLabels } as const;

const TOOLS = ['crop', 'adjust', 'filter'] as const;
type Tool = (typeof TOOLS)[number];

/** 元に戻す 1 回ぶん。比率の選択も一緒に戻す（比率だけ残すと、戻した枠を、切り抜きの部品がまた直してしまう）。 */
interface Snapshot {
  edits: PhotoEdits;
  aspect: string | undefined;
}

/** 平らな値（切り抜き・調整）が、同じ中身か。 */
const sameValues = <T extends object>(a: T, b: T): boolean => (Object.keys(a) as (keyof T)[]).every((key) => a[key] === b[key]);

const sameEdits = (a: PhotoEdits, b: PhotoEdits): boolean => a.filter === b.filter && sameValues(a.crop, b.crop) && sameValues(a.adjustments, b.adjustments);

/** 絵いっぱい（比率を固定していれば、その比率で収まる最大）の、中央の枠か。「リセット」が作る枠。 */
const fillsImage = (crop: ImageCrop): boolean => (crop.width === 1 || crop.height === 1) && crop.x === (1 - crop.width) / 2 && crop.y === (1 - crop.height) / 2;

/**
 * 枠を動かした・大きさを変えただけなら、続けた分を 1 回で戻す。回す・反転は、1 回ずつ戻す。
 * リセット（絵いっぱいの枠に戻る）も、1 回ぶん（直前に動かした分とまとめると、リセットを取り消せない）。
 */
const cropTag = (before: ImageCrop, after: ImageCrop): string | undefined =>
  before.rotate === after.rotate && before.flipX === after.flipX && before.flipY === after.flipY && !fillsImage(after) ? 'crop' : undefined;

/**
 * 同じスライダーを続けて動かした分は、1 回で戻す。リセット（全部が 0 になる）は、1 回ぶん
 * （1 本だけ動かしていたときも、そのスライダーの分とまとめない。まとめると、リセットを取り消せない）。
 */
function adjustTag(before: ImageAdjustments, after: ImageAdjustments): string | undefined {
  const changed = (Object.keys(after) as (keyof ImageAdjustments)[]).filter((key) => before[key] !== after[key]);
  return changed.length === 1 && !sameValues(after, NO_ADJUSTMENTS) ? `adjust:${String(changed[0])}` : undefined;
}

/**
 * 写真の編集。P-68。AppShell の中に置く中身。
 *
 * 切り抜き（回転・反転）・色の調整・フィルターを、タブで切り替えて 1 枚の写真に掛ける。編集は値（PhotoEdits）で持ち、
 * 画素は保存のときにだけ作る（renderImage）。見えている絵と、保存される絵は同じ式。元に戻す・やり直すを持ち、
 * 同じつまみを続けて動かした分は 1 回で戻す。調整とフィルターの間は、掛ける前の色と見比べられる。
 * 保存に失敗したら、理由をページの上に出して、編集は残す。
 */
export function PhotoEditorPage({
  title,
  description,
  breadcrumbs,
  src,
  alt,
  crossOrigin,
  defaultValue,
  onValueChange,
  filters = IMAGE_FILTERS,
  aspects,
  output,
  onSave,
  actions,
  className,
  ...rest
}: PhotoEditorPageProps): ReactNode {
  const { photoEditor: l } = useTemplateLabels(PHOTO_EDITOR_LABELS);
  const choices: readonly PhotoAspect[] = aspects ?? [
    { id: 'free', label: l.aspectFree },
    { id: '1:1', label: '1:1', value: 1 },
    { id: '4:3', label: '4:3', value: 4 / 3 },
    { id: '16:9', label: '16:9', value: 16 / 9 },
  ];
  const [edits, setEdits] = useState<PhotoEdits>(() => ({
    crop: defaultValue?.crop ?? FULL_CROP,
    adjustments: { ...NO_ADJUSTMENTS, ...defaultValue?.adjustments },
    filter: defaultValue?.filter ?? filters[0]?.id ?? '',
  }));
  const history = useUndoHistory<Snapshot>();
  const [tool, setTool] = useState<Tool>('crop');
  const [aspect, setAspect] = useState(choices[0]?.id);
  const [original, setOriginal] = useState(false);
  // 同じ文が続いても（元に戻すを続けて押す）、読み上げの節を作り直して伝える
  const [status, setStatus] = useLiveStatus();
  const [error, setError] = useState<ReactNode>(null);
  const [histogram, setHistogram] = useState<ImageHistogramData | null>(null);
  const filter = filters.find((item) => item.id === edits.filter);

  /** 履歴に積まずに、値を替える（人が変えたのではないとき）。 */
  const adopt = (next: PhotoEdits): void => {
    setEdits(next);
    // 変えた結果を見せる（元の色のままだと、変えたのに絵が動かない）
    setOriginal(false);
    setStatus('');
    onValueChange?.(next);
  };
  const change = (next: PhotoEdits, tag?: string): void => {
    // 何も変わらない操作（変えていないときのリセット・端での矢印キー）は、積まない（戻すものが無く、やり直す先だけが消える）
    if (sameEdits(edits, next)) return;
    history.record({ edits, aspect }, tag);
    adopt(next);
  };
  /** 比率を選ぶ。枠は、切り抜きの部品が比率に合わせて直す（その分は積まないので、戻すのは 1 回）。 */
  const pickAspect = (id: string): void => {
    history.record({ edits, aspect });
    setAspect(id);
    setStatus('');
  };
  const step = (direction: 'undo' | 'redo'): void => {
    const target = history[direction]({ edits, aspect });
    if (!target) return;
    setEdits(target.edits);
    setAspect(target.aspect);
    setOriginal(false);
    setStatus(direction === 'undo' ? l.undone : l.redone);
    onValueChange?.(target.edits);
  };

  useEffect(() => {
    if (tool !== 'adjust') return undefined;
    let stale = false;
    readImageHistogram(src, { crop: edits.crop, adjustments: edits.adjustments, filter }).then(
      (data) => {
        if (!stale) setHistogram(data);
      },
      // 画素を読めない絵（別のオリジンで、CORS が無い）では、図を空のままにする。保存のときに、理由を出す
      () => {
        if (!stale) setHistogram(null);
      },
    );
    return () => {
      stale = true;
    };
  }, [tool, src, edits, filter]);

  const save = async (): Promise<void> => {
    setError(null);
    setError(await runAction(async () => onSave(await renderImage(src, { ...output, crop: edits.crop, adjustments: edits.adjustments, filter }), edits), l.saveFailed));
  };

  return (
    <div {...domPassthrough(rest, 'PhotoEditorPage')} className={cx('g-photo-editor', className)}>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        actions={
          <>
            {actions}
            <HistoryButtons history={history} onStep={step} />
            <Button variant="primary" onAction={save}>
              {l.save}
            </Button>
          </>
        }
      >
        <Tabs
          label={l.tools}
          items={[
            { value: 'crop', label: l.crop },
            { value: 'adjust', label: l.adjust },
            { value: 'filter', label: l.filter },
          ]}
          value={tool}
          onValueChange={(value) => {
            setTool(TOOLS.find((item) => item === value) ?? 'crop');
            setOriginal(false);
          }}
        />
      </PageHeader>
      <FormError>{error}</FormError>
      {status}
      <div className="g-photo-editor-body" data-tool={tool}>
        <div className="g-photo-editor-stage">
          {tool === 'crop' ? (
            <>
              {choices.length > 1 ? (
                <ModalSegmented aria-label={l.aspect} options={choices.map((choice) => ({ value: choice.id, label: choice.label }))} value={aspect} onValueChange={pickAspect} />
              ) : null}
              <ImageCropper
                label={l.crop}
                src={src}
                alt={alt}
                crossOrigin={crossOrigin}
                aspect={choices.find((choice) => choice.id === aspect)?.value}
                value={edits.crop}
                onValueChange={(crop, reason) => (reason === 'conform' ? adopt({ ...edits, crop }) : change({ ...edits, crop }, cropTag(edits.crop, crop)))}
                adjustments={edits.adjustments}
                filter={filter}
              />
            </>
          ) : (
            <>
              <ImagePreview
                src={src}
                alt={alt}
                crossOrigin={crossOrigin}
                crop={edits.crop}
                adjustments={original ? undefined : edits.adjustments}
                filter={original ? undefined : filter}
              />
              <Button size="sm" aria-pressed={original} onClick={() => setOriginal(!original)}>
                {l.original}
              </Button>
            </>
          )}
        </div>
        {tool === 'adjust' ? (
          <div className="g-photo-editor-panel">
            <ImageHistogram label={l.histogram} data={histogram} />
            <ImageAdjustPanel label={l.adjust} value={edits.adjustments} onValueChange={(adjustments) => change({ ...edits, adjustments }, adjustTag(edits.adjustments, adjustments))} />
          </div>
        ) : null}
        {tool === 'filter' ? (
          <div className="g-photo-editor-panel">
            <ImageFilterPicker label={l.filter} src={src} crossOrigin={crossOrigin} filters={filters} value={edits.filter} onValueChange={(id) => change({ ...edits, filter: id })} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
