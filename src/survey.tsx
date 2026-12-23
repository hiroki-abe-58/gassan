import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';

import { Button } from './button';
import { RadioCards } from './choices';
import { ModalField, ModalFieldset } from './fields';
import { ModalTextarea } from './inputs';
import { submitOnModEnter } from './internal/dom';
import { Icon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { usePhrase } from './phrase';
import { FormError, runAction, type SubmitResult } from './templates/form';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/* -------------------------------------------------------------------------- */
/* ArticleFeedback                                                             */
/* -------------------------------------------------------------------------- */

export interface ArticleFeedbackProps extends DataAttributes {
  /** 問い。既定は「このページは役に立ちましたか？」。 */
  question?: ReactNode;
  /** 「はい」（true）か「いいえ」（false）を押したとき。 */
  onVote: (helpful: boolean) => SubmitResult | Promise<SubmitResult>;
  /** 渡すと、答えた後に、ひとことを書く欄（任意）を出す。 */
  onComment?: (values: { helpful: boolean; comment: string }) => SubmitResult | Promise<SubmitResult>;
  /** ひとことの最大の文字数。既定 500。 */
  maxLength?: number;
  /** 「いいえ」の後に置くもの（問い合わせへのリンクなど）。 */
  children?: ReactNode;
  className?: string;
}

/**
 * 「このページは役に立ちましたか？」の問い。U-59。ヘルプの記事やドキュメントの終わりに置く。
 *
 * 「はい」「いいえ」は、問いを名前にした束の中のボタン。答えたら、束がお礼に替わって、フォーカスを受け取る。
 * onComment を渡すと、お礼の下に、ひとことの欄（任意）を出す。答えは 1 回だけ（やり直しのボタンは持たない）。
 * 値は利用側が持つ（押されたこと・書かれたことを知らせるだけで、数は数えない）。
 */
export function ArticleFeedback({ question, onVote, onComment, maxLength = 500, children, className, ...rest }: ArticleFeedbackProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const questionId = useId();
  const [vote, setVote] = useState<boolean | null>(null);
  const [voting, setVoting] = useState<boolean | null>(null);
  const [failure, setFailure] = useState<ReactNode>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [commented, setCommented] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const result = useRef<HTMLDivElement>(null);
  // 答えた後の面が出たとき・替わったときに、フォーカスを移す（押したボタンや送った欄が、ページから消えるため）
  useEffect(() => {
    if (vote !== null) result.current?.focus();
  }, [vote, commented]);
  const data = domPassthrough(rest, 'ArticleFeedback');

  const choose = (helpful: boolean): void => {
    if (voting !== null) return;
    setVoting(helpful);
    setFailure(null);
    void runAction(() => onVote(helpful), labels.sendFailed).then((error) => {
      setVoting(null);
      setFailure(error);
      if (!error) setVote(helpful);
    });
  };

  if (vote === null) {
    return (
      <div {...data} className={cx('g-helpful', className)} role="group" aria-labelledby={questionId}>
        <p id={questionId} className="g-helpful-question">
          {phrase(question ?? labels.helpfulQuestion)}
        </p>
        <div className="g-helpful-actions">
          <Button loading={voting === true} disabled={voting === false} onClick={() => choose(true)}>
            {labels.helpfulYes}
          </Button>
          <Button loading={voting === false} disabled={voting === true} onClick={() => choose(false)}>
            {labels.helpfulNo}
          </Button>
        </div>
        <FormError>{failure}</FormError>
      </div>
    );
  }

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const comment = text.trim();
    if (sending || !onComment) return;
    if (comment === '') {
      field.current?.focus();
      return;
    }
    setSending(true);
    setFailure(null);
    void runAction(() => onComment({ helpful: vote, comment }), labels.sendFailed).then((error) => {
      setSending(false);
      setFailure(error);
      if (!error) setCommented(true);
    });
  };

  return (
    <div {...data} ref={result} className={cx('g-helpful', className)} data-state="done" tabIndex={-1}>
      <p className="g-helpful-thanks">
        <Icon name="check" className="g-helpful-check" />
        <span>{phrase(commented ? labels.helpfulSent : labels.helpfulThanks)}</span>
      </p>
      {onComment && !commented ? (
        <form className="g-helpful-form" onSubmit={submit}>
          <ModalField label={vote ? labels.helpfulCommentYes : labels.helpfulCommentNo}>
            {(control) => <ModalTextarea {...control} ref={field} rows={3} maxLength={maxLength} value={text} onChange={(event) => setText(event.target.value)} onKeyDown={submitOnModEnter} />}
          </ModalField>
          <FormError>{failure}</FormError>
          <div className="g-helpful-actions">
            <Button variant="primary" type="submit" loading={sending}>
              {labels.send}
            </Button>
          </div>
        </form>
      ) : null}
      {vote ? null : children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* NpsSurvey                                                                   */
/* -------------------------------------------------------------------------- */

const NPS_SCORES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] as const;

/** 答え。score は 0〜10。comment は、書かれなければ空の文字。 */
export interface NpsValues {
  score: number;
  comment: string;
}

export interface NpsSurveyProps extends DataAttributes {
  /** 問い。既定は「この製品を、友人や同僚に勧める可能性はどのくらいありますか？」。 */
  question?: ReactNode;
  /** 0 の側の言葉。既定は「まったく勧めない」。 */
  lowLabel?: string;
  /** 10 の側の言葉。既定は「強く勧める」。 */
  highLabel?: string;
  /** 理由を書く欄（任意）を出すか。既定 true。 */
  comment?: boolean;
  /** 理由の最大の文字数。既定 1000。 */
  maxLength?: number;
  onSubmit: (values: NpsValues) => SubmitResult | Promise<SubmitResult>;
  /** 送った後に、お礼の下に置くもの。 */
  done?: ReactNode;
  className?: string;
}

/**
 * 勧める可能性を 0〜10 で聞くアンケート（NPS）。I-46。
 *
 * 点数は 11 個のラジオ（chip の形の RadioCards。矢印キーで移り、Tab では束に 1 回だけ止まる）で、初めはどれも選ばない
 * （既定の値が、答えを寄せるため）。両端の言葉は、束の説明として読み上げる。点数に色は付けない（色が、答えを誘うため）。
 * 選ばずに送ったら、理由を出して最初の点数へフォーカスを移す。送れたら、フォームがお礼に替わって、フォーカスを受け取る。
 * いつ・誰に聞くか、閉じる・あとで、は利用側が決める（Modal やカードの中に置く）。
 */
export function NpsSurvey({ question, lowLabel, highLabel, comment = true, maxLength = 1000, onSubmit, done, className, ...rest }: NpsSurveyProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const [score, setScore] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [missing, setMissing] = useState(false);
  const [failure, setFailure] = useState<ReactNode>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (sent) result.current?.focus();
  }, [sent]);
  const data = domPassthrough(rest, 'NpsSurvey');

  if (sent) {
    return (
      <div {...data} ref={result} className={cx('g-nps', className)} data-state="done" tabIndex={-1}>
        <p className="g-nps-thanks">
          <Icon name="check" className="g-nps-check" />
          <span>{phrase(labels.npsThanks)}</span>
        </p>
        {done}
      </div>
    );
  }

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (pending) return;
    if (score === null) {
      setMissing(true);
      event.currentTarget.querySelector<HTMLInputElement>('input[type="radio"]')?.focus();
      return;
    }
    setPending(true);
    setFailure(null);
    void runAction(() => onSubmit({ score: Number(score), comment: text.trim() }), labels.sendFailed).then((error) => {
      setPending(false);
      setFailure(error);
      if (!error) setSent(true);
    });
  };

  return (
    <form {...data} className={cx('g-nps', className)} noValidate onSubmit={submit}>
      <ModalFieldset
        label={question ?? labels.npsQuestion}
        required
        requiredBadge={false}
        error={missing && score === null ? labels.npsRequired : undefined}
        help={
          <span className="g-nps-ends">
            <span>
              <span className="g-nps-end-score">0</span> {lowLabel ?? labels.npsLow}
            </span>{' '}
            <span>
              <span className="g-nps-end-score">10</span> {highLabel ?? labels.npsHigh}
            </span>
          </span>
        }
      >
        <RadioCards variant="chip" className="g-nps-scale" required options={NPS_SCORES.map((value) => ({ value, label: value }))} value={score} onValueChange={setScore} />
      </ModalFieldset>
      {comment ? (
        <ModalField label={labels.npsComment}>
          {(control) => <ModalTextarea {...control} rows={3} maxLength={maxLength} value={text} onChange={(event) => setText(event.target.value)} />}
        </ModalField>
      ) : null}
      <FormError>{failure}</FormError>
      <div className="g-nps-actions">
        <Button variant="primary" type="submit" loading={pending}>
          {labels.send}
        </Button>
      </div>
    </form>
  );
}
