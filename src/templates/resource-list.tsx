import { useState, type ReactNode } from 'react';

import { ModalDateRangePicker, commonDateRanges } from '../calendar';
import { DataTable, type DataTableColumn, type DataTableSort } from '../data-table';
import { Badge } from '../display';
import type { DateRange } from '../internal/dates';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { useLabels } from '../labels';
import { Pagination, type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { ModalSelect, type SelectOption } from '../select';
import { Tabs } from '../tabs';
import { resourceListLabels } from './labels';
import { ListCount, ListFilters } from './list-parts';
import { presentIds } from './page-parts';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 見方（「すべて」「有効」「下書き」のような、一覧の切り口）。 */
export interface ResourceView {
  value: string;
  label: string;
  /** その見方に入る数。名前の後ろに出す。 */
  count?: number;
}

/** 絞り込み。選ぶもの（既定）か、期間。 */
export type ResourceFilter =
  | {
      /** query.filters の鍵。 */
      key: string;
      /** 絞り込みの名前（「状態」）。 */
      label: string;
      kind?: 'select';
      options: readonly SelectOption[];
    }
  | { key: string; label: string; kind: 'dateRange' };

/** 絞り込みの値。選ぶものは選択肢の value、期間は両端を含む範囲。null は絞り込まない。 */
export type ResourceFilterValue = string | DateRange | null;

export interface ResourceQuery {
  /** 探す言葉。送ったとき（Enter か「検索」）に変わる。 */
  text: string;
  /** 見方（views の value）。views を渡さなければ null。 */
  view: string | null;
  /** 絞り込み。鍵は filters の key。鍵が無いものは絞り込まない。 */
  filters: Readonly<Record<string, ResourceFilterValue>>;
  /** 並べ替え。null は既定の順。 */
  sort: DataTableSort | null;
  /** ページ（1 から）。条件を変えると 1 に戻す。 */
  page: number;
}

export interface ResourceListPageProps<T> extends DataAttributes {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  /** 見出しの横の操作（「新規作成」・書き出し）。主な操作は 1 つにする。 */
  actions?: ReactNode;
  /** 表の名前（読み上げ）。 */
  label: string;
  /** いまのページの行。絞り込み・並べ替え・ページ分けは利用側（サーバー）で行う。 */
  rows: readonly T[];
  /** 列。サーバーで並べ替える列は sortable を true にする。 */
  columns: readonly DataTableColumn<T>[];
  getRowId: (row: T) => string;
  query: ResourceQuery;
  onQueryChange: (query: ResourceQuery) => void;
  /** 条件に合う数（全ページの合計）。 */
  total: number;
  pageCount: number;
  /** 見方。渡すとタブで切り替える。最初の見方が既定。 */
  views?: readonly ResourceView[];
  /** 探す欄の名前。渡すと探す欄を出す。 */
  searchLabel?: string;
  filters?: readonly ResourceFilter[];
  /** 行を選べるようにする。選んだ行は、条件やページを変えると外す。 */
  selectable?: boolean;
  canSelect?: (row: T) => boolean;
  /** 選んだ行への操作。 */
  bulkActions?: (ids: string[]) => ReactNode;
  /** 行の端の操作。 */
  rowActions?: (row: T) => ReactNode;
  /** まだ 1 件も無いときに、絞り込みと表の代わりに出すもの（EmptyState と最初の一歩）。条件に合わないだけのときは出さない。 */
  empty?: ReactNode;
  /** 読み込み中。表を骨組みにし、件数を空にする。 */
  loading?: boolean;
  density?: 'comfortable' | 'compact';
  className?: string;
}

/** 「すべて」の値（ModalSelect の選択肢として置き、渡すときは null にする）。 */
const ALL = '';

const RESOURCE_LIST_LABELS = { resourceList: resourceListLabels } as const;

const isRange = (value: ResourceFilterValue | undefined): value is DateRange => typeof value === 'object' && value !== null;

/**
 * 記録の一覧（顧客・注文・商品など）。P-41。AppShell の中に置く中身。
 *
 * 見出しと操作、見方のタブ、絞り込み（探す欄・選ぶもの・期間）、件数、表（U-26）、ページ送り（U-23）を積む。
 * 絞り込み・並べ替え・ページ分けは利用側で行い、ここは条件（query）を渡すだけにする。探す言葉は送ったときに、
 * 見方・絞り込み・並べ替えは選んだときに変え、変えたら 1 ページ目に戻す。選んだ行は、条件やページを変えると外す
 * （見えていない行に操作を掛けない）。まだ 1 件も無い画面（empty）と、条件に合わない画面を分ける。
 */
export function ResourceListPage<T>({
  title,
  description,
  breadcrumbs,
  actions,
  label,
  rows,
  columns,
  getRowId,
  query,
  onQueryChange,
  total,
  pageCount,
  views,
  searchLabel,
  filters = [],
  selectable = false,
  canSelect,
  bulkActions,
  rowActions,
  empty,
  loading = false,
  density,
  className,
  ...rest
}: ResourceListPageProps<T>): ReactNode {
  const { resourceList: l, locale } = useTemplateLabels(RESOURCE_LIST_LABELS);
  const gassan = useLabels();
  const valueOf = (key: string): ResourceFilterValue => query.filters[key] ?? null;
  const filtered = query.text !== '' || filters.some((filter) => valueOf(filter.key) !== null);
  const change = (patch: Partial<Omit<ResourceQuery, 'page'>>): void => onQueryChange({ ...query, ...patch, page: 1 });
  const setFilter = (key: string, value: ResourceFilterValue): void => change({ filters: { ...query.filters, [key]: value } });

  // 選んだ行は、条件やページが変わったら外す。query は毎回作り直されることがあるので、中身で比べる
  const queryKey = JSON.stringify(query);
  const [selection, setSelection] = useState<{ key: string; ids: string[] }>({ key: queryKey, ids: [] });
  // 同じ条件のまま行が消えたら（削除して取り直した）、その行も外す
  const selected = presentIds(selection.key === queryKey ? selection.ids : [], rows.map(getRowId));

  const defaultView = views?.[0]?.value ?? null;
  const view = query.view ?? defaultView;
  const pristine = !filtered && view === defaultView;
  // 行が無くても、条件に合うものがあるなら（今のページがページ数を超えただけ）「まだ無い」とは言わない
  const first = empty !== undefined && pristine && !loading && rows.length === 0 && total === 0;

  return (
    <div {...domPassthrough(rest, 'ResourceListPage')} className={cx('g-resource-list', className)}>
      <PageHeader title={title} description={description} breadcrumbs={breadcrumbs} actions={actions} />
      {first ? (
        empty
      ) : (
        <>
          {views && view !== null ? (
            <Tabs
              label={l.views}
              value={view}
              onValueChange={(next) => change({ view: next })}
              items={views.map((item) => ({
                value: item.value,
                label: item.label,
                badge: item.count === undefined ? undefined : <Badge>{item.count.toLocaleString(locale)}</Badge>,
              }))}
            />
          ) : null}
          {searchLabel !== undefined || filters.length > 0 ? (
            <ListFilters
              label={l.filters}
              search={searchLabel === undefined ? undefined : { value: query.text, label: searchLabel, onSubmit: (text) => change({ text }) }}
              filtered={filtered}
              clearLabel={l.clear}
              onClear={() => change({ text: '', filters: {} })}
            >
              {filters.map((filter) => {
                const value = valueOf(filter.key);
                return filter.kind === 'dateRange' ? (
                  <ModalDateRangePicker
                    key={filter.key}
                    aria-label={filter.label}
                    className="g-list-filter"
                    placeholder={filter.label}
                    value={isRange(value) ? value : null}
                    presets={commonDateRanges(gassan)}
                    onValueChange={(range) => setFilter(filter.key, range)}
                  />
                ) : (
                  <ModalSelect
                    key={filter.key}
                    aria-label={filter.label}
                    className="g-list-filter"
                    options={[{ value: ALL, label: l.allOf(filter.label) }, ...filter.options]}
                    value={typeof value === 'string' ? value : ALL}
                    onValueChange={(next) => setFilter(filter.key, next === ALL ? null : next)}
                  />
                );
              })}
            </ListFilters>
          ) : null}
          <ListCount loading={loading}>{l.count(total)}</ListCount>
          <DataTable
            label={label}
            density={density}
            loading={loading}
            loadingRows={rows.length > 0 ? rows.length : undefined}
            columns={columns}
            rows={rows}
            getRowId={getRowId}
            sort={query.sort}
            onSortChange={(sort) => change({ sort })}
            selectable={selectable}
            canSelect={canSelect}
            selected={selected}
            onSelectedChange={(ids) => setSelection({ key: queryKey, ids })}
            bulkActions={bulkActions}
            rowActions={rowActions}
            empty={l.noMatch}
          />
          {/* ページ数を超えたページにいる間は、1 ページしか無くても戻る道として出す */}
          {pageCount > 1 || query.page > 1 ? <Pagination count={pageCount} page={query.page} onPageChange={(page) => onQueryChange({ ...query, page })} /> : null}
        </>
      )}
    </div>
  );
}
