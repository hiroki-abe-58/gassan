import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject, type Ref, type RefObject } from 'react';

import { useEvent } from './use-event';

/**
 * ref の要素を含む form が reset されたら、reset を呼ぶ。
 * ブラウザの reset は DOM の値だけを戻し、React の state は知らないまま残る（その後に 1 つ選ぶと、消したはずの値が一緒に戻る）。
 */
export function useFormReset(ref: RefObject<Element | null> | undefined, reset: () => void): void {
  const run = useEvent(reset);
  useEffect(() => {
    if (!ref) return undefined;
    // document で受ける: form や利用側の onReset が止めた（preventDefault）reset には付いていかない
    const onReset = (event: Event): void => {
      if (!event.defaultPrevented && event.target instanceof Node && event.target.contains(ref.current)) run();
    };
    document.addEventListener('reset', onReset);
    return () => document.removeEventListener('reset', onReset);
  }, [ref, run]);
}

/**
 * 制御（value を渡す）と非制御（defaultValue だけ渡す）の両方を受ける値。I-01。
 *
 * 制御かどうかは「value が undefined でないか」で決める。null は「未選択」という制御された値。
 * 途中で制御と非制御を行き来させない（React の input と同じ約束）。
 * resetRef（form の中に置く自分の要素）を渡すと、非制御の値は form の reset で defaultValue に戻る。
 */
export function useControllable<T>(
  value: T | undefined,
  defaultValue: T,
  onChange: ((next: T) => void) | undefined,
  resetRef?: RefObject<Element | null>,
): [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  useFormReset(resetRef, () => setInner(defaultValue));
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = (next: T): void => {
    if (!controlled) setInner(next);
    onChange?.(next);
  };
  return [current, set];
}

/**
 * 欄の束（住所・名前・口座）の値を、変わった欄だけ（patch）で更新する useControllable。
 * 最新の値を ref にも持ち、同じ描画の間に続けて来た変更（IME の確定と、値をそろえ直した入力など）も
 * 前の変更を消さずに重ねる。ref は描画の後で、渡された value（制御）か内側の値に合わせ直す。
 */
export function usePatchable<T extends object>(
  value: T | undefined,
  defaultValue: T,
  onChange: ((next: T) => void) | undefined,
): [T, (patch: Partial<T>) => void, MutableRefObject<T>] {
  const [current, setCurrent] = useControllable(value, defaultValue, onChange);
  const latest = useRef(current);
  useLayoutEffect(() => {
    latest.current = current;
  });
  const update = (patch: Partial<T>): void => {
    latest.current = { ...latest.current, ...patch };
    setCurrent(latest.current);
  };
  return [current, update, latest];
}

/**
 * 数を範囲に収め、min から step 刻みの格子に乗せて、step の桁で丸める
 * （0.1 + 0.2 の誤差を値に残さない）。min が無限なら 0 を起点にする。
 */
export function clampToStep(value: number, min: number, max: number, step: number, round: (n: number) => number = Math.round): number {
  // 小数の桁。'1e-7' のような書き方も数える。step より細かい min（0.5 から 1 刻み）の桁も残す
  const digits = (n: number): number => {
    const [mantissa = '', exponent] = String(n).split('e');
    return Math.max(0, (mantissa.split('.')[1] ?? '').length - Number(exponent ?? 0));
  };
  const origin = Number.isFinite(min) ? min : 0;
  // 割り算の誤差（7.999…）を落としてから丸める
  let count = round(Number(((value - origin) / step).toFixed(9)));
  // max を越えたら、max へ寄せずに最後の格子へ（格子に乗らない値は、ブラウザの検証が step の違いとして止める）
  if (origin + count * step > max) count = Math.floor((max - origin) / step + 1e-9);
  return Number(Math.max(min, origin + count * step).toFixed(Math.min(100, Math.max(digits(step), digits(origin)))));
}

/** ref をまとめる。部品の内側でも要素を掴みつつ、利用側の ref にも渡すため。 */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): (node: T | null) => void {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as MutableRefObject<T | null>).current = node;
    }
  };
}

/** 範囲の中での位置（0〜100）。スライダーの塗りに使う。 */
export function percentOf(value: number, min: number, max: number): number {
  return max > min ? ((value - min) / (max - min)) * 100 : 0;
}
