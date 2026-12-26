import { useCallback, useState, type ReactNode } from 'react';

/**
 * 読み上げだけの知らせ（role="status"）と、それを出す関数。
 *
 * 同じ文が続くと、文字が変わらないので、読み上げは何も言わない（1 件ずつ続けて移す・同じ名前を続けて消す）。
 * 知らせるたびに中の節を作り直して、同じ文でも変化として伝える。
 */
export function useLiveStatus(): [ReactNode, (message: string) => void] {
  const [state, setState] = useState({ message: '', turn: 0 });
  // 効果（useEffect）の中からも呼べるよう、同じ関数を返し続ける
  const tell = useCallback((message: string): void => setState((previous) => ({ message, turn: previous.turn + 1 })), []);
  const node = (
    <span className="g-sr-only" role="status">
      <span key={state.turn}>{state.message}</span>
    </span>
  );
  return [node, tell];
}
