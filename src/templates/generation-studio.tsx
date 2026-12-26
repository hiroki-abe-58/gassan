import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Button } from '../button';
import { RadioCards } from '../choices';
import { EmptyState } from '../display';
import { ModalField, ModalFieldset } from '../fields';
import { GenerationQueue, type GenerationJob } from '../generation-queue';
import { ImageViewer } from '../image-viewer';
import { ModalNumberField, ModalTextarea } from '../inputs';
import { submitOnModEnter } from '../internal/dom';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { useLabels } from '../labels';
import { type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { ThumbnailGrid, type ThumbnailItem } from '../thumbnail-grid';
import { FormError, runAction, type SubmitResult } from './form';
import { generationStudioLabels } from './labels';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 大きさの選択肢（モデルが作れる大きさ）。 */
export interface GenerationSize {
  id: string;
  /** 選択肢の名前（「正方形」「横長 16:9」）。 */
  label: string;
}

/** 「生成する」で渡す値。 */
export interface GenerationRequest {
  /** 前後の空白を除いた文。 */
  prompt: string;
  /** 絵に入れたくないもの。欄を出していなければ、空の文字列。 */
  negativePrompt: string;
  /** 大きさの id。sizes を渡していなければ undefined。 */
  size: string | undefined;
  count: number;
  /** シード。null は「決めない」（毎回ちがう絵）。 */
  seed: number | null;
}

/** 生成した絵。 */
export interface GenerationResult extends ThumbnailItem {
  /** 絵の下の説明（「シード 1234」など）。ビューアでも見せる。 */
  caption?: string;
  /** ビューアで見せる大きい絵。省くと src。 */
  fullSrc?: string;
  /** 絵の大きさ（px）。渡すと、ビューアが読み込む前から場所を確保する。 */
  width?: number;
  height?: number;
}

export interface GenerationStudioPageProps extends DataAttributes {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  /** 見出しの横に置く操作（履歴へのリンクなど）。 */
  actions?: ReactNode;
  /** 大きさの選択肢。省くか、1 つだけなら、欄を出さない（1 つのときは、その id を渡す）。 */
  sizes?: readonly GenerationSize[];
  /** 1 回に作れる枚数の上限。既定 4。1 なら、欄を出さない。 */
  maxCount?: number;
  /** シードの欄を出すか。既定 true。 */
  seed?: boolean;
  /** 絵に入れたくないものを書く欄（ネガティブプロンプト）を出すか。既定 false。 */
  negativePrompt?: boolean;
  /** プロンプトの字数の上限。 */
  maxLength?: number;
  /** 初めの値（前の続きから始める）。 */
  defaultValue?: Partial<GenerationRequest>;
  /**
   * 「生成する」を押したとき。受け付けたら戻る（でき上がりを待たなくてよい。待つ間は、ボタンが押せない）。
   * error を返すと、理由をフォームの上に出す。プロンプトと設定は、送った後も残す（少し変えて、また作るため）。
   */
  onGenerate: (request: GenerationRequest) => SubmitResult | Promise<SubmitResult>;
  /** 待ち行列（U-67）。渡すと、結果の上に出す。 */
  jobs?: readonly GenerationJob[];
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
  onRemove?: (id: string) => void;
  /** 生成した絵。見せたい順に並べて渡す（新しいものを先に、など）。 */
  results: readonly GenerationResult[];
  /** 絵ごとの操作（保存・削除など）。ボタンの名前には、どの絵のことかを入れる。 */
  resultActions?: (result: GenerationResult, index: number) => ReactNode;
  className?: string;
}

const GENERATION_LABELS = { generationStudio: generationStudioLabels } as const;

/**
 * 画像の生成。P-69。AppShell の中に置く中身。
 *
 * プロンプトと設定（大きさ・枚数・シード）のフォーム、待ち行列（U-67）、結果の一覧（U-68）を 1 つのページにまとめる。
 * ページは生成しない。「生成する」で値を渡し、待ち行列と結果は利用側が渡す。プロンプトが空なら、送らずに
 * 欄へフォーカスを戻して、直す所を欄に出す。結果の絵を押すと、ビューア（U-49）で大きく見られる。
 */
export function GenerationStudioPage({
  title,
  description,
  breadcrumbs,
  actions,
  sizes = [],
  maxCount = 4,
  seed: withSeed = true,
  negativePrompt: withNegative = false,
  maxLength,
  defaultValue,
  onGenerate,
  jobs,
  onCancel,
  onRetry,
  onRemove,
  results,
  resultActions,
  className,
  ...rest
}: GenerationStudioPageProps): ReactNode {
  const { generationStudio: l } = useTemplateLabels(GENERATION_LABELS);
  const gassan = useLabels();
  const headingId = useId();
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState(defaultValue?.prompt ?? '');
  const [negative, setNegative] = useState(defaultValue?.negativePrompt ?? '');
  // 選んだ値は覚えておき、見せる値・送る値は、いまの選択肢と上限から描くたびに導く（sizes と maxCount は、後から届く・替わることがある）
  const [wantedSize, setSize] = useState(defaultValue?.size);
  const size = sizes.some((item) => item.id === wantedSize) ? wantedSize : sizes[0]?.id;
  const [wantedCount, setCount] = useState(defaultValue?.count ?? 1);
  const count = Math.min(maxCount, Math.max(1, Number.isFinite(wantedCount) ? wantedCount : 1));
  const [seed, setSeed] = useState<number | null>(defaultValue?.seed ?? null);
  /** 送ろうとした後は、空のプロンプトを欄で責める（打っている途中では責めない）。 */
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ReactNode>(null);
  /** ビューアで見ている絵（id で持つ。新しい絵が前に足されても、見ている絵は変わらない）。 */
  const [viewing, setViewing] = useState<string | null>(null);
  const viewIndex = results.findIndex((result) => result.id === viewing);

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (pending) return;
    const text = prompt.trim();
    if (text === '') {
      setAttempted(true);
      promptRef.current?.focus();
      return;
    }
    setAttempted(false);
    setFailure(null);
    setPending(true);
    // シードは、0 以上の整数に直して渡す（欄の下限は、欄を離れたときにしか効かない。Enter で送ると、打ったままの数が来る）
    const fixedSeed = withSeed && seed !== null && Number.isFinite(seed) ? Math.max(0, Math.round(seed)) : null;
    void runAction(() => onGenerate({ prompt: text, negativePrompt: withNegative ? negative.trim() : '', size, count, seed: fixedSeed }), l.generateFailed).then((error) => {
      setPending(false);
      setFailure(error);
    });
  };

  const number = new Intl.NumberFormat(gassan.locale);
  return (
    <div {...domPassthrough(rest, 'GenerationStudioPage')} className={cx('g-generation', className)}>
      <PageHeader title={title} description={description} breadcrumbs={breadcrumbs} actions={actions} />
      <div className="g-generation-body">
        <form className="g-generation-form" aria-label={l.settings} noValidate onSubmit={submit}>
          <FormError>{failure}</FormError>
          <ModalField label={l.prompt} required requiredBadge={false} error={attempted && prompt.trim() === '' ? l.promptRequired : undefined}>
            {(control) => (
              <ModalTextarea {...control} ref={promptRef} rows={4} maxLength={maxLength} value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={submitOnModEnter} />
            )}
          </ModalField>
          {withNegative ? (
            <ModalField label={l.negativePrompt}>
              {(control) => <ModalTextarea {...control} rows={2} value={negative} onChange={(event) => setNegative(event.target.value)} onKeyDown={submitOnModEnter} />}
            </ModalField>
          ) : null}
          {sizes.length > 1 ? (
            <ModalFieldset label={l.size} required requiredBadge={false}>
              <RadioCards variant="chip" options={sizes.map((item) => ({ value: item.id, label: item.label }))} value={size ?? null} onValueChange={setSize} />
            </ModalFieldset>
          ) : null}
          {maxCount > 1 ? (
            <ModalFieldset label={l.count} required requiredBadge={false}>
              <RadioCards
                variant="chip"
                options={Array.from({ length: maxCount }, (_, index) => ({ value: String(index + 1), label: number.format(index + 1) }))}
                value={String(count)}
                onValueChange={(value) => setCount(Number(value))}
              />
            </ModalFieldset>
          ) : null}
          {withSeed ? (
            <ModalField label={l.seed} help={l.seedHelp}>
              {(control) => <ModalNumberField {...control} min={0} placeholder={l.seedRandom} value={seed} onValueChange={setSeed} />}
            </ModalField>
          ) : null}
          <Button variant="primary" type="submit" loading={pending}>
            {l.generate}
          </Button>
        </form>
        <div className="g-generation-output">
          {jobs ? <GenerationQueue items={jobs} onCancel={onCancel} onRetry={onRetry} onRemove={onRemove} /> : null}
          <section className="g-generation-results" aria-labelledby={headingId}>
            <div className="g-generation-results-header">
              <h2 id={headingId} className="g-generation-heading">
                {l.results}
              </h2>
              {results.length > 0 ? <span className="g-generation-count">{l.resultsCount(number.format(results.length))}</span> : null}
            </div>
            {results.length > 0 ? (
              <ThumbnailGrid label={l.results} items={results} fit="contain" onOpen={(index) => setViewing(results[index]?.id ?? null)} actions={resultActions} />
            ) : (
              <EmptyState title={l.empty} description={l.emptyDescription} headingLevel={3} />
            )}
          </section>
        </div>
      </div>
      <ImageViewer
        open={viewIndex >= 0}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        label={l.results}
        images={results.map((result) => ({ src: result.fullSrc ?? result.src, alt: result.alt, caption: result.caption, width: result.width, height: result.height }))}
        index={Math.max(viewIndex, 0)}
        onIndexChange={(index) => setViewing(results[index]?.id ?? null)}
      />
    </div>
  );
}
