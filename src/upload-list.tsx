import { useEffect, useRef, type ReactNode } from 'react';

import { IconButton } from './button';
import { Progress } from './feedback';
import { formatBytes } from './internal/bytes';
import { Icon, PathIcon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels, type UploadStatus } from './labels';
import { usePhrase } from './phrase';

export type { UploadStatus };

/** やり直す印（回る 2 本の矢印）。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const RETRY_ICON = 'M4.5 9.5a5.5 5.5 0 0 1 9.7-3M15.5 10.5a5.5 5.5 0 0 1-9.7 3M14.5 3.5v3h-3M5.5 16.5v-3h3';

export interface UploadItem {
  id: string;
  name: string;
  /** 大きさ（バイト）。 */
  size?: number;
  status: UploadStatus;
  /** 進み具合（0〜1）。uploading で省くと「どれだけ進んだか分からない」進捗にする。 */
  progress?: number;
  /** 失敗の理由（「20 MB を超えています」）。 */
  error?: ReactNode;
}

export interface UploadListProps extends DataAttributes {
  /** 一覧の名前。既定 labels.uploads。 */
  label?: string;
  items: readonly UploadItem[];
  /** 待機中・送っている途中のものをやめる。渡すと、その行に × を出す。 */
  onCancel?: (id: string) => void;
  /** 失敗したものをやり直す。 */
  onRetry?: (id: string) => void;
  /** 済んだもの・失敗したものを一覧から消す。 */
  onRemove?: (id: string) => void;
  className?: string;
}

/**
 * アップロードの進み具合の一覧。U-45。
 *
 * 1 行に、名前・大きさ・段階（待機中・割合・完了・失敗）と、進捗の線（U-13。名前は、そのファイルの名前）を出す。
 * 全体のまとめ（「3 件中 2 件が完了、1 件が失敗」）は、いつも置いてある role="status" で伝え、割合が動くたびには
 * 読み上げない。やめる・やり直す・消すボタンの名前には、ファイルの名前を入れる。押した行が消えたら、フォーカスを
 * 同じ位置の行（無ければ一覧そのもの）へ移す。送る処理と一覧の中身は利用側が持つ。
 */
export function UploadList({ label, items, onCancel, onRetry, onRemove, className, ...rest }: UploadListProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const rootRef = useRef<HTMLDivElement>(null);
  /** ボタンを押した行の位置。行が消えた後に、フォーカスを戻す先を決める。 */
  const pressed = useRef<number | null>(null);
  const percent = new Intl.NumberFormat(labels.locale, { style: 'percent', maximumFractionDigits: 0 });

  // 行が消えたとき（やめる・消す）と、押したボタンが消えたとき（やり直すと、失敗の行が送っている行に変わる）に見る
  const stateKey = items.map((item) => `${item.id}:${item.status}`).join('\u0000');
  useEffect(() => {
    const index = pressed.current;
    pressed.current = null;
    const root = rootRef.current;
    // 押したボタンが消えてフォーカスを失ったときだけ動かす（ほかへ移っていたら、奪わない）
    if (index === null || !root || (document.activeElement !== null && document.activeElement !== document.body)) return;
    const rows = root.querySelectorAll('.g-uploads-item');
    (rows[Math.min(index, rows.length - 1)]?.querySelector('button') ?? root).focus();
  }, [stateKey]);

  const done = items.filter((item) => item.status === 'done').length;
  const failed = items.filter((item) => item.status === 'error').length;

  return (
    <div
      {...domPassthrough(rest, 'UploadList')}
      ref={rootRef}
      className={className ? `g-uploads ${className}` : 'g-uploads'}
      role="group"
      aria-label={label ?? labels.uploads}
      tabIndex={-1}
    >
      <p className="g-uploads-summary" role="status">
        {items.length > 0 ? phrase(labels.uploadSummary(done, items.length, failed)) : null}
      </p>
      {items.length > 0 ? (
        <ul className="g-uploads-list">
          {items.map((item, index) => {
            const active = item.status === 'queued' || item.status === 'uploading';
            const close = active ? onCancel : onRemove;
            const press = (action: (id: string) => void): void => {
              pressed.current = index;
              action(item.id);
            };
            return (
              <li key={item.id} className="g-uploads-item" data-status={item.status}>
                <Icon name="file" className="g-uploads-icon" />
                <div className="g-uploads-main">
                  <div className="g-uploads-line">
                    <span className="g-uploads-name">{item.name}</span>
                    {item.size === undefined ? null : <span className="g-uploads-size">{formatBytes(item.size, labels.locale)}</span>}
                    <span className="g-uploads-state">
                      {item.status === 'uploading' && item.progress !== undefined ? percent.format(item.progress) : labels.uploadStatus(item.status)}
                    </span>
                  </div>
                  {item.status === 'uploading' ? (
                    <Progress label={item.name} hideLabel showValue={false} size="sm" value={item.progress === undefined ? undefined : item.progress * 100} />
                  ) : null}
                  {item.status === 'error' && item.error ? <p className="g-uploads-error">{phrase(item.error)}</p> : null}
                </div>
                <div className="g-uploads-actions">
                  {item.status === 'error' && onRetry ? (
                    <IconButton label={labels.uploadRetry(item.name)} size="sm" onClick={() => press(onRetry)}>
                      <PathIcon d={RETRY_ICON} />
                    </IconButton>
                  ) : null}
                  {/* やめる × と消す × は、同じボタンの名前と働きを替える（送り終えた瞬間に、フォーカスしていたボタンを作り直さない） */}
                  {close ? (
                    <IconButton label={active ? labels.uploadCancel(item.name) : labels.removeFile(item.name)} size="sm" onClick={() => press(close)}>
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
