/**
 * 残り時間（U-82 Countdown）。
 *
 * 時刻と setTimeout を止めて、1 秒ずつ進める。単位の名前は Intl が出すので（言語の資料の版で空白が変わりうる）、
 * 日本語の言葉は、空白を取って比べる。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, render, screen } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Countdown, GassanProvider, englishLabels } from '../src';
import { countdownCell, countdownClock, countdownCrossed, countdownParts, countdownRough, countdownSeconds, countdownText } from '../src/internal/countdown';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const NOW = Date.UTC(2026, 11, 26, 3, 0, 0);
const tight = (text: string | null | undefined): string => (text ?? '').replace(/\s/g, '');
const advance = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const root = (): HTMLElement => {
  const found = document.querySelector<HTMLElement>('.g-countdown');
  if (!found) throw new Error('部品が無い');
  return found;
};
const timer = (): HTMLElement => screen.getByRole('timer');
const numbers = (): string[] => [...root().querySelectorAll('.g-countdown-number')].map((node) => node.textContent ?? '');
const units = (): string[] => [...root().querySelectorAll('.g-countdown-unit')].map((node) => node.textContent ?? '');
const spoken = (): string => timer().querySelector('.g-sr-only')?.textContent ?? '';
const notice = (): string => screen.getByRole('status').textContent ?? '';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

describe('残り時間の計算', () => {
  it('U-82 残りの秒数は切り上げ、終わりちょうどで 0。過ぎていれば 0', () => {
    expect(countdownSeconds(10_000, 0)).toBe(10);
    expect(countdownSeconds(10_000, 1)).toBe(10);
    expect(countdownSeconds(10_000, 1000)).toBe(9);
    expect(countdownSeconds(10_000, 9999)).toBe(1);
    expect(countdownSeconds(10_000, 10_000)).toBe(0);
    expect(countdownSeconds(10_000, 50_000)).toBe(0);
    expect(countdownSeconds(Number.NaN, 0)).toBe(0);
  });

  it('U-82 残りを largest から秒までに分け、それより大きいぶんは largest に含める', () => {
    const seconds = 86_400 + 2 * 3600 + 3 * 60 + 4;
    expect(countdownParts(seconds, 'day').map((part) => `${String(part.value)} ${part.unit}`)).toEqual(['1 day', '2 hour', '3 minute', '4 second']);
    expect(countdownParts(seconds, 'hour').map((part) => part.value)).toEqual([26, 3, 4]);
    expect(countdownParts(seconds, 'minute').map((part) => part.value)).toEqual([1563, 4]);
    expect(countdownParts(seconds, 'second').map((part) => part.value)).toEqual([seconds]);
    expect(countdownParts(0, 'day').map((part) => part.value)).toEqual([0, 0, 0, 0]);
  });

  it('U-82 節目（1 時間・10 分・5 分・1 分・10 秒）をまたいだときだけ、知らせる', () => {
    expect(countdownCrossed(601, 600)).toBe(true);
    expect(countdownCrossed(600, 599)).toBe(false);
    expect(countdownCrossed(3601, 3600)).toBe(true);
    expect(countdownCrossed(301, 300)).toBe(true);
    expect(countdownCrossed(61, 60)).toBe(true);
    expect(countdownCrossed(11, 10)).toBe(true);
    expect(countdownCrossed(10, 9)).toBe(false);
    // 裏のタブで止まっていて、いくつもまたいだ
    expect(countdownCrossed(3700, 200)).toBe(true);
    // 終わりは、節目ではない（終わりの知らせが別にある）。増えたときも、知らせない
    expect(countdownCrossed(1, 0)).toBe(false);
    expect(countdownCrossed(5, 700)).toBe(false);
  });

  it('U-82 升の数は 0 で埋め、単位はその言語の名前で、数に合わせる', () => {
    expect(countdownCell(5, 'minute', 'ja', 2)).toEqual({ number: '05', unit: '分' });
    expect(countdownCell(120, 'day', 'ja', 2)).toEqual({ number: '120', unit: '日' });
    expect(countdownCell(1234, 'minute', 'en', 2).number).toBe('1234');
    expect(countdownCell(1, 'hour', 'en', 2)).toEqual({ number: '01', unit: 'hour' });
    expect(countdownCell(2, 'hour', 'en', 2)).toEqual({ number: '02', unit: 'hours' });
    expect(countdownCell(0, 'second', 'en', 2)).toEqual({ number: '00', unit: 'seconds' });
  });

  it('U-82 読み上げの言葉は、先頭の 0 の単位を省く。時計の形は、先頭を埋めず、2 つ目からは 2 桁', () => {
    expect(tight(countdownText(3723, 'day', 'ja'))).toBe('1時間2分3秒');
    expect(tight(countdownText(3600, 'day', 'ja'))).toBe('1時間0分0秒');
    expect(countdownText(59, 'day', 'en')).toBe('59 seconds');
    expect(countdownText(61, 'day', 'en')).toBe('1 minute 1 second');
    expect(tight(countdownText(0, 'day', 'ja'))).toBe('0秒');
    expect(countdownClock(3723, 'hour', 'ja')).toBe('1:02:03');
    expect(countdownClock(599, 'minute', 'ja')).toBe('9:59');
    expect(countdownClock(42, 'minute', 'ja')).toBe('0:42');
    expect(countdownClock(0, 'hour', 'ja')).toBe('0:00:00');
    expect(tight(countdownRough(600, 'ja'))).toBe('10分');
    expect(tight(countdownRough(540, 'ja'))).toBe('9分');
    expect(countdownRough(59, 'en')).toBe('59 seconds');
    expect(countdownRough(3600, 'en')).toBe('1 hour');
  });
});

describe('Countdown', () => {
  it('U-82 Countdown は、名前のあるタイマー（role="timer"）。升は largest から秒までで、読み上げには言葉を別に持つ', () => {
    render(<Countdown to={NOW + (86_400 + 2 * 3600 + 3 * 60 + 4) * 1000} label="セールの終了まで" />);
    expect(timer().getAttribute('aria-label')).toBe('セールの終了まで');
    expect(root().getAttribute('data-kind')).toBe('units');
    expect(root().getAttribute('data-state')).toBe('running');
    expect(numbers()).toEqual(['01', '02', '03', '04']);
    expect(units()).toEqual(['日', '時間', '分', '秒']);
    for (const cell of root().querySelectorAll('.g-countdown-cell')) expect(cell.getAttribute('aria-hidden')).toBe('true');
    expect(tight(spoken())).toBe('1日2時間3分4秒');
    expect(notice()).toBe('');
  });

  it('U-82 to は Date でも渡せる。1 秒ごとに数え、升の数は残りが減っても変わらない', () => {
    render(<Countdown to={new Date(NOW + 61_000)} label="セールの終了まで" />);
    expect(numbers()).toEqual(['00', '00', '01', '01']);
    advance(1000);
    expect(numbers()).toEqual(['00', '00', '01', '00']);
    advance(1000);
    expect(numbers()).toEqual(['00', '00', '00', '59']);
    expect(tight(spoken())).toBe('59秒');
    advance(30_000);
    expect(numbers()).toEqual(['00', '00', '00', '29']);
  });

  it('U-82 秒の境目に合わせて描き直す（途中から数え始めても、ずれない）', () => {
    render(<Countdown to={NOW + 10_400} label="再送まで" largest="second" />);
    expect(numbers()).toEqual(['11']);
    advance(399);
    expect(numbers()).toEqual(['11']);
    advance(1);
    expect(numbers()).toEqual(['10']);
    advance(999);
    expect(numbers()).toEqual(['10']);
    advance(1);
    expect(numbers()).toEqual(['09']);
  });

  it("U-82 largest より大きいぶんは、その単位に含める（'minute' なら、90 分は 90）", () => {
    render(<Countdown to={NOW + 5_400_000} label="予約枠の確保" largest="minute" />);
    expect(numbers()).toEqual(['90', '00']);
    expect(units()).toEqual(['分', '秒']);
    advance(1000);
    expect(numbers()).toEqual(['89', '59']);
  });

  it('U-82 clock は、文の中に置ける時計の形。日は出さず、時間に含める', () => {
    const { rerender } = render(<Countdown variant="clock" to={NOW + (86_400 + 3600 + 2 * 60 + 3) * 1000} label="締め切りまで" />);
    const clock = (): HTMLElement => {
      const found = root().querySelector<HTMLElement>('.g-countdown-clock');
      if (!found) throw new Error('時計が無い');
      return found;
    };
    expect(root().getAttribute('data-kind')).toBe('clock');
    expect(clock().textContent).toBe('25:02:03');
    expect(clock().getAttribute('aria-hidden')).toBe('true');
    expect(tight(spoken())).toBe('25時間2分3秒');
    expect(root().querySelector('.g-countdown-cell')).toBeNull();
    rerender(<Countdown variant="clock" largest="minute" to={NOW + 599_000} label="締め切りまで" />);
    expect(clock().textContent).toBe('9:59');
    advance(1000);
    expect(clock().textContent).toBe('9:58');
  });

  it('U-82 0 になったら、onComplete を 1 回だけ呼び、終わりを知らせる。数字は 0 のまま', () => {
    const onComplete = vi.fn();
    render(<Countdown to={NOW + 2000} label="セールの終了まで" onComplete={onComplete} />);
    advance(1000);
    expect(onComplete).not.toHaveBeenCalled();
    expect(root().getAttribute('data-state')).toBe('running');
    advance(1000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(root().getAttribute('data-state')).toBe('done');
    expect(numbers()).toEqual(['00', '00', '00', '00']);
    expect(notice()).toBe('セールの終了まで、時間になりました');
    advance(5000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('U-82 終わった後は、done の中身を数字の代わりに出す', () => {
    render(<Countdown to={NOW + 1000} label="セールの終了まで" done="セールは終了しました" />);
    expect(numbers()).toHaveLength(4);
    advance(1000);
    expect(numbers()).toHaveLength(0);
    expect(timer().textContent).toBe('セールは終了しました');
    expect(timer().getAttribute('aria-label')).toBe('セールの終了まで');
  });

  it('U-82 初めから過ぎているときは、onComplete を呼ばず、知らせもしない', () => {
    const onComplete = vi.fn();
    render(<Countdown to={NOW - 1000} label="セールの終了まで" done="セールは終了しました" onComplete={onComplete} />);
    expect(root().getAttribute('data-state')).toBe('done');
    expect(timer().textContent).toBe('セールは終了しました');
    expect(notice()).toBe('');
    advance(5000);
    expect(onComplete).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('U-82 節目をまたいだら、残りを知らせる（毎秒は知らせない）', () => {
    render(<Countdown to={NOW + 602_000} label="予約枠の確保" largest="minute" />);
    expect(notice()).toBe('');
    advance(1000);
    expect(notice()).toBe('');
    advance(1000);
    expect(tight(notice())).toBe('予約枠の確保、残り10分');
    advance(1000);
    expect(numbers()).toEqual(['09', '59']);
    expect(tight(notice())).toBe('予約枠の確保、残り10分');
    advance(299_000);
    expect(tight(notice())).toBe('予約枠の確保、残り5分');
  });

  it('U-82 終わりの時刻が変わったら、数え直す（前の知らせは消し、終われば、また onComplete を呼ぶ）', () => {
    const onComplete = vi.fn();
    const { rerender } = render(<Countdown to={NOW + 1000} label="再送まで" largest="second" onComplete={onComplete} />);
    advance(1000);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(notice()).toBe('再送まで、時間になりました');
    rerender(<Countdown to={Date.now() + 3000} label="再送まで" largest="second" onComplete={onComplete} />);
    expect(root().getAttribute('data-state')).toBe('running');
    expect(numbers()).toEqual(['03']);
    expect(notice()).toBe('');
    advance(3000);
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(numbers()).toEqual(['00']);
  });

  it('U-82 外すと、次の予約を片付ける', () => {
    const { unmount } = render(<Countdown to={NOW + 60_000} label="セールの終了まで" />);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('U-82 英語では、単位を数に合わせ（1 hour・2 minutes）、知らせも英語', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Countdown to={NOW + (3600 + 120 + 1) * 1000} label="Sale ends in" largest="hour" />
      </GassanProvider>,
    );
    expect(numbers()).toEqual(['01', '02', '01']);
    expect(units()).toEqual(['hour', 'minutes', 'second']);
    expect(spoken()).toBe('1 hour 2 minutes 1 second');
    advance(1000);
    expect(notice()).toBe('');
    advance(120_000);
    expect(notice()).toBe('Sale ends in: 1 hour left');
    expect(englishLabels.countdownDone('Sale ends in')).toBe('Sale ends in: time is up');
  });

  it('U-82 サーバーでは、過ぎていても数字の升を描き、hydration の後に done を出す（食い違わない）', async () => {
    const app = <Countdown to={NOW - 5000} label="セールの終了まで" done="セールは終了しました" />;
    const html = renderToString(app);
    expect(html).toContain('data-state="running"');
    expect(html).toContain('g-countdown-number');
    expect(html).not.toContain('セールは終了しました');
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.append(container);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onRecoverableError = vi.fn();
    const hydrated = await act(async () => hydrateRoot(container, app, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
    expect(root().getAttribute('data-state')).toBe('done');
    expect(timer().textContent).toBe('セールは終了しました');
    act(() => hydrated.unmount());
    container.remove();
    errors.mockRestore();
  });

  it('U-82 サーバーが描いた時刻とブラウザの時刻がずれていても、数字だけが変わる（升の数は同じ）', async () => {
    const app = <Countdown to={NOW + 90_000} label="セールの終了まで" />;
    const html = renderToString(app);
    vi.setSystemTime(NOW + 30_000);
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.append(container);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onRecoverableError = vi.fn();
    const hydrated = await act(async () => hydrateRoot(container, app, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
    advance(1000);
    expect(numbers()).toEqual(['00', '00', '00', '59']);
    act(() => hydrated.unmount());
    container.remove();
    errors.mockRestore();
  });

  it('U-82 hydration の直後に、ブラウザの時刻の数字へ描き直す（変わらない升にも、サーバーの数字を残さない）', async () => {
    // サーバーでは残り 1 時間 5 秒。10 秒後に hydration（残り 59 分 55 秒）。時の升は、この先 1 時間変わらない
    const app = <Countdown to={NOW + 3_605_000} label="セールの終了まで" />;
    const html = renderToString(app);
    expect(html).toContain('>01<');
    vi.setSystemTime(NOW + 10_000);
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.append(container);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onRecoverableError = vi.fn();
    const hydrated = await act(async () => hydrateRoot(container, app, { onRecoverableError }));
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
    expect(numbers()).toEqual(['00', '00', '59', '55']);
    expect(tight(spoken())).toBe('59分55秒');
    advance(1000);
    expect(numbers()).toEqual(['00', '00', '59', '54']);
    act(() => hydrated.unmount());
    container.remove();
    errors.mockRestore();
  });

  it('U-82 サーバーが描いてから hydration までに終わっていたら、done が無くても、0 の升と 0 秒の読み上げにする', async () => {
    const app = <Countdown to={NOW + 5000} label="セールの終了まで" variant="clock" />;
    const html = renderToString(app);
    expect(html).toContain('0:00:05');
    vi.setSystemTime(NOW + 60_000);
    const container = document.createElement('div');
    container.innerHTML = html;
    document.body.append(container);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const hydrated = await act(async () => hydrateRoot(container, app));
    expect(errors).not.toHaveBeenCalled();
    expect(root().getAttribute('data-state')).toBe('done');
    expect(root().querySelector('.g-countdown-clock')?.textContent).toBe('0:00:00');
    expect(tight(spoken())).toBe('0秒');
    act(() => hydrated.unmount());
    container.remove();
    errors.mockRestore();
  });

  it('U-82 日時として読めない to（Invalid Date・NaN・Infinity）でも落ちず、終わったものとして 0 を出す', () => {
    for (const to of [new Date('nope'), Number.NaN, Number.POSITIVE_INFINITY]) {
      const { unmount } = render(<Countdown to={to} label="セールの終了まで" />);
      expect(numbers()).toEqual(['00', '00', '00', '00']);
      expect(root().getAttribute('data-state')).toBe('done');
      unmount();
    }
  });

  it('U-82 Countdown に data-* と className を渡せる', () => {
    render(<Countdown to={NOW + 1000} label="セールの終了まで" className="mine" data-testid="sale" />);
    expect(screen.getByTestId('sale')).toBe(root());
    expect(root().className).toBe('g-countdown mine');
  });

  it('U-82 文の中に置けて（inline-flex）、数字は幅の揃った字（tabular-nums）', () => {
    expect(css).toMatch(/\.g-countdown,\s*\.g-countdown-timer\s*\{\s*display:\s*inline-flex;/);
    expect(css).toMatch(/\.g-countdown\s*\{[^}]*font-variant-numeric:\s*tabular-nums;/);
    expect(css).toMatch(/\.g-countdown-unit\s*\{[^}]*color:\s*var\(--g-fg-muted\);/);
  });
});
