import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Button } from '../button';
import { ModalField } from '../fields';
import { ImageCompare } from '../image-compare';
import { ModalTextarea } from '../inputs';
import { submitOnModEnter } from '../internal/dom';
import { type MaskStroke } from '../internal/mask';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { MaskPainter } from '../mask-painter';
import { type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { FormError, runAction, type SubmitResult } from './form';
import { inpaintLabels } from './labels';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 「描き直す」で渡す値。 */
export interface InpaintRequest {
  /** 前後の空白を除いた文。 */
  prompt: string;
  /** 塗った範囲（MaskPainter の値）。マスクの絵にするには、renderMask に渡す。 */
  strokes: MaskStroke[];
}

/** 描き直した絵。 */
export interface InpaintResult {
  src: string;
  alt: string;
}

export interface InpaintPageProps extends DataAttributes {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  /** 見出しの横に置く操作。 */
  actions?: ReactNode;
  /** 描き直す絵。 */
  src: string;
  alt: string;
  /** 絵の画素数。前後の比較の形を決める（マスクを書き出すときにも、同じ数を使う）。 */
  width: number;
  height: number;
  /** プロンプトを必ず書かせるか。既定 true。範囲だけで足りる（塗った所を消す、など）なら false。 */
  promptRequired?: boolean;
  /** プロンプトの字数の上限。 */
  maxLength?: number;
  /** 初めの値（前の続きから始める）。 */
  defaultValue?: { prompt?: string; strokes?: readonly MaskStroke[] };
  /**
   * 「描き直す」を押したとき。戻るまでは、ボタンを処理中にして、範囲を塗れなくする（でき上がるまで待ってよい）。
   * error を返すと、理由をフォームの上に出す。でき上がった絵は、result で渡す。
   */
  onGenerate: (request: InpaintRequest) => SubmitResult | Promise<SubmitResult>;
  /** 描き直した絵。渡すと、塗る面の代わりに、前後の比較を出す。 */
  result?: InpaintResult | null;
  /** 「この絵にする」。保存した後の移動と知らせは、利用側が決める。error を返すと、理由を比較の上に出す。 */
  onAccept: () => SubmitResult | Promise<SubmitResult>;
  /** 「戻って直す」。result を外すと、塗った範囲とプロンプトを残したまま、塗る面に戻る。 */
  onDiscard: () => void;
  className?: string;
}

const INPAINT_LABELS = { inpaint: inpaintLabels } as const;

/**
 * 描き直し（インペイント）。P-70。AppShell の中に置く中身。
 *
 * 絵の上で範囲を塗り（U-66）、プロンプトを書いて「描き直す」。でき上がった絵（result）が渡ると、前後の比較（U-50）に
 * 替わり、「この絵にする」か「戻って直す」かを選ぶ。ページは生成しない。範囲とプロンプトを渡し、絵は利用側が渡す。
 */
export function InpaintPage({
  title,
  description,
  breadcrumbs,
  actions,
  src,
  alt,
  width,
  height,
  promptRequired = true,
  maxLength,
  defaultValue,
  onGenerate,
  result,
  onAccept,
  onDiscard,
  className,
  ...rest
}: InpaintPageProps): ReactNode {
  const { inpaint: l } = useTemplateLabels(INPAINT_LABELS);
  const phrase = usePhrase();
  const headingId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [prompt, setPrompt] = useState(defaultValue?.prompt ?? '');
  const [strokes, setStrokes] = useState<readonly MaskStroke[]>(defaultValue?.strokes ?? []);
  /** 送ろうとした後は、足りない所を責める（塗っている・打っている途中では責めない）。 */
  const [attempted, setAttempted] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ReactNode>(null);
  /** 「この絵にする」の失敗と、それがどの絵（result の src）のことか。絵が替わったら、前の絵の失敗は出さない。 */
  const [acceptFailure, setAcceptFailure] = useState<{ src: string | undefined; error: ReactNode } | null>(null);
  // 絵（src）が替わったら、前の絵に塗った範囲は捨てる（割合で持つ線なので、別の絵にそのまま乗ってしまう）
  const [paintedOn, setPaintedOn] = useState(src);
  if (paintedOn !== src) {
    setPaintedOn(src);
    setStrokes([]);
  }
  const comparing = result !== null && result !== undefined;
  const painted = strokes.some((stroke) => stroke.tool === 'brush');
  const promptMissing = promptRequired && prompt.trim() === '';

  // 面が替わると、押したボタンが消える。比較に替わったら見出しへ、塗る面に戻ったらプロンプトへ、フォーカスを移す。
  // ページの外で何かをしている間（待つ間に、ほかの欄で打っている）は、奪わない
  const shown = useRef(comparing);
  useEffect(() => {
    if (shown.current === comparing) return;
    shown.current = comparing;
    const root = rootRef.current;
    const active = root?.ownerDocument.activeElement;
    if (root && (!active || active === root.ownerDocument.body || root.contains(active))) (comparing ? headingRef : promptRef).current?.focus();
  }, [comparing]);

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (pending) return;
    if (!painted || promptMissing) {
      setAttempted(true);
      // 先にある方（塗る面）から直させる
      if (painted) promptRef.current?.focus();
      else stageRef.current?.querySelector<HTMLElement>('.g-mask-surface')?.focus();
      return;
    }
    setAttempted(false);
    setFailure(null);
    setPending(true);
    void runAction(() => onGenerate({ prompt: prompt.trim(), strokes: [...strokes] }), l.generateFailed).then((error) => {
      setPending(false);
      setFailure(error);
    });
  };
  const accept = async (): Promise<void> => {
    const accepted = result?.src;
    setAcceptFailure(null);
    const error = await runAction(onAccept, l.acceptFailed);
    setAcceptFailure(error === null ? null : { src: accepted, error });
  };

  return (
    <div {...domPassthrough(rest, 'InpaintPage')} ref={rootRef} className={cx('g-inpaint', className)}>
      <PageHeader title={title} description={description} breadcrumbs={breadcrumbs} actions={actions} />
      {comparing ? (
        <section className="g-inpaint-compare" aria-labelledby={headingId}>
          <h2 id={headingId} ref={headingRef} className="g-inpaint-heading" tabIndex={-1}>
            {l.compare}
          </h2>
          <FormError>{acceptFailure?.src === result.src ? acceptFailure.error : null}</FormError>
          <ImageCompare label={l.compare} before={{ src, alt }} after={result} ratio={`${String(width)} / ${String(height)}`} />
          <div className="g-inpaint-actions">
            <Button variant="primary" onAction={accept}>
              {l.accept}
            </Button>
            <Button
              onClick={() => {
                setAcceptFailure(null);
                onDiscard();
              }}
            >
              {l.discard}
            </Button>
          </div>
        </section>
      ) : (
        <div className="g-inpaint-body">
          <div className="g-inpaint-stage" ref={stageRef}>
            <p className="g-inpaint-hint">{phrase(l.maskHelp)}</p>
            <FormError>{attempted && !painted ? l.maskRequired : null}</FormError>
            <MaskPainter label={l.mask} src={src} alt={alt} value={strokes} onValueChange={setStrokes} disabled={pending} />
          </div>
          <form className="g-inpaint-form" aria-label={l.form} noValidate onSubmit={submit}>
            <FormError>{failure}</FormError>
            <ModalField label={l.prompt} required={promptRequired} requiredBadge={false} error={attempted && promptMissing ? l.promptRequired : undefined}>
              {(control) => (
                <ModalTextarea {...control} ref={promptRef} rows={4} maxLength={maxLength} value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={submitOnModEnter} />
              )}
            </ModalField>
            <Button variant="primary" type="submit" loading={pending}>
              {l.generate}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
