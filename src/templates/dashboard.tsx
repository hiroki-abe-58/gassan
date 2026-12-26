import { useRef, useState, type ReactNode } from 'react';

import { ModalBody } from '../body';
import { Button } from '../button';
import { ModalDateRangePicker, commonDateRanges } from '../calendar';
import { Card, Stat, type StatProps } from '../display';
import { Skeleton } from '../feedback';
import { ModalSwitch } from '../fields';
import { ModalButton, ModalFooter } from '../footer';
import { ModalDescription, ModalHeader, ModalTitle } from '../header';
import type { DateRange } from '../internal/dates';
import { useFocusAfterGone } from '../internal/focus-after';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { useLabels } from '../labels';
import { PageHeader } from '../page-header';
import { ModalRoot } from '../root';
import { SortableList } from '../sortable';
import { formatDateTime, runAction, type SubmitResult } from './form';
import { commonLabels, dashboardLabels } from './labels';
import { useNotice } from './page-parts';
import { useTemplateLabels, useTimeZone } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 主な数字の 1 つ（U-12 の Stat に、小さなグラフを添えられる）。 */
export interface DashboardStat extends Pick<StatProps, 'label' | 'value' | 'delta' | 'trend' | 'goodWhen' | 'description'> {
  id: string;
  /** 数の下に置く小さなグラフ（Sparkline など）。 */
  chart?: ReactNode;
}

/** ダッシュボードの 1 枚のカード。 */
export interface DashboardWidget {
  id: string;
  /** カードの見出し。「表示を変える」の一覧の名前にもなる。 */
  title: string;
  description?: ReactNode;
  /** 見出しの右の操作（「すべて見る」など）。 */
  actions?: ReactNode;
  /** 幅。'full' は 1 行、'half' は半分、'third' は 3 分の 1。狭い器では 1 列に積む。既定 'half'。 */
  size?: 'third' | 'half' | 'full';
  /** 中身（グラフ・表・一覧）。 */
  children: ReactNode;
  /** このカードだけ読み込み中。 */
  loading?: boolean;
  /** 読み込めなかったときの文。true は既定の文。 */
  error?: ReactNode;
  /** 渡すと、読み込めなかったカードに「もう一度試す」を出す。 */
  onRetry?: () => void;
  /** 出すものが無いときの文。true は既定の文。 */
  empty?: ReactNode;
}

/** カードの並びと出し分け。order に無いカードは、渡した順で後ろに並ぶ。 */
export interface DashboardLayout {
  order: readonly string[];
  hidden: readonly string[];
}

export interface DashboardPageProps extends DataAttributes {
  title?: ReactNode;
  description?: ReactNode;
  stats?: readonly DashboardStat[];
  widgets: readonly DashboardWidget[];
  /** 期間（両端を含む）。onRangeChange と一緒に渡すと、期間の選択を出す。 */
  range?: DateRange | null;
  onRangeChange?: (range: DateRange | null) => void;
  /** カードの並びと出し分け。onLayoutChange と一緒に渡すと「表示を変える」を出す。 */
  layout?: DashboardLayout;
  onLayoutChange?: (layout: DashboardLayout) => void;
  /** 渡すと「更新」を出す。終わるまで二度押しできない。 */
  onRefresh?: () => SubmitResult | Promise<SubmitResult>;
  /** 最後に更新した日時（Date か ISO 8601）。 */
  updatedAt?: Date | string;
  /** 全体が読み込み中。数とカードの中身を骨組みにする。 */
  loading?: boolean;
  className?: string;
}

const DASHBOARD_LABELS = { common: commonLabels, dashboard: dashboardLabels } as const;

const NO_LAYOUT: DashboardLayout = { order: [], hidden: [] };

/** layout.order の順に並べ、order に無いカードを渡した順で後ろに足す。 */
function arrange(widgets: readonly DashboardWidget[], order: readonly string[]): DashboardWidget[] {
  const byId = new Map(widgets.map((widget) => [widget.id, widget]));
  const placed = order.flatMap((id) => byId.get(id) ?? []);
  const seen = new Set(placed.map((widget) => widget.id));
  return [...placed, ...widgets.filter((widget) => !seen.has(widget.id))];
}

/**
 * ダッシュボード。P-44。AppShell の中に置く中身。
 *
 * 主な数字（U-12。名前のある並び）と、カード（見出しを名前にした region）の格子を積む。カードは幅（3 分の 1・半分・
 * 1 行）を持ち、狭い器では 1 列に積む。カードごとに、読み込み中（骨組み。aria-busy）・読み込めなかった（文と
 * 「もう一度試す」）・出すものが無い、を出し分ける。期間の選択と「更新」（終わるまで二度押しできず、結果を知らせの帯で
 * 読み上げる）を見出しの横に置く。「表示を変える」は、カードを出すかどうかのスイッチと並べ替え（U-40）の窓で、
 * 変えるたびに並びを渡す（部品は並びを持たない）。
 */
export function DashboardPage({
  title,
  description,
  stats,
  widgets,
  range,
  onRangeChange,
  layout,
  onLayoutChange,
  onRefresh,
  updatedAt,
  loading = false,
  className,
  ...rest
}: DashboardPageProps): ReactNode {
  const labels = useTemplateLabels(DASHBOARD_LABELS);
  const { common, dashboard: l } = labels;
  const gassan = useLabels();
  const timeZone = useTimeZone();
  const { notice, report } = useNotice();
  const [customizing, setCustomizing] = useState(false);
  /** 「もう一度試す」を押したカードの器。ボタンが消えた後に、フォーカスを移す先。 */
  const retried = useRef<HTMLElement | null>(null);
  // 押すとカードが読み込み中に変わり、ボタンが消えてフォーカスが文書の頭に落ちる。そのカードへ移す
  const holdRetry = useFocusAfterGone(() => retried.current);
  const { order, hidden } = layout ?? NO_LAYOUT;
  const ordered = arrange(widgets, order);
  const visible = ordered.filter((widget) => !hidden.includes(widget.id));
  const updated = updatedAt === undefined ? null : formatDateTime(updatedAt, labels.locale, timeZone);
  const hasActions = Boolean(onRangeChange ?? onRefresh ?? onLayoutChange);

  return (
    <div {...domPassthrough(rest, 'DashboardPage')} className={cx('g-dashboard', className)}>
      <PageHeader
        title={title ?? l.title}
        description={description}
        actions={
          hasActions ? (
            <>
              {onRangeChange ? (
                <ModalDateRangePicker
                  aria-label={l.range}
                  className="g-dashboard-range"
                  placeholder={l.range}
                  value={range ?? null}
                  presets={commonDateRanges(gassan)}
                  onValueChange={onRangeChange}
                />
              ) : null}
              {onLayoutChange ? <Button onClick={() => setCustomizing(true)}>{l.customize}</Button> : null}
              {onRefresh ? <Button onAction={async () => report(await runAction(onRefresh, common.submitFailed), l.refreshed)}>{l.refresh}</Button> : null}
            </>
          ) : undefined
        }
      >
        {updated ? (
          <p className="g-dashboard-updated">
            <time dateTime={updated.iso}>{l.updated(updated.text)}</time>
          </p>
        ) : null}
      </PageHeader>
      {notice}
      {stats && stats.length > 0 ? (
        <ul className="g-dashboard-stats" aria-label={l.stats}>
          {stats.map(({ id, chart, value, ...stat }) => (
            <li key={id} className="g-dashboard-stat">
              <Stat {...stat} value={loading ? <Skeleton width="5em" /> : value} />
              {chart && !loading ? <div className="g-dashboard-stat-chart">{chart}</div> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {visible.length > 0 ? (
        <div className="g-dashboard-grid">
          {visible.map((widget) => {
            const busy = loading || widget.loading === true;
            return (
              <div key={widget.id} className="g-dashboard-cell" data-size={widget.size ?? 'half'} aria-busy={busy || undefined} tabIndex={-1}>
                <Card headingLevel={2} title={widget.title} description={widget.description} actions={widget.actions}>
                  {busy ? (
                    <Skeleton lines={4} />
                  ) : widget.error ? (
                    <div className="g-dashboard-state">
                      <p>{widget.error === true ? l.failed : widget.error}</p>
                      {widget.onRetry ? (
                        <Button
                          size="sm"
                          onClick={(event) => {
                            retried.current = event.currentTarget.closest<HTMLElement>('.g-dashboard-cell');
                            holdRetry();
                            widget.onRetry?.();
                          }}
                        >
                          {common.retry}
                        </Button>
                      ) : null}
                    </div>
                  ) : widget.empty ? (
                    <div className="g-dashboard-state">
                      <p>{widget.empty === true ? l.empty : widget.empty}</p>
                    </div>
                  ) : (
                    widget.children
                  )}
                </Card>
              </div>
            );
          })}
        </div>
      ) : widgets.length > 0 ? (
        <p className="g-dashboard-hidden">{l.allHidden}</p>
      ) : null}
      {onLayoutChange ? (
        <ModalRoot open={customizing} onOpenChange={setCustomizing} kind="view">
          <ModalHeader>
            <ModalTitle>{l.customizeTitle}</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <ModalDescription>{l.customizeDescription}</ModalDescription>
            <SortableList
              label={l.widgets}
              items={ordered}
              itemKey={(widget) => widget.id}
              itemLabel={(widget) => widget.title}
              onReorder={(next) => onLayoutChange({ order: next.map((widget) => widget.id), hidden })}
              renderItem={(widget) => (
                <ModalSwitch
                  checked={!hidden.includes(widget.id)}
                  onCheckedChange={(checked) =>
                    onLayoutChange({
                      order: ordered.map((item) => item.id),
                      hidden: checked ? hidden.filter((id) => id !== widget.id) : [...hidden, widget.id],
                    })
                  }
                >
                  {widget.title}
                </ModalSwitch>
              )}
            />
          </ModalBody>
          <ModalFooter>
            <ModalButton variant="tertiary" onClick={() => onLayoutChange(NO_LAYOUT)}>
              {l.reset}
            </ModalButton>
            <ModalButton variant="primary" onClick={() => setCustomizing(false)}>
              {l.done}
            </ModalButton>
          </ModalFooter>
        </ModalRoot>
      ) : null}
    </div>
  );
}
