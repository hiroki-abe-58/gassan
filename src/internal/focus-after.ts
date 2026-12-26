import { useEffect, useRef } from 'react';

/**
 * 押したボタンが、押した結果として消えたときの、フォーカスの行き先（続きを全部読み込んだ・新しい投稿を出した）。
 * 返す関数を押した所で呼ぶと、そのボタンを覚える。ボタンが描画から消えてフォーカスが body に落ちたら、target へ移す
 * （キーボードで、ページの頭からやり直しにしない）。ボタンが残っている・ほかへ移っているなら、何もしない。
 */
export function useFocusAfterGone(target: () => HTMLElement | null | undefined): () => void {
  const held = useRef<HTMLElement | null>(null);
  // ボタンがいつ消えるかは利用側の描画しだい（返事を待つ間は残る）なので、描画のたびに見る
  useEffect(() => {
    const button = held.current;
    if (!button) return;
    if (button.isConnected) {
      // ほかへ移っていたら、見るのをやめる（後で別の理由で消えたときに、フォーカスを奪わない）
      if (document.activeElement !== button) held.current = null;
      return;
    }
    held.current = null;
    if (document.activeElement === null || document.activeElement === document.body) target()?.focus();
  });
  return () => {
    const active = document.activeElement;
    held.current = active instanceof HTMLElement && active !== document.body ? active : null;
  };
}

/**
 * 続きを読み込むボタンのための useFocusAfterGone。最後の読み込みでボタンが消えたら、足した最初の項目
 * （無ければ一覧そのもの）へ移す。続きをそこから読める。list は、いまの一覧の要素を返す。項目には tabIndex={-1} を付けておく。
 */
export function useFocusAdded(list: () => HTMLElement | null | undefined): () => void {
  const before = useRef(0);
  const hold = useFocusAfterGone(() => {
    const item = list()?.children.item(before.current);
    return item instanceof HTMLElement ? item : list();
  });
  return () => {
    before.current = list()?.children.length ?? 0;
    hold();
  };
}
