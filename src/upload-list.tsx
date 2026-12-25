import { type ReactNode } from 'react';

import { formatBytes } from './internal/bytes';
import { Icon } from './internal/icons';
import { JobList } from './internal/job-list';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels, type UploadStatus } from './labels';

export type { UploadStatus };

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
 * 1 行に、名前・大きさ・段階（待機中・割合・完了・失敗）と、進捗の線（U-06。名前は、そのファイルの名前）を出す。
 * 全体のまとめ（「3 件中 2 件が完了、1 件が失敗」）は、いつも置いてある role="status" で伝え、割合が動くたびには
 * 読み上げない。やめる・やり直す・消すボタンの名前には、ファイルの名前を入れる。押した行が消えたら、フォーカスを
 * 同じ位置の行（無ければ一覧そのもの）へ移す。送る処理と一覧の中身は利用側が持つ。
 */
export function UploadList({ label, items, onCancel, onRetry, onRemove, className, ...rest }: UploadListProps): ReactNode {
  const labels = useLabels();
  const done = items.filter((item) => item.status === 'done').length;
  const failed = items.filter((item) => item.status === 'error').length;
  return (
    <JobList
      root={{ ...domPassthrough(rest, 'UploadList'), className: className ? `g-uploads ${className}` : 'g-uploads' }}
      label={label ?? labels.uploads}
      items={items}
      active="uploading"
      icon={<Icon name="file" className="g-uploads-icon" />}
      summary={labels.uploadSummary(done, items.length, failed)}
      meta={(item) => (item.size === undefined ? null : <span className="g-uploads-size">{formatBytes(item.size, labels.locale)}</span>)}
      stateText={labels.uploadStatus}
      cancelLabel={labels.uploadCancel}
      retryLabel={labels.uploadRetry}
      onCancel={onCancel}
      onRetry={onRetry}
      onRemove={onRemove}
    />
  );
}
