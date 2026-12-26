import { useEffect, useRef, type ReactNode } from 'react';

import { IconButton } from '../button';
import { Progress } from '../feedback';
import { useLabels } from '../labels';
import { usePhrase } from '../phrase';
import { Icon, PathIcon } from './icons';

/** やり直す印（回る 2 本の矢印）。この一覧だけが使うので、共有の表（ICONS）には入れない。 */
const RETRY_ICON = 'M4.5 9.5a5.5 5.5 0 0 1 9.7-3M15.5 10.5a5.5 5.5 0 0 1-9.7 3M14.5 3.5v3h-3M5.5 16.5v-3h3';

/** 1 行。status は、待機中・進んでいる途中（active に渡した名前）・完了・失敗のどれか。 */
export interface JobRow<Active extends string> {
  id: string;
  name: string;
  status: 'queued' | 'done' | 'error' | Active;
  /** 進み具合（0〜1）。進んでいる途中で省くと「どれだけ進んだか分からない」進捗にする。 */
  progress?: number;
  error?: ReactNode;
}

export interface JobListProps<Active extends string, Row extends JobRow<Active>> {
  /** 器に付ける属性（data-*・class）。 */
  root: Record<string, unknown>;
  label: string;
  items: readonly Row[];
  /** 進んでいる途中の status の名前（'uploading'・'running'）。 */
  active: Active;
  /** 行の先頭の印。 */
  icon: ReactNode;
  /** 全体のまとめ（role="status" に書く）。 */
  summary: string;
  /** 名前の後ろに添えるもの（大きさ・設定）。 */
  meta: (item: Row) => ReactNode;
  /** 段階の語（進んでいる途中で割合が分かるときは、割合を出すので呼ばない）。 */
  stateText: (status: Row['status']) => string;
  cancelLabel: (name: string) => string;
  retryLabel: (name: string) => string;
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
  onRemove?: (id: string) => void;
}

/**
 * 進み具合の一覧（アップロード U-45・生成の待ち行列 U-67 が共有する）。
 *
 * 1 行に、名前・補足・段階（待機中・割合・完了・失敗）と、進捗の線（U-06。名前は、その行の名前）を出す。
 * 全体のまとめは、いつも置いてある role="status" で伝え、割合が動くたびには読み上げない。
 * 押した行が消えたら、フォーカスを同じ位置の行（無ければ一覧そのもの）へ移す。
 */
export function JobList<Active extends string, Row extends JobRow<Active>>({
  root,
  label,
  items,
  active,
  icon,
  summary,
  meta,
  stateText,
  cancelLabel,
  retryLabel,
  onCancel,
  onRetry,
  onRemove,
}: JobListProps<Active, Row>): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const rootRef = useRef<HTMLDivElement>(null);
  /** ボタンを押した行（そのときの段階と位置）。行が消えた後に、フォーカスを戻す先を決める。 */
  const pressed = useRef<{ id: string; status: string; index: number } | null>(null);
  const percent = new Intl.NumberFormat(labels.locale, { style: 'percent', maximumFractionDigits: 0 });

  // 行が消えたとき（やめる・消す）と、押したボタンが消えたとき（やり直すと、失敗の行が進んでいる行に変わる）に見る
  const stateKey = items.map((item) => `${item.id}:${item.status}`).join('\u0000');
  useEffect(() => {
    const was = pressed.current;
    const node = rootRef.current;
    if (!was || !node) return;
    // ほかの行が進んだだけなら、覚えたままにする（やめる・やり直すの返事は、遅れて来ることがある）
    if (items.find((item) => item.id === was.id)?.status === was.status) return;
    pressed.current = null;
    // 押したボタンが消えてフォーカスを失ったときだけ動かす（ほかへ移っていたら、奪わない）
    if (document.activeElement !== null && document.activeElement !== document.body) return;
    const rows = node.querySelectorAll('.g-uploads-item');
    (rows[Math.min(was.index, rows.length - 1)]?.querySelector('button') ?? node).focus();
  }, [stateKey]);

  return (
    <div {...root} ref={rootRef} role="group" aria-label={label} tabIndex={-1}>
      <p className="g-uploads-summary" role="status">
        {items.length > 0 ? phrase(summary) : null}
      </p>
      {items.length > 0 ? (
        <ul className="g-uploads-list">
          {items.map((item, index) => {
            const running = item.status === active;
            const waiting = running || item.status === 'queued';
            // 字と線（Progress）で同じ値を見せる: 数でなければ「分からない」、範囲の外は端に寄せる
            const progress = item.progress !== undefined && Number.isFinite(item.progress) ? Math.min(1, Math.max(0, item.progress)) : undefined;
            const close = waiting ? onCancel : onRemove;
            const press = (action: (id: string) => void): void => {
              pressed.current = { id: item.id, status: item.status, index };
              action(item.id);
            };
            return (
              <li key={item.id} className="g-uploads-item" data-status={item.status}>
                {icon}
                <div className="g-uploads-main">
                  <div className="g-uploads-line">
                    <span className="g-uploads-name">{item.name}</span>
                    {meta(item)}
                    <span className="g-uploads-state">{running && progress !== undefined ? percent.format(progress) : stateText(item.status)}</span>
                  </div>
                  {running ? <Progress label={item.name} hideLabel showValue={false} size="sm" value={progress === undefined ? undefined : progress * 100} /> : null}
                  {item.status === 'error' && item.error ? <p className="g-uploads-error">{phrase(item.error)}</p> : null}
                </div>
                <div className="g-uploads-actions">
                  {item.status === 'error' && onRetry ? (
                    <IconButton label={retryLabel(item.name)} size="sm" onClick={() => press(onRetry)}>
                      <PathIcon d={RETRY_ICON} />
                    </IconButton>
                  ) : null}
                  {/* やめる × と消す × は、同じボタンの名前と働きを替える（終わった瞬間に、フォーカスしていたボタンを作り直さない） */}
                  {close ? (
                    <IconButton label={waiting ? cancelLabel(item.name) : labels.removeFile(item.name)} size="sm" onClick={() => press(close)}>
                      <Icon name="close" />
                    </IconButton>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
