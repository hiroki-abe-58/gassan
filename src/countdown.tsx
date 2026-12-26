import { Fragment, useEffect, useState, type ReactNode } from 'react';

import { countdownCell, countdownClock, countdownCrossed, countdownParts, countdownRough, countdownSeconds, countdownText, type CountdownUnit } from './internal/countdown';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useEvent } from './internal/use-event';
import { useHydrated } from './internal/use-hydrated';
import { useLabels } from './labels';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

export interface CountdownProps extends DataAttributes {
  /** 終わりの時刻。Date か、エポックからのミリ秒。 */
  to: Date | number;
  /** 名前（読み上げる）。何までの残りかを書く（「セールの終了まで」）。 */
  label: string;
  /** 見せ方。'units' は、単位ごとの升（既定）。'clock' は、文の中に置ける「9:59」の形（日は出さず、時間に含める）。 */
  variant?: 'units' | 'clock';
  /** いちばん大きい単位。既定 'day'。それより大きいぶんは、この単位に含める（'minute' なら、90 分は 90）。升の数は、残りが減っても変わらない。 */
  largest?: CountdownUnit;
  /** 終わった後に、数字の代わりに出す中身（文の中に置ける中身）。省くと、0 のまま。 */
  done?: ReactNode;
  /** 0 になったときに、1 回呼ばれる。初めから過ぎているときは呼ばれない。 */
  onComplete?: () => void;
  className?: string;
}

/** いまの時刻と、最後に知らせた残りの秒数（null は、まだ知らせていない。0 は、終わりを知らせた）。 */
interface Clock {
  end: number;
  now: number;
  told: number | null;
}

/**
 * 残り時間（U-82）。終わりの時刻までを、1 秒ごとに数える。
 * 数字は毎秒変わるので、読み上げは節目（1 時間・10 分・5 分・1 分・10 秒）と終わりだけ。
 */
export function Countdown({ to, label, variant = 'units', largest = 'day', done, onComplete, className, ...rest }: CountdownProps): ReactNode {
  const labels = useLabels();
  const hydrated = useHydrated();
  const complete = useEvent(() => onComplete?.());
  const given = typeof to === 'number' ? to : to.getTime();
  // 日時として読めない値（Invalid Date・NaN・Infinity）は、終わったものとして扱う（NaN は自分自身とも等しくないので、下の比べ直しが止まらなくなる）
  const end = Number.isFinite(given) ? given : 0;
  const [clock, setClock] = useState<Clock>(() => ({ end, now: Date.now(), told: null }));
  // 終わりの時刻が変わったら、数え直す（前の知らせも消す）
  if (clock.end !== end) setClock({ end, now: Date.now(), told: null });
  const seconds = countdownSeconds(end, clock.now);
  const running = seconds > 0;

  useEffect(() => {
    if (!running) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    // 描き直しを待たずに、次の秒の境目を自分で予約し続ける（描き直しがまとめられても、止まらない）
    const schedule = (): void => {
      const left = end - Date.now();
      timer = setTimeout(
        () => {
          const now = Date.now();
          setClock((previous) => {
            if (previous.end !== end) return previous;
            const before = countdownSeconds(end, previous.now);
            const after = countdownSeconds(end, now);
            return { end, now, told: after === 0 ? 0 : countdownCrossed(before, after) ? after : previous.told };
          });
          if (end - now > 0) schedule();
        },
        left <= 0 ? 0 : left % 1000 || 1000,
      );
    };
    schedule();
    return () => clearTimeout(timer);
  }, [end, running]);

  const ended = clock.told === 0;
  useEffect(() => {
    if (ended) complete();
  }, [ended, complete]);

  const unit = variant === 'clock' && largest === 'day' ? 'hour' : largest;
  // 終わった後の中身は、hydration の後に出す（サーバーが描いた時刻とブラウザの時刻で、升と中身が食い違わないように）
  const finished = hydrated && !running;
  const notice = clock.told === null ? '' : clock.told === 0 ? labels.countdownDone(label) : labels.countdownRemaining(label, countdownRough(clock.told, labels.locale));

  return (
    <span {...domPassthrough(rest, 'Countdown')} className={cx('g-countdown', className)} data-kind={variant} data-state={finished ? 'done' : 'running'}>
      <span className="g-countdown-timer" role="timer" aria-label={label}>
        {finished && done !== undefined ? (
          done
        ) : (
          // hydration は、食い違った字（suppressHydrationWarning）を直さない。変わらない升（時・日）にサーバーの数字が
          // 残り続けるので、hydration を終えたら、数字の節を作り直す
          <Fragment key={hydrated ? 'live' : 'first'}>
            {/* 見える数字は、0 で埋めた升か時計の形。読み上げには、埋めない言葉を別に持つ */}
            {variant === 'clock' ? (
              <span className="g-countdown-clock" aria-hidden="true" suppressHydrationWarning>
                {countdownClock(seconds, unit, labels.locale)}
              </span>
            ) : (
              countdownParts(seconds, unit).map((part) => {
                const cell = countdownCell(part.value, part.unit, labels.locale, 2);
                return (
                  <span key={part.unit} className="g-countdown-cell" aria-hidden="true">
                    <span className="g-countdown-number" suppressHydrationWarning>
                      {cell.number}
                    </span>
                    <span className="g-countdown-unit" suppressHydrationWarning>
                      {cell.unit}
                    </span>
                  </span>
                );
              })
            )}
            <span className="g-sr-only" suppressHydrationWarning>
              {countdownText(seconds, unit, labels.locale)}
            </span>
          </Fragment>
        )}
      </span>
      <span className="g-sr-only" role="status">
        {notice}
      </span>
    </span>
  );
}
