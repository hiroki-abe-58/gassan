import { type ReactNode } from 'react';

import { PathIcon } from './internal/icons';
import { JobList } from './internal/job-list';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels, type GenerationStatus } from './labels';

export type { GenerationStatus };

/** 生成の印（きらめき）。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const SPARKLE_ICON = 'M9 3.5 10.6 8l4.4 1.5-4.4 1.5L9 15.5 7.4 11 3 9.5 7.4 8 9 3.5ZM15.5 13v3.5M13.75 14.75h3.5';

/** 待ち行列の 1 件（1 回の「生成」）。 */
export interface GenerationJob {
  id: string;
  /** 行の名前。ボタンの名前にも入るので、短くする（プロンプトの冒頭など）。 */
  name: string;
  /** 名前の後ろに添える補足（「4 枚」など）。 */
  detail?: ReactNode;
  status: GenerationStatus;
  /** 進み具合（0〜1）。running で省くと「どれだけ進んだか分からない」進捗にする。 */
  progress?: number;
  /** 失敗の理由（「混み合っています」）。 */
  error?: ReactNode;
}

export interface GenerationQueueProps extends DataAttributes {
  /** 一覧の名前。既定 labels.generations。 */
  label?: string;
  items: readonly GenerationJob[];
  /** 待機中・作っている途中のものをやめる。渡すと、その行に × を出す。 */
  onCancel?: (id: string) => void;
  /** 失敗したものをやり直す。 */
  onRetry?: (id: string) => void;
  /** 済んだもの・失敗したものを一覧から消す。 */
  onRemove?: (id: string) => void;
  className?: string;
}

/**
 * 生成の待ち行列と進み具合。U-67。
 *
 * 行の作りは、アップロードの一覧（U-45）と同じ。1 行に、名前・補足・段階（待機中・割合・完了・失敗）と、
 * 進捗の線を出す。全体のまとめ（「残り 3 件、1 件が失敗」）は、いつも置いてある role="status" で伝える。
 * 部品は生成しない。待ち行列の中身と進み具合は、利用側が渡す。
 */
export function GenerationQueue({ label, items, onCancel, onRetry, onRemove, className, ...rest }: GenerationQueueProps): ReactNode {
  const labels = useLabels();
  const remaining = items.filter((item) => item.status === 'queued' || item.status === 'running').length;
  const failed = items.filter((item) => item.status === 'error').length;
  return (
    <JobList
      root={{ ...domPassthrough(rest, 'GenerationQueue'), className: className ? `g-uploads ${className}` : 'g-uploads' }}
      label={label ?? labels.generations}
      items={items}
      active="running"
      icon={<PathIcon d={SPARKLE_ICON} className="g-uploads-icon" />}
      summary={labels.generationSummary(remaining, failed)}
      meta={(item) => (item.detail === undefined ? null : <span className="g-uploads-size">{item.detail}</span>)}
      stateText={labels.generationStatus}
      cancelLabel={labels.generationCancel}
      retryLabel={labels.generationRetry}
      onCancel={onCancel}
      onRetry={onRetry}
      onRemove={onRemove}
    />
  );
}
