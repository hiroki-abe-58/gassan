import { useEffect, useRef, type ReactNode } from 'react';

import { useLiveStatus } from './live-status';

/**
 * 値の並び（タグ・選んだもの）が実際に変わったときに、増えた・減ったを読み上げる知らせ（role="status"）。
 *
 * 押した時点では読まない。利用側が変更を受け取らなかった（制御の値が変わらない）ときに「追加しました」と嘘を言わず、
 * 遅れて反映されたときには、反映された時点で読む。返す関数は、利用者の操作の所で呼ぶ（外から値が変わっただけでは読まない）。
 * then を渡すと、値が変わった後に、変わった後の値で呼ぶ（外したタグの文字を入力欄へ戻す、など）。
 */
export function useChangeStatus(
  values: readonly string[],
  added: (value: string) => string,
  removed: (value: string) => string,
): [ReactNode, (then?: (now: readonly string[]) => void) => void] {
  const [node, tell] = useLiveStatus();
  const was = useRef(values);
  const asked = useRef<((now: readonly string[]) => void) | boolean>(false);
  useEffect(() => {
    const before = was.current;
    was.current = values;
    const then = asked.current;
    if (!then || before.join('\u0000') === values.join('\u0000')) return;
    asked.current = false;
    tell([...values.filter((value) => !before.includes(value)).map(added), ...before.filter((value) => !values.includes(value)).map(removed)].join(' '));
    if (then !== true) then(values);
  });
  return [
    node,
    (then) => {
      asked.current = then ?? true;
    },
  ];
}
