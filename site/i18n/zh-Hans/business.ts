import type ja from '../ja/business';

export default {
  lead: '记录的列表、详情、创建与编辑，以及仪表盘。这是业务应用里被一再重做的“列表 → 详情 → 编辑”和入口界面，做成了可以放进应用外框（P-12）中的内容。数据的获取、筛选和校验留给应用自己处理，页面只负责传出条件、维持流程、播报状态。',
  list: {
    title: '记录列表',
    intro: '客户、订单、商品这类记录的列表。筛选、排序和分页都在服务器端进行。页面本身不保存条件，而是通过 `query` 接收，每次变化时通过 `onQueryChange` 传出。搜索词在提交时（按 Enter 或“搜索”）生效，视图、筛选和排序在选择时生效；一有变化就回到第 1 页。更改条件或翻页后，已选中的行会取消选中（不对看不见的行执行操作）。一条记录都还没有时，显示传给 `empty` 的第一步；只是没有符合条件的记录时，在表格中显示一段文字。',
    code: `import { useState } from 'react';
import { Badge, Button, ButtonLink, EmptyState, ResourceListPage, type DataTableColumn, type ResourceQuery } from '@genelab/gassan';

import { useCustomers, type Customer } from './api'; // 根据条件，从服务器读取一页的数据

const COLUMNS: DataTableColumn<Customer>[] = [
  { key: 'name', header: '公司', cell: (row) => row.name, sortable: true },
  { key: 'plan', header: '套餐', cell: (row) => row.plan },
  { key: 'status', header: '状态', cell: (row) => <Badge tone={row.active ? 'success' : 'neutral'}>{row.active ? '正常' : '已暂停'}</Badge> },
  { key: 'seats', header: '席位', align: 'end', cell: (row) => row.seats, sortable: true },
];

export function Customers() {
  const [query, setQuery] = useState<ResourceQuery>({ text: '', view: 'all', filters: {}, sort: null, page: 1 });
  const { data, isLoading } = useCustomers(query);
  return (
    <ResourceListPage
      title="客户"
      label="客户列表"
      actions={<ButtonLink href="/customers/new" variant="primary">添加客户</ButtonLink>}
      query={query}
      onQueryChange={setQuery}
      rows={data?.rows ?? []}
      total={data?.total ?? 0}
      pageCount={data?.pageCount ?? 1}
      loading={isLoading}
      columns={COLUMNS}
      getRowId={(row) => row.id}
      views={[
        { value: 'all', label: '全部', count: data?.counts.all },
        { value: 'active', label: '正常', count: data?.counts.active },
      ]}
      searchLabel="按公司名称搜索"
      filters={[
        { key: 'plan', label: '套餐', options: [{ value: 'pro', label: 'Pro' }, { value: 'free', label: 'Free' }] },
        { key: 'created', label: '添加日期', kind: 'dateRange' },
      ]}
      selectable
      bulkActions={(ids) => <Button size="sm" onAction={() => exportCustomers(ids)}>导出</Button>}
      // 每一行都有同名的按钮，所以在名称中写明是哪一行的
      rowActions={(row) => <ButtonLink size="sm" variant="tertiary" href={\`/customers/\${row.id}\`} aria-label={\`打开 \${row.name}\`}>打开</ButtonLink>}
      empty={<EmptyState title="还没有客户" description="来添加第一位客户吧。" actions={<ButtonLink href="/customers/new" variant="primary">添加客户</ButtonLink>} />}
    />
  );
}`,
  },
  detail: {
    title: '记录详情',
    intro: '把记录的名称作为页面标题，下面依次叠放区块（带标题的区域）。区块中可以放名称与值的列表（`items`），也可以放表格或文字（`children`）。负责人、标签这类补充信息传给 `aside` 后，容器较宽时显示在右侧一栏，容器较窄时排到区块下方。“删除”显示得比主要操作低调，先用带有记录名称的文字确认，再调用 `onDelete`。返回失败的文字时，会显示在窗口中，并且不关闭窗口。加载期间传入 `loading`（区块的标题保留，只有内容显示为骨架屏）。',
    code: `import { Badge, ButtonLink, ResourceDetailPage } from '@genelab/gassan';

export function CustomerDetail({ customer, history }: { customer: Customer; history: HistoryItem[] }) {
  return (
    <ResourceDetailPage
      name={customer.name}
      breadcrumbs={[{ label: '客户', href: '/customers' }, { label: customer.name }]}
      status={<Badge tone="success">正常</Badge>}
      meta={\`添加于 \${customer.createdAt}\`}
      actions={<ButtonLink href={\`/customers/\${customer.id}/edit\`} variant="primary">编辑</ButtonLink>}
      sections={[
        { id: 'contract', title: '合同', items: [{ term: '套餐', details: customer.plan }, { term: '席位', details: customer.seats }] },
        { id: 'notes', title: '备注', children: <p>{customer.notes}</p> },
      ]}
      aside={[{ id: 'owner', title: '负责人', items: [{ term: '销售', details: customer.owner }] }]}
      activity={history.map((item) => ({ title: item.text, time: item.at }))}
      onDelete={async () => {
        const response = await fetch(\`/api/customers/\${customer.id}\`, { method: 'DELETE' });
        if (!response.ok) return { error: '还有未结清的账单，无法删除' };
      }}
      onDeleted={() => router.push('/customers')}
    />
  );
}`,
  },
  form: {
    title: '记录的创建与编辑',
    intro: '输入的值和校验由应用负责，页面负责流程。传入是否有改动（`dirty`）和需要修改的地方（`errors`）后，保存栏会提示“有未保存的更改”；提交后如果有需要修改的地方，会显示汇总并把焦点移过去。保存栏固定在画面底部，表单再长也随时够得到保存按钮。有改动期间，离开页面（关闭或重新加载）之前浏览器会先确认。应用内的跳转，要用所使用的路由的机制来拦截。',
    code: `import { useState } from 'react';
import { ButtonLink, ModalField, ModalInput, ResourceFormPage } from '@genelab/gassan';

export function CustomerEdit({ customer }: { customer: Customer }) {
  const [saved, setSaved] = useState(customer);
  const [values, setValues] = useState(customer);
  const [errors, setErrors] = useState<(readonly [string, string])[]>([]);
  return (
    <ResourceFormPage
      title="编辑客户"
      dirty={JSON.stringify(values) !== JSON.stringify(saved)}
      errors={errors}
      onSubmit={async () => {
        // 需要修改的地方是 [输入框的 id, 文字]。如果有，就重新传入，并在这里结束
        const found = validate(values);
        setErrors(found);
        if (found.length > 0) return;
        const response = await fetch(\`/api/customers/\${customer.id}\`, { method: 'PUT', body: JSON.stringify(values) });
        if (!response.ok) return { error: true };
        setSaved(values);
      }}
      onDiscard={() => {
        setValues(saved);
        setErrors([]);
      }}
      actions={<ButtonLink href={\`/customers/\${customer.id}\`} variant="tertiary">取消</ButtonLink>}
      sections={[
        {
          id: 'basic',
          title: '基本信息',
          description: '显示在发票上的名称和联系方式。',
          children: (
            <ModalField id="customer-name" label="公司名称" required error={errors.find(([id]) => id === 'customer-name')?.[1]}>
              {(control) => <ModalInput {...control} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} />}
            </ModalField>
          ),
        },
      ]}
    />
  );
}`,
  },
  dashboard: {
    title: '仪表盘',
    intro: '主要数据，以及卡片网格。卡片有宽度（`size`：三分之一、一半、整行），容器较窄时叠成一列。每张卡片都可以分别传入加载中（`loading`）、加载失败（`error` 和 `onRetry`）、没有可显示的内容（`empty`），所以一张卡片失败不会卡住整个页面。传入 `layout` 和 `onLayoutChange` 后会出现“调整显示”，由用户自己决定显示哪些卡片以及它们的顺序。顺序由应用保存（顺序中没有的卡片会按传入的顺序追加在后面，所以之后再增加卡片，也不会破坏已保存的顺序）。',
    code: `import { useState } from 'react';
import { DashboardPage, LineChart, Sparkline, type DashboardLayout } from '@genelab/gassan';

export function Dashboard() {
  const [range, setRange] = useState<DateRange | null>(null);
  // 顺序按用户分别保存
  const [layout, setLayout] = useStoredLayout();
  const sales = useSales(range);
  return (
    <DashboardPage
      range={range}
      onRangeChange={setRange}
      layout={layout}
      onLayoutChange={setLayout}
      updatedAt={sales.updatedAt}
      onRefresh={() => sales.refetch()}
      stats={[
        { id: 'revenue', label: '本月销售额', value: '¥1,240,000', delta: '+12%', trend: 'up', description: '较上月', chart: <Sparkline label="销售额走势" data={sales.trend} /> },
        { id: 'churn', label: '流失率', value: '2.1%', delta: '−0.4pt', trend: 'down', goodWhen: 'down', description: '较上月' },
      ]}
      widgets={[
        {
          id: 'sales',
          title: '销售额走势',
          size: 'full',
          loading: sales.isLoading,
          error: sales.isError,
          onRetry: () => sales.refetch(),
          children: <LineChart label="每月销售额" data={sales.data} x="month" series={[{ key: 'revenue', label: '销售额' }]} />,
        },
        { id: 'orders', title: '新订单', empty: orders.length === 0, children: <OrderTable orders={orders} /> },
      ]}
    />
  );
}`,
  },
  samples: {
    nav: { customers: '客户', analytics: '分析', sales: '销售' },
    customers: {
      title: '客户',
      description: '已签约公司的列表。',
      label: '客户列表',
      add: '添加客户',
      search: '按公司名称或负责人搜索',
      company: '公司',
      plan: '套餐',
      owner: '负责人',
      seats: '席位',
      status: '状态',
      created: '添加日期',
      open: '打开',
      openFor: '打开 {0}',
      export: '导出 {0} 条',
      exported: '已开始导出',
      views: { all: '全部', active: '正常', trial: '试用中', paused: '已暂停' },
      emptyVariant: '一条都还没有时',
      emptyTitle: '还没有客户',
      emptyDescription: '添加第一位客户后，会显示在这里。',
      names: ['周记商行', '青山工业', '北斗运输', '百草药房', '港湾服务', '绿野建设', '晨曦设计', '银河软件', '新叶食品', '旭日电机', '白鹭出版', '千禧旅游'],
    },
    customer: {
      meta: '添加于 {0}',
      edit: '编辑',
      contract: '合同',
      renewal: '下次续订日',
      billing: '账单信息',
      billingValue: '发票（月底结算，次月底付款）',
      contact: '联系方式',
      person: '联系人',
      personValue: '周建国',
      email: '邮箱地址',
      notes: '备注',
      notesValue: '发票在月底统一发送。对方有意在下一财年增加席位，正在商谈。',
      team: '负责人',
      sales: '销售',
      support: '支持',
      tags: '标签',
      tagValues: ['零售', '关东', '年度合同'],
      deleted: '已删除 {0}（示例）',
      activity: {
        plan: '将套餐更改为 Pro',
        seats: '将席位增加到 12 个',
        invoice: '发送 10 月的发票',
        created: '添加客户',
      },
    },
    form: {
      title: '编辑客户',
      description: '更改的内容在保存之前不会生效。',
      basic: '基本信息',
      basicDescription: '显示在发票上的名称和联系方式。',
      contractDescription: '更改套餐和席位数后，将从下次账单开始生效。',
      notesDescription: '仅供内部查看的备注，客户看不到。',
      cancel: '取消',
      companyRequired: '请输入公司名称',
      emailInvalid: '请检查邮箱地址的格式',
      seatsInvalid: '席位请输入不小于 1 的数字',
    },
    analytics: {
      title: '分析',
      description: '销售额与客户的动态。',
      newCustomers: '新客户',
      trend: '{0}走势',
      plans: '各套餐的客户',
      recent: '最近添加的客户',
      recentEmpty: '这段时间没有新添加的客户',
      viewAll: '查看全部',
    },
  },
  a11yCaption: '记录列表、详情、创建与编辑以及仪表盘模板的行为',
} satisfies typeof ja;
