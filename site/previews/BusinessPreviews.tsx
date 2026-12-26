import { useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  Badge,
  BarList,
  Button,
  ButtonLink,
  DashboardPage,
  DescriptionList,
  EmptyState,
  ModalField,
  ModalInput,
  ModalSelect,
  ModalTextarea,
  ResourceDetailPage,
  ResourceFormPage,
  ResourceListPage,
  Sparkline,
  Timeline,
  toast,
  type DashboardLayout,
  type DataTableColumn,
  type DateRange,
  type ResourceQuery,
  type StatusTone,
} from '@genelab/gassan';

import ChartRevenue from '../demos/ChartRevenue';
import { fmt, useDemoText, useLang, useT } from '../i18n';
import { go, localDay, minutesAgo, preview, wait } from './shared';

const DAY = 24 * 60;

const PLANS = ['free', 'pro', 'business'] as const;
const STATUSES = ['active', 'trial', 'paused'] as const;

type Plan = (typeof PLANS)[number];
type Status = (typeof STATUSES)[number];
type Owner = 'm1' | 'm2' | 'm4' | 'm6';

/** プランの名前は商品の名前なので、どの言語でも同じ。 */
const PLAN_NAMES: Record<Plan, string> = { free: 'Free', pro: 'Pro', business: 'Business' };
const STATUS_TONES: Record<Status, StatusTone> = { active: 'success', trial: 'info', paused: 'neutral' };
const CONTACT_EMAIL = 'billing@example.com';

interface Customer {
  id: string;
  name: string;
  plan: Plan;
  status: Status;
  owner: string;
  seats: number;
  created: string;
}

/** 見本の顧客（登録の新しい順）。プラン・状態・担当・席・登録が何日前か。名前は言語ごとの 12 社。 */
const SEEDS: readonly (readonly [Plan, Status, Owner, number, number])[] = [
  ['pro', 'active', 'm1', 12, 2],
  ['business', 'active', 'm2', 48, 5],
  ['free', 'trial', 'm4', 3, 9],
  ['pro', 'active', 'm1', 8, 16],
  ['pro', 'paused', 'm6', 5, 24],
  ['business', 'active', 'm2', 120, 40],
  ['free', 'trial', 'm4', 2, 63],
  ['pro', 'active', 'm6', 20, 90],
  ['free', 'paused', 'm1', 1, 130],
  ['business', 'active', 'm2', 64, 190],
  ['pro', 'trial', 'm4', 6, 260],
  ['pro', 'active', 'm6', 15, 340],
];

function useCustomers(): Customer[] {
  const { names } = useT().business.samples.customers;
  const people = useDemoText('memberTable');
  return useMemo(
    () =>
      SEEDS.map(([plan, status, owner, seats, days], index) => ({
        id: `c${String(index + 1)}`,
        name: names[index] ?? '',
        plan,
        status,
        owner: people[owner],
        seats,
        created: minutesAgo(days * DAY),
      })),
    [names, people],
  );
}

/** 日付を、見ている言語の書き方にする（「2026/12/17」「Dec 17, 2026」）。 */
function useDay(): (time: string) => string {
  const lang = useLang();
  return useMemo(() => {
    const format = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' });
    return (time: string) => format.format(new Date(time));
  }, [lang]);
}

const PAGE_SIZE = 5;

const matches = (customer: Customer, query: ResourceQuery): boolean => {
  const text = query.text.toLowerCase();
  if (text && ![customer.name, customer.owner].some((field) => field.toLowerCase().includes(text))) return false;
  if (query.view !== null && query.view !== 'all' && customer.status !== query.view) return false;
  const { plan, created } = query.filters;
  if (typeof plan === 'string' && customer.plan !== plan) return false;
  if (typeof created === 'object' && created !== null && (localDay(customer.created) < created.start || localDay(customer.created) > created.end)) return false;
  return true;
};

const SORT_VALUES: Record<string, (customer: Customer) => string | number> = {
  name: (customer) => customer.name,
  seats: (customer) => customer.seats,
  created: (customer) => customer.created,
};

function sorted(customers: Customer[], sort: ResourceQuery['sort'], lang: string): Customer[] {
  const value = sort ? SORT_VALUES[sort.key] : undefined;
  if (!sort || !value) return customers;
  const sign = sort.direction === 'ascending' ? 1 : -1;
  return [...customers].sort((a, b) => {
    const x = value(a);
    const y = value(b);
    return sign * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), lang));
  });
}

/**
 * 記録の一覧（P-41）。サーバーの代わりに見本の中で絞り込み・並べ替え、少し待ってから 1 ページ分を返す
 * （待つ間は前のページのまま骨組みにする）。empty なら、まだ 1 件も無い画面。
 */
function CustomerList({ empty = false }: { empty?: boolean }): ReactNode {
  const { business, files } = useT();
  const s = business.samples.customers;
  const lang = useLang();
  const day = useDay();
  const customers = useCustomers();
  const all = empty ? [] : customers;
  const [query, setQuery] = useState<ResourceQuery>({ text: '', view: 'all', filters: {}, sort: null, page: 1 });
  // 表に出している結果の条件。条件が変わってから届くまでが読み込み中
  const [shown, setShown] = useState(query);
  useEffect(() => {
    const timer = setTimeout(() => setShown(query), 400);
    return () => clearTimeout(timer);
  }, [query]);
  const matched = sorted(
    all.filter((customer) => matches(customer, shown)),
    shown.sort,
    lang,
  );
  const add = (
    <ButtonLink href={preview('app-customer-new')} variant="primary">
      {s.add}
    </ButtonLink>
  );
  const columns: DataTableColumn<Customer>[] = [
    { key: 'name', header: s.company, cell: (row) => row.name, sortable: true },
    { key: 'plan', header: s.plan, cell: (row) => PLAN_NAMES[row.plan] },
    { key: 'status', header: s.status, cell: (row) => <Badge tone={STATUS_TONES[row.status]}>{s.views[row.status]}</Badge> },
    { key: 'owner', header: s.owner, cell: (row) => row.owner },
    { key: 'seats', header: s.seats, align: 'end', cell: (row) => row.seats.toLocaleString(lang), sortable: true },
    { key: 'created', header: s.created, cell: (row) => <time dateTime={row.created}>{day(row.created)}</time>, sortable: true },
  ];
  return (
    <ResourceListPage
      title={s.title}
      description={s.description}
      label={s.label}
      actions={
        <>
          <ButtonLink href={preview('app-import')}>{files.samples.import.entry}</ButtonLink>
          {add}
        </>
      }
      query={query}
      onQueryChange={setQuery}
      rows={matched.slice((shown.page - 1) * PAGE_SIZE, shown.page * PAGE_SIZE)}
      total={matched.length}
      pageCount={Math.max(1, Math.ceil(matched.length / PAGE_SIZE))}
      loading={shown !== query}
      columns={columns}
      getRowId={(row) => row.id}
      views={[
        { value: 'all', label: s.views.all, count: all.length },
        ...STATUSES.map((status) => ({ value: status, label: s.views[status], count: all.filter((customer) => customer.status === status).length })),
      ]}
      searchLabel={s.search}
      filters={[
        { key: 'plan', label: s.plan, options: PLANS.map((plan) => ({ value: plan, label: PLAN_NAMES[plan] })) },
        { key: 'created', label: s.created, kind: 'dateRange' },
      ]}
      selectable
      bulkActions={(ids) => (
        <Button size="sm" onClick={() => toast.success(s.exported)}>
          {fmt(s.export, String(ids.length))}
        </Button>
      )}
      rowActions={(row) => (
        <ButtonLink size="sm" variant="tertiary" href={preview('app-customer')} aria-label={fmt(s.openFor, row.name)}>
          {s.open}
        </ButtonLink>
      )}
      empty={<EmptyState title={s.emptyTitle} description={s.emptyDescription} actions={add} />}
    />
  );
}

export function CustomersContent(): ReactNode {
  return <CustomerList />;
}

export function CustomersEmptyContent(): ReactNode {
  return <CustomerList empty />;
}

/** 記録の詳細（P-42）。一覧のはじめの顧客。削除は少し待ってから一覧へ戻る（見本なので、一覧からは消えない）。 */
export function CustomerContent(): ReactNode {
  const { customers: c, customer: s } = useT().business.samples;
  const people = useDemoText('memberTable');
  const day = useDay();
  const customer = useCustomers()[0];
  if (!customer) return null;
  return (
    <ResourceDetailPage
      name={customer.name}
      breadcrumbs={[{ label: c.title, href: preview('app-customers') }, { label: customer.name }]}
      status={<Badge tone={STATUS_TONES[customer.status]}>{c.views[customer.status]}</Badge>}
      meta={fmt(s.meta, day(customer.created))}
      actions={
        <ButtonLink href={preview('app-customer-edit')} variant="primary">
          {s.edit}
        </ButtonLink>
      }
      sections={[
        {
          id: 'contract',
          title: s.contract,
          items: [
            { term: c.plan, details: PLAN_NAMES[customer.plan] },
            { term: c.seats, details: String(customer.seats) },
            { term: s.renewal, details: day(minutesAgo(-28 * DAY)) },
            { term: s.billing, details: s.billingValue },
          ],
        },
        {
          id: 'contact',
          title: s.contact,
          items: [
            { term: s.person, details: s.personValue },
            { term: s.email, details: CONTACT_EMAIL },
          ],
        },
        { id: 'notes', title: s.notes, children: <p>{s.notesValue}</p> },
      ]}
      aside={[
        {
          id: 'team',
          title: s.team,
          items: [
            { term: s.sales, details: customer.owner },
            { term: s.support, details: people.m2 },
          ],
        },
        {
          id: 'tags',
          title: s.tags,
          children: (
            <div className="s-tags">
              {s.tagValues.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>
          ),
        },
      ]}
      activity={[
        { title: s.activity.plan, time: minutesAgo(95), timeLabel: day(minutesAgo(95)), tone: 'accent' },
        { title: s.activity.seats, time: minutesAgo(DAY + 40), timeLabel: day(minutesAgo(DAY + 40)) },
        { title: s.activity.invoice, time: minutesAgo(DAY + 300), timeLabel: day(minutesAgo(DAY + 300)), tone: 'success' },
        { title: s.activity.created, time: customer.created, timeLabel: day(customer.created) },
      ]}
      onDelete={() => wait(700)}
      onDeleted={() => {
        toast.success(fmt(s.deleted, customer.name));
        go('app-customers');
      }}
    />
  );
}

interface CustomerValues {
  name: string;
  person: string;
  email: string;
  plan: Plan;
  seats: string;
  notes: string;
}

/** 直す所のまとめは、欄の id へ飛ぶ。 */
const FIELD = { name: 'customer-name', email: 'customer-email', seats: 'customer-seats' } as const;

const sameValues = (a: CustomerValues, b: CustomerValues): boolean => (Object.keys(a) as (keyof CustomerValues)[]).every((key) => a[key] === b[key]);

const isPlan = (value: string): value is Plan => PLANS.some((plan) => plan === value);

/**
 * 記録の作成と編集（P-43）。値と検証は見本が持ち、保存は少し待ってから済んだことにする。
 * create なら空のフォームから作り、作ったら詳細へ移る。
 */
function CustomerForm({ create = false }: { create?: boolean }): ReactNode {
  const { customers: c, customer: d, form: s } = useT().business.samples;
  const customer = useCustomers()[0];
  const initial = (): CustomerValues =>
    create || !customer
      ? { name: '', person: '', email: '', plan: 'free', seats: '1', notes: '' }
      : { name: customer.name, person: d.personValue, email: CONTACT_EMAIL, plan: customer.plan, seats: String(customer.seats), notes: d.notesValue };
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(saved);
  const [errors, setErrors] = useState<(readonly [string, string])[]>([]);
  const set = (patch: Partial<CustomerValues>): void => setValues((current) => ({ ...current, ...patch }));
  const errorOf = (id: string): string | undefined => errors.find(([field]) => field === id)?.[1];
  const validate = (): (readonly [string, string])[] => [
    ...(values.name.trim() ? [] : [[FIELD.name, s.companyRequired] as const]),
    ...(values.email === '' || /^\S+@\S+\.\S+$/.test(values.email) ? [] : [[FIELD.email, s.emailInvalid] as const]),
    ...(/^[1-9]\d*$/.test(values.seats) ? [] : [[FIELD.seats, s.seatsInvalid] as const]),
  ];
  return (
    <ResourceFormPage
      title={create ? c.add : s.title}
      description={create ? undefined : s.description}
      breadcrumbs={[
        { label: c.title, href: preview('app-customers') },
        ...(create || !customer ? [] : [{ label: customer.name, href: preview('app-customer') }]),
        { label: create ? c.add : s.title },
      ]}
      mode={create ? 'create' : 'edit'}
      dirty={!sameValues(values, saved)}
      errors={errors}
      onSubmit={async () => {
        const found = validate();
        setErrors(found);
        if (found.length > 0) return;
        await wait(700);
        setSaved(values);
        if (create) go('app-customer');
      }}
      onDiscard={() => {
        setValues(saved);
        setErrors([]);
      }}
      actions={
        <ButtonLink href={preview(create ? 'app-customers' : 'app-customer')} variant="tertiary">
          {s.cancel}
        </ButtonLink>
      }
      sections={[
        {
          id: 'basic',
          title: s.basic,
          description: s.basicDescription,
          children: (
            <>
              <ModalField id={FIELD.name} label={c.company} required error={errorOf(FIELD.name)}>
                {(control) => <ModalInput {...control} value={values.name} onChange={(event) => set({ name: event.target.value })} autoComplete="organization" />}
              </ModalField>
              <ModalField label={d.person}>
                {(control) => <ModalInput {...control} value={values.person} onChange={(event) => set({ person: event.target.value })} autoComplete="name" />}
              </ModalField>
              <ModalField id={FIELD.email} label={d.email} error={errorOf(FIELD.email)}>
                {(control) => (
                  <ModalInput {...control} type="email" value={values.email} onChange={(event) => set({ email: event.target.value })} autoComplete="email" />
                )}
              </ModalField>
            </>
          ),
        },
        {
          id: 'contract',
          title: d.contract,
          description: s.contractDescription,
          children: (
            <>
              <ModalField label={c.plan} required>
                {(control) => (
                  <ModalSelect
                    {...control}
                    options={PLANS.map((plan) => ({ value: plan, label: PLAN_NAMES[plan] }))}
                    value={values.plan}
                    onValueChange={(plan) => {
                      if (isPlan(plan)) set({ plan });
                    }}
                  />
                )}
              </ModalField>
              <ModalField id={FIELD.seats} label={c.seats} required error={errorOf(FIELD.seats)}>
                {(control) => <ModalInput {...control} inputMode="numeric" value={values.seats} onChange={(event) => set({ seats: event.target.value })} />}
              </ModalField>
            </>
          ),
        },
        {
          id: 'notes',
          title: d.notes,
          description: s.notesDescription,
          children: (
            <ModalField label={d.notes}>{(control) => <ModalTextarea {...control} rows={4} value={values.notes} onChange={(event) => set({ notes: event.target.value })} />}</ModalField>
          ),
        },
      ]}
    />
  );
}

export function CustomerEditContent(): ReactNode {
  return <CustomerForm />;
}

export function CustomerNewContent(): ReactNode {
  return <CustomerForm create />;
}

const inRange = (time: string, range: DateRange | null): boolean => !range || (localDay(time) >= range.start && localDay(time) <= range.end);

/**
 * ダッシュボード（P-44）。「更新」は少し待って最終更新を今にし、期間を選ぶと「最近登録した顧客」がその期間だけになる
 * （誰もいなければ、出すものが無いときの文になる）。カードの並びは、この見本を開いている間だけ覚える。
 */
export function AnalyticsContent(): ReactNode {
  const { analytics: s } = useT().business.samples;
  const t = useDemoText('dashboardSample');
  const chart = useDemoText('chartRevenue');
  const day = useDay();
  const customers = useCustomers();
  const [range, setRange] = useState<DateRange | null>(null);
  const [layout, setLayout] = useState<DashboardLayout>({ order: [], hidden: [] });
  const [updatedAt, setUpdatedAt] = useState(() => minutesAgo(12));
  const [loading, setLoading] = useState(false);
  const recent = customers.filter((customer) => inRange(customer.created, range)).slice(0, 5);
  return (
    <DashboardPage
      title={s.title}
      description={s.description}
      range={range}
      onRangeChange={setRange}
      layout={layout}
      onLayoutChange={setLayout}
      updatedAt={updatedAt}
      loading={loading}
      onRefresh={async () => {
        setLoading(true);
        await wait(900);
        setUpdatedAt(new Date().toISOString());
        setLoading(false);
      }}
      stats={[
        {
          id: 'revenue',
          label: t.revenue,
          value: '¥1,240,000',
          delta: '+12%',
          trend: 'up',
          description: t.vsLastMonth,
          chart: <Sparkline label={fmt(s.trend, t.revenue)} type="area" data={[82, 88, 86, 95, 101, 99, 108, 112, 118, 124]} />,
        },
        {
          id: 'churn',
          label: t.churn,
          value: '2.1%',
          delta: '−0.4pt',
          trend: 'down',
          goodWhen: 'down',
          description: t.vsLastMonth,
          chart: <Sparkline label={fmt(s.trend, t.churn)} tone="success" data={[3.4, 3.1, 3.2, 2.9, 2.8, 2.6, 2.7, 2.5, 2.5, 2.1]} />,
        },
        {
          id: 'new',
          label: s.newCustomers,
          value: '38',
          delta: '+5',
          trend: 'up',
          description: t.vsLastMonth,
          chart: <Sparkline label={fmt(s.trend, s.newCustomers)} type="bar" data={[21, 24, 19, 27, 30, 26, 33, 31, 33, 38]} />,
        },
      ]}
      widgets={[
        { id: 'sales', title: chart.revenue, size: 'full', children: <ChartRevenue /> },
        {
          id: 'plans',
          title: s.plans,
          size: 'third',
          children: <BarList label={s.plans} data={PLANS.map((plan) => ({ label: PLAN_NAMES[plan], value: customers.filter((customer) => customer.plan === plan).length }))} />,
        },
        {
          id: 'recent',
          title: s.recent,
          size: 'third',
          actions: (
            <ButtonLink size="sm" variant="tertiary" href={preview('app-customers')}>
              {s.viewAll}
            </ButtonLink>
          ),
          empty: recent.length === 0 ? s.recentEmpty : undefined,
          children: (
            <DescriptionList
              items={recent.map((customer) => ({ key: customer.id, term: customer.name, details: <time dateTime={customer.created}>{day(customer.created)}</time> }))}
            />
          ),
        },
        {
          id: 'activity',
          title: t.activity,
          size: 'third',
          children: (
            <Timeline
              items={[
                { title: t.invited, time: '2026-10-23T09:12', timeLabel: t.invitedAt, tone: 'accent' },
                { title: t.exported, time: '2026-10-22T18:40', timeLabel: t.exportedAt, tone: 'success' },
                { title: t.failedSync, time: '2026-10-22T08:05', timeLabel: t.failedSyncAt, tone: 'error', description: t.failedSyncDetail },
              ]}
            />
          ),
        },
      ]}
    />
  );
}
