import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Button } from '../button';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import type { BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { ErrorSummary, FormError, runAction, type SubmitResult } from './form';
import { commonLabels, resourceFormLabels } from './labels';
import { ConfirmDialog } from './page-parts';
import { SectionActions, SettingsSection } from './settings';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** フォームの 1 つの節（見出しと説明を左、入力欄を右に置く）。 */
export interface ResourceFormSection {
  /** 並びの識別子。 */
  id: string;
  title: ReactNode;
  description?: ReactNode;
  /** 入力欄（Field など）。値は利用側が持つ。 */
  children: ReactNode;
}

export interface ResourceFormPageProps extends DataAttributes {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  sections: readonly ResourceFormSection[];
  /** 新しく作るか、直すか。保存のボタンの名前が変わる（「作成」「保存」）。既定 'edit'。 */
  mode?: 'create' | 'edit';
  /** 変えた所があるか。true の間、保存の帯に「保存していない変更があります」を出し、ページを離れる前に確かめる。 */
  dirty: boolean;
  /** 直す所（[入力欄の id, 文]）。送信した後に 1 つでもあれば、まとめを出してフォーカスを移す。 */
  errors?: readonly (readonly [string, string])[];
  /** 保存する。直す所があれば、この中で errors を渡し直す。失敗の文を返すとフォームの上に出す。 */
  onSubmit: () => SubmitResult | Promise<SubmitResult>;
  /** 変更を捨てる（値を戻すのは利用側）。渡すと、変えた所がある間「変更を破棄」を出し、確かめてから呼ぶ。 */
  onDiscard?: () => void;
  /** 保存の帯の、保存の前に置く操作（「キャンセル」のリンクなど）。 */
  actions?: ReactNode;
  className?: string;
}

const RESOURCE_FORM_LABELS = { common: commonLabels, resourceForm: resourceFormLabels } as const;

const NO_ERRORS: readonly (readonly [string, string])[] = [];

/**
 * 記録の作成と編集。P-43。AppShell の中に置く中身。
 *
 * 節（見出しと説明を左、入力欄を右。P-13 と同じ形）を積み、下端に保存の帯を置く。帯は画面の下に貼り付き、
 * 変えた所がある間は「保存していない変更があります」を、保存したら「保存しました」を、いつも置いてある
 * role="status" で伝える。入力の値と検証は利用側が持ち、ここは流れを受け持つ: 送信の間は二度押しできず、
 * 直す所があればまとめを出してフォーカスを移し（P-03）、失敗しても入力は消さない。変えた所がある間は、
 * ページを離れる前にブラウザが確かめる。「変更を破棄」は確かめてから呼ぶ。
 */
export function ResourceFormPage({
  title,
  description,
  breadcrumbs,
  sections,
  mode = 'edit',
  dirty,
  errors = NO_ERRORS,
  onSubmit,
  onDiscard,
  actions,
  className,
  ...rest
}: ResourceFormPageProps): ReactNode {
  const { common, resourceForm: l } = useTemplateLabels(RESOURCE_FORM_LABELS);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<ReactNode>(null);
  /** 最後の送信が、失敗の文なしに終わったか。 */
  const [succeeded, setSucceeded] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const checkSummary = useRef(false);
  const hasErrors = errors.length > 0;

  // 送信が終わった後の描画で、直す所が残っていれば、まとめへフォーカスを移す（まとめは描いた後にしか無い）
  useEffect(() => {
    if (!checkSummary.current) return;
    checkSummary.current = false;
    if (hasErrors) summaryRef.current?.focus();
  });

  // 変えた所がある間は、ページを離れる（閉じる・読み込み直す）前にブラウザが確かめる
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    const failure = await runAction(onSubmit, common.submitFailed);
    setFormError(failure);
    setSucceeded(failure === null);
    setPending(false);
    checkSummary.current = true;
  };

  const status = pending ? null : dirty ? l.unsaved : succeeded && !hasErrors ? l.saved : null;

  return (
    <div {...domPassthrough(rest, 'ResourceFormPage')} className={cx('g-resource-form', className)}>
      <PageHeader title={title} description={description} breadcrumbs={breadcrumbs} />
      <form className="g-resource-fields" noValidate onSubmit={(event) => void submit(event)}>
        <ErrorSummary title={common.errorSummary} items={errors} summaryRef={summaryRef} />
        <FormError>{formError}</FormError>
        <div className="g-settings-sections">
          {sections.map((section) => (
            <SettingsSection key={section.id} title={section.title} description={section.description}>
              {section.children}
            </SettingsSection>
          ))}
        </div>
        <div className="g-resource-bar">
          <SectionActions status={status}>
            {actions}
            {onDiscard && dirty ? (
              <Button variant="tertiary" onClick={() => setDiscarding(true)}>
                {l.discard}
              </Button>
            ) : null}
            <Button ref={saveRef} type="submit" variant="primary" loading={pending}>
              {mode === 'create' ? l.create : l.save}
            </Button>
          </SectionActions>
        </div>
      </form>
      {/* 確かめる窓は form の外に置く（窓の中のボタンで、このフォームを送らせない） */}
      {onDiscard ? (
        <ConfirmDialog
          open={discarding}
          onClose={() => setDiscarding(false)}
          title={l.discardTitle}
          description={l.discardDescription}
          confirm={l.discard}
          onConfirm={onDiscard}
          onDone={() => setSucceeded(false)}
          fallbackFocus={saveRef}
        />
      ) : null}
    </div>
  );
}
