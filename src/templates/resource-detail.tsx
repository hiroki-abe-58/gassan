import { useState, type ReactNode } from 'react';

import { Button } from '../button';
import { Card, DescriptionList, Timeline, type DescriptionItem, type TimelineItem } from '../display';
import { Skeleton } from '../feedback';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import type { BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import type { SubmitResult } from './form';
import { resourceDetailLabels } from './labels';
import { ConfirmDialog } from './page-parts';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 詳細の 1 つの節（見出しのある面）。 */
export interface ResourceSection {
  /** 並びの識別子。 */
  id: string;
  title: ReactNode;
  description?: ReactNode;
  /** 見出しの右の操作（「編集」など）。 */
  actions?: ReactNode;
  /** 名前と値の並び（U-14）。 */
  items?: readonly DescriptionItem[];
  /** 並びの後に置く中身（表・グラフ・文）。 */
  children?: ReactNode;
}

export interface ResourceDetailPageProps extends DataAttributes {
  /** 記録の名前（「山田商店」「注文 #1024」）。ページの見出しと、削除の確認に使う。 */
  name: string;
  breadcrumbs?: readonly BreadcrumbItem[];
  /** 状態の印（Badge）。見出しの下に置く。 */
  status?: ReactNode;
  /** 見出しの下の補足（「作成 2026年10月1日」）。 */
  meta?: ReactNode;
  /** 見出しの横の操作（「編集」など）。主な操作は 1 つにする。 */
  actions?: ReactNode;
  sections: readonly ResourceSection[];
  /** 横の柱の節（担当・タグなどの補足）。広い器では右に、狭い器では下に置く。 */
  aside?: readonly ResourceSection[];
  /** 履歴（新しい順）。渡すと「履歴」の節を出す。 */
  activity?: readonly TimelineItem[];
  /** 渡すと「削除」を出す。確かめてから呼び、失敗の文を返すと窓の中に出す。 */
  onDelete?: () => SubmitResult | Promise<SubmitResult>;
  /** 削除が済んだとき（一覧へ移る）。 */
  onDeleted?: () => void;
  /** 読み込み中。節の中身を骨組みにする。 */
  loading?: boolean;
  className?: string;
}

const RESOURCE_DETAIL_LABELS = { resourceDetail: resourceDetailLabels } as const;

function Section({ section, loading, stacked }: { section: ResourceSection; loading: boolean; stacked: boolean }): ReactNode {
  return (
    <Card headingLevel={2} title={section.title} description={section.description} actions={section.actions}>
      {loading ? (
        <Skeleton lines={section.items?.length ?? 3} />
      ) : (
        <>
          {section.items ? <DescriptionList items={section.items} layout={stacked ? 'stacked' : 'inline'} /> : null}
          {section.children}
        </>
      )}
    </Card>
  );
}

/**
 * 記録の詳細（顧客・注文・商品など）。P-42。AppShell の中に置く中身。
 *
 * 見出し（記録の名前）の下に状態の印と補足を置き、節（見出しのある面。名前と値の並びや表）を積む。横の柱（aside）は
 * 広い器では右に並べ、狭い器では節の下へ回す。履歴は新しい順の経過（U-15）で出す。「削除」は確かめてから呼び、
 * 失敗は窓の中に出して閉じない。読み込み中は節の見出しを残し、中身だけを骨組みにする（ページの形が跳ねない）。
 */
export function ResourceDetailPage({
  name,
  breadcrumbs,
  status,
  meta,
  actions,
  sections,
  aside,
  activity,
  onDelete,
  onDeleted,
  loading = false,
  className,
  ...rest
}: ResourceDetailPageProps): ReactNode {
  const { resourceDetail: l } = useTemplateLabels(RESOURCE_DETAIL_LABELS);
  const [deleting, setDeleting] = useState(false);
  return (
    <div {...domPassthrough(rest, 'ResourceDetailPage')} className={cx('g-resource-detail', className)} aria-busy={loading || undefined}>
      <PageHeader
        title={name}
        breadcrumbs={breadcrumbs}
        actions={
          actions || onDelete ? (
            <>
              {onDelete ? (
                <Button variant="tertiary" className="g-resource-delete" onClick={() => setDeleting(true)}>
                  {l.delete}
                </Button>
              ) : null}
              {actions}
            </>
          ) : undefined
        }
      >
        {status || meta ? (
          <div className="g-resource-meta">
            {status}
            {meta ? <span className="g-resource-meta-text">{meta}</span> : null}
          </div>
        ) : null}
      </PageHeader>
      <div className="g-resource-layout" data-aside={aside ? '' : undefined}>
        <div className="g-resource-main">
          {sections.map((section) => (
            <Section key={section.id} section={section} loading={loading} stacked={false} />
          ))}
          {activity ? (
            <Card headingLevel={2} title={l.activity}>
              {loading ? <Skeleton lines={3} /> : activity.length > 0 ? <Timeline items={activity} /> : <p className="g-resource-empty">{l.noActivity}</p>}
            </Card>
          ) : null}
        </div>
        {aside ? (
          <aside className="g-resource-aside" aria-label={l.aside}>
            {aside.map((section) => (
              <Section key={section.id} section={section} loading={loading} stacked />
            ))}
          </aside>
        ) : null}
      </div>
      {onDelete ? (
        <ConfirmDialog
          open={deleting}
          onClose={() => setDeleting(false)}
          title={l.deleteTitle(name)}
          description={l.deleteDescription}
          confirm={l.delete}
          onConfirm={onDelete}
          onDone={() => onDeleted?.()}
        />
      ) : null}
    </div>
  );
}
