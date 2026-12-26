import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';

import { Button } from './button';
import { ModalCheckboxGroup, ModalRadioGroup } from './choices';
import { ModalFieldset } from './fields';
import { Icon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { pollCount, pollShares, pollTotal } from './internal/poll';
import { useLabels } from './labels';
import { usePhrase } from './phrase';
import { FormError, runAction, type SubmitResult } from './templates/form';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface PollOption {
  /** 選択肢を見分ける値。 */
  id: string;
  label: string;
  /** この選択肢の票の数。 */
  votes: number;
}

export interface PollProps extends DataAttributes {
  /** 問い。 */
  question: ReactNode;
  /** 選択肢。渡した順に並べる（結果も、票の順に並べ替えない）。 */
  options: readonly PollOption[];
  /** 自分が投票した選択肢の id。1 つでも渡すと、結果を出す。省くか空なら、投票が送れた後に、この部品が覚える。 */
  voted?: readonly string[];
  /** いくつでも選べる。既定は 1 つだけ。 */
  multiple?: boolean;
  /** 投票したとき。送れたら、結果に替わる。票の数（options の votes）を更新するのは、利用側。 */
  onVote?: (ids: string[]) => SubmitResult | Promise<SubmitResult>;
  /** 締め切った。投票していなくても、結果だけを出す。 */
  closed?: boolean;
  /** 投票した人の数。いくつでも選べる投票で、割合の分母にする。省くと、票の合計。 */
  voters?: number;
  /** 票の数の横に置くもの（締め切りまでの残りなど）。 */
  footer?: ReactNode;
  className?: string;
}

/**
 * 投票（U-84）。問いと選択肢を出し、投票したら、同じ器が結果（割合の帯）に替わって、フォーカスを受け取る。
 *
 * 投票の前は、ラジオの束（multiple ならチェックボックスの束）と「投票する」。結果は先に見せない（票の数が、答えを寄せるため）。
 * 結果は一覧で、選択肢ごとに、名前・票の数・割合を字で出す（帯は飾り）。自分が投票した選択肢は、色だけでなく、印と言葉で示す。
 */
export function Poll({ question, options, voted, multiple = false, onVote, closed = false, voters, footer, className, ...rest }: PollProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const questionId = useId();
  const [choice, setChoice] = useState<readonly string[]>([]);
  const [missing, setMissing] = useState(false);
  const [failure, setFailure] = useState<ReactNode>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<readonly string[] | null>(null);
  const result = useRef<HTMLDivElement>(null);
  // 投票が送れて結果に替わったときに、フォーカスを移す（押したボタンが、ページから消えるため）
  useEffect(() => {
    if (sent !== null) result.current?.focus();
  }, [sent]);
  const data = domPassthrough(rest, 'Poll');

  const mine = voted && voted.length > 0 ? voted : (sent ?? []);
  const votes = options.map((option) => option.votes);
  const total = pollTotal(votes);
  const foot = (
    <p className="g-poll-foot">
      <span>{labels.pollVotes(total)}</span>
      {closed ? <span>{labels.pollClosed}</span> : null}
      {footer === undefined ? null : <span>{footer}</span>}
    </p>
  );

  if (closed || mine.length > 0) {
    const shares = pollShares(votes, voters);
    const percent = new Intl.NumberFormat(labels.locale, { style: 'percent', maximumFractionDigits: 0 });
    return (
      <div {...data} ref={result} className={cx('g-poll', className)} data-state="done" role="group" aria-labelledby={questionId} tabIndex={-1}>
        <p id={questionId} className="g-poll-question">
          {phrase(question)}
        </p>
        <ul className="g-poll-results">
          {options.map((option, index) => {
            const own = mine.includes(option.id);
            return (
              <li key={option.id} className="g-poll-result" data-active={own ? '' : undefined}>
                <span className="g-poll-label">
                  {own ? <Icon name="check" className="g-poll-check" /> : null}
                  <span className="g-poll-name">{phrase(option.label)}</span>
                  {own ? <span className="g-sr-only">{` ${labels.pollYours}`}</span> : null}
                </span>
                <span className="g-poll-count">{labels.pollVotes(pollCount(option.votes))}</span>
                <span className="g-poll-share">{percent.format(shares[index] ?? 0)}</span>
                <span className="g-poll-bar" aria-hidden="true" style={{ '--g-poll-share': shares[index] ?? 0 } as CSSProperties} />
              </li>
            );
          })}
        </ul>
        {foot}
      </div>
    );
  }

  // 選んだ後で選択肢が無くなったら、選んでいないものとして扱う（画面に無い id を送らない）
  const picked = choice.filter((id) => options.some((option) => option.id === id));
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (pending) return;
    if (picked.length === 0) {
      setMissing(true);
      event.currentTarget.querySelector<HTMLInputElement>('input')?.focus();
      return;
    }
    const ids = [...picked];
    setPending(true);
    setFailure(null);
    void runAction(() => onVote?.(ids), labels.sendFailed).then((error) => {
      setPending(false);
      setFailure(error);
      if (!error) setSent(ids);
    });
  };
  const choices = options.map((option) => ({ value: option.id, label: option.label }));

  return (
    <form {...data} className={cx('g-poll', className)} noValidate onSubmit={submit}>
      <ModalFieldset label={question} required requiredBadge={false} error={missing && picked.length === 0 ? labels.pollRequired : undefined}>
        {multiple ? (
          <ModalCheckboxGroup options={choices} value={picked} onValueChange={setChoice} />
        ) : (
          <ModalRadioGroup options={choices} value={picked[0] ?? null} onValueChange={(id) => setChoice([id])} required />
        )}
      </ModalFieldset>
      <FormError>{failure}</FormError>
      <div className="g-poll-actions">
        <Button variant="primary" type="submit" loading={pending}>
          {labels.pollVote}
        </Button>
        {foot}
      </div>
    </form>
  );
}
