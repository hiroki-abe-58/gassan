import type ja from '../ja/business';

export default {
  lead: '紀錄的清單、詳細資料、建立與編輯，以及儀表板。這是商務應用程式中一再被重做的「清單 → 詳細資料 → 編輯」與入口畫面，做成了可以放進應用程式外框（P-12）中的內容。資料的取得、篩選與驗證留給應用程式自行處理，頁面只負責傳出條件、維持流程、朗讀狀態。',
  list: {
    title: '紀錄清單',
    intro: '客戶、訂單、商品這類紀錄的清單。篩選、排序與分頁都在伺服器端進行。頁面本身不保存條件，而是透過 `query` 接收，每次變更時透過 `onQueryChange` 傳出。搜尋字詞在送出時（按 Enter 或「搜尋」）生效，檢視、篩選與排序在選擇時生效；一有變更就回到第 1 頁。變更條件或換頁後，已選取的列會取消選取（不對看不到的列執行操作）。連一筆紀錄都還沒有時，顯示傳給 `empty` 的第一步；只是沒有符合條件的紀錄時，在表格中顯示一段文字。',
    code: `import { useState } from 'react';
import { Badge, Button, ButtonLink, EmptyState, ResourceListPage, type DataTableColumn, type ResourceQuery } from '@genelab/gassan';

import { useCustomers, type Customer } from './api'; // 依條件從伺服器讀取一頁的資料

const COLUMNS: DataTableColumn<Customer>[] = [
  { key: 'name', header: '公司', cell: (row) => row.name, sortable: true },
  { key: 'plan', header: '方案', cell: (row) => row.plan },
  { key: 'status', header: '狀態', cell: (row) => <Badge tone={row.active ? 'success' : 'neutral'}>{row.active ? '啟用中' : '已暫停'}</Badge> },
  { key: 'seats', header: '席次', align: 'end', cell: (row) => row.seats, sortable: true },
];

export function Customers() {
  const [query, setQuery] = useState<ResourceQuery>({ text: '', view: 'all', filters: {}, sort: null, page: 1 });
  const { data, isLoading } = useCustomers(query);
  return (
    <ResourceListPage
      title="客戶"
      label="客戶清單"
      actions={<ButtonLink href="/customers/new" variant="primary">新增客戶</ButtonLink>}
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
        { value: 'active', label: '啟用中', count: data?.counts.active },
      ]}
      searchLabel="依公司名稱搜尋"
      filters={[
        { key: 'plan', label: '方案', options: [{ value: 'pro', label: 'Pro' }, { value: 'free', label: 'Free' }] },
        { key: 'created', label: '新增日期', kind: 'dateRange' },
      ]}
      selectable
      bulkActions={(ids) => <Button size="sm" onAction={() => exportCustomers(ids)}>匯出</Button>}
      // 每一列都有同名的按鈕，所以在名稱中寫明是哪一列的
      rowActions={(row) => <ButtonLink size="sm" variant="tertiary" href={\`/customers/\${row.id}\`} aria-label={\`開啟 \${row.name}\`}>開啟</ButtonLink>}
      empty={<EmptyState title="還沒有客戶" description="來新增第一位客戶吧。" actions={<ButtonLink href="/customers/new" variant="primary">新增客戶</ButtonLink>} />}
    />
  );
}`,
  },
  detail: {
    title: '紀錄詳細資料',
    intro: '把紀錄的名稱當作頁面標題，下方依序疊放區塊（帶有標題的區域）。區塊中可以放名稱與值的清單（`items`），也可以放表格或文字（`children`）。負責人、標籤這類補充資訊傳給 `aside` 後，容器較寬時顯示在右側一欄，容器較窄時排到區塊下方。「刪除」顯示得比主要操作低調，先以帶有紀錄名稱的文字確認，再呼叫 `onDelete`。回傳失敗的訊息時，會顯示在視窗中，並且不關閉視窗。載入期間傳入 `loading`（區塊的標題保留，只有內容顯示為骨架屏）。',
    code: `import { Badge, ButtonLink, ResourceDetailPage } from '@genelab/gassan';

export function CustomerDetail({ customer, history }: { customer: Customer; history: HistoryItem[] }) {
  return (
    <ResourceDetailPage
      name={customer.name}
      breadcrumbs={[{ label: '客戶', href: '/customers' }, { label: customer.name }]}
      status={<Badge tone="success">啟用中</Badge>}
      meta={\`新增於 \${customer.createdAt}\`}
      actions={<ButtonLink href={\`/customers/\${customer.id}/edit\`} variant="primary">編輯</ButtonLink>}
      sections={[
        { id: 'contract', title: '合約', items: [{ term: '方案', details: customer.plan }, { term: '席次', details: customer.seats }] },
        { id: 'notes', title: '備註', children: <p>{customer.notes}</p> },
      ]}
      aside={[{ id: 'owner', title: '負責人', items: [{ term: '業務', details: customer.owner }] }]}
      activity={history.map((item) => ({ title: item.text, time: item.at }))}
      onDelete={async () => {
        const response = await fetch(\`/api/customers/\${customer.id}\`, { method: 'DELETE' });
        if (!response.ok) return { error: '還有未結清的帳款，無法刪除' };
      }}
      onDeleted={() => router.push('/customers')}
    />
  );
}`,
  },
  form: {
    title: '紀錄的建立與編輯',
    intro: '輸入的值與驗證由應用程式負責，頁面負責流程。傳入是否有變更（`dirty`）與需要修正的地方（`errors`）後，儲存列會提示「有尚未儲存的變更」；送出後如果有需要修正的地方，會顯示摘要並把焦點移過去。儲存列固定在畫面底部，表單再長也隨時按得到儲存按鈕。有變更期間，離開頁面（關閉或重新載入）之前瀏覽器會先確認。應用程式內的頁面切換，要用所使用的路由機制來攔截。',
    code: `import { useState } from 'react';
import { ButtonLink, ModalField, ModalInput, ResourceFormPage } from '@genelab/gassan';

export function CustomerEdit({ customer }: { customer: Customer }) {
  const [saved, setSaved] = useState(customer);
  const [values, setValues] = useState(customer);
  const [errors, setErrors] = useState<(readonly [string, string])[]>([]);
  return (
    <ResourceFormPage
      title="編輯客戶"
      dirty={JSON.stringify(values) !== JSON.stringify(saved)}
      errors={errors}
      onSubmit={async () => {
        // 需要修正的地方是 [欄位的 id, 文字]。如果有，就重新傳入，並在這裡結束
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
          title: '基本資訊',
          description: '顯示在發票上的名稱與聯絡方式。',
          children: (
            <ModalField id="customer-name" label="公司名稱" required error={errors.find(([id]) => id === 'customer-name')?.[1]}>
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
    title: '儀表板',
    intro: '主要數據，以及卡片格線。卡片有寬度（`size`：三分之一、一半、整列），容器較窄時疊成一欄。每張卡片都可以分別傳入載入中（`loading`）、載入失敗（`error` 與 `onRetry`）、沒有可顯示的內容（`empty`），所以一張卡片失敗不會卡住整個頁面。傳入 `layout` 與 `onLayoutChange` 後會出現「調整顯示」，由使用者自行決定要顯示哪些卡片以及它們的順序。順序由應用程式儲存（順序中沒有的卡片會依傳入的順序加在後面，所以之後再增加卡片，也不會破壞已儲存的順序）。',
    code: `import { useState } from 'react';
import { DashboardPage, LineChart, Sparkline, type DashboardLayout } from '@genelab/gassan';

export function Dashboard() {
  const [range, setRange] = useState<DateRange | null>(null);
  // 順序依使用者分別儲存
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
        { id: 'revenue', label: '本月營收', value: '¥1,240,000', delta: '+12%', trend: 'up', description: '較上月', chart: <Sparkline label="營收走勢" data={sales.trend} /> },
        { id: 'churn', label: '流失率', value: '2.1%', delta: '−0.4pt', trend: 'down', goodWhen: 'down', description: '較上月' },
      ]}
      widgets={[
        {
          id: 'sales',
          title: '營收走勢',
          size: 'full',
          loading: sales.isLoading,
          error: sales.isError,
          onRetry: () => sales.refetch(),
          children: <LineChart label="每月營收" data={sales.data} x="month" series={[{ key: 'revenue', label: '營收' }]} />,
        },
        { id: 'orders', title: '新訂單', empty: orders.length === 0, children: <OrderTable orders={orders} /> },
      ]}
    />
  );
}`,
  },
  samples: {
    nav: { customers: '客戶', analytics: '分析', sales: '業務' },
    customers: {
      title: '客戶',
      description: '已簽約公司的清單。',
      label: '客戶清單',
      add: '新增客戶',
      search: '依公司名稱或負責人搜尋',
      company: '公司',
      plan: '方案',
      owner: '負責人',
      seats: '席次',
      status: '狀態',
      created: '新增日期',
      open: '開啟',
      openFor: '開啟 {0}',
      export: '匯出 {0} 筆',
      exported: '已開始匯出',
      views: { all: '全部', active: '啟用中', trial: '試用中', paused: '已暫停' },
      emptyVariant: '連一筆都還沒有時',
      emptyTitle: '還沒有客戶',
      emptyDescription: '新增第一位客戶後，會顯示在這裡。',
      names: ['吳記商行', '青山工業', '北斗貨運', '百草藥局', '港灣服務', '綠野營造', '晨曦設計', '銀河軟體', '新芽食品', '旭日電機', '白鷺出版', '千禧旅行社'],
    },
    customer: {
      meta: '新增於 {0}',
      edit: '編輯',
      contract: '合約',
      renewal: '下次續約日',
      billing: '帳單資訊',
      billingValue: '發票（月底結帳，次月底付款）',
      contact: '聯絡方式',
      person: '聯絡人',
      personValue: '吳俊傑',
      email: '電子郵件地址',
      notes: '備註',
      notesValue: '發票在月底統一寄送。對方有意在下個會計年度增加席次，正在洽談。',
      team: '負責人',
      sales: '業務',
      support: '支援',
      tags: '標籤',
      tagValues: ['零售', '關東', '年約'],
      deleted: '已刪除 {0}（範例）',
      activity: {
        plan: '將方案變更為 Pro',
        seats: '將席次增加到 12 個',
        invoice: '寄出 10 月的發票',
        created: '新增客戶',
      },
    },
    form: {
      title: '編輯客戶',
      description: '變更的內容在儲存之前不會生效。',
      basic: '基本資訊',
      basicDescription: '顯示在發票上的名稱與聯絡方式。',
      contractDescription: '變更方案與席次數量後，會從下次帳單開始生效。',
      notesDescription: '僅供內部查看的備註，客戶看不到。',
      cancel: '取消',
      companyRequired: '請輸入公司名稱',
      emailInvalid: '請確認電子郵件地址的格式',
      seatsInvalid: '席次請輸入 1 以上的數字',
    },
    analytics: {
      title: '分析',
      description: '營收與客戶的動態。',
      newCustomers: '新客戶',
      trend: '{0}走勢',
      plans: '各方案的客戶',
      recent: '最近新增的客戶',
      recentEmpty: '這段期間沒有新增的客戶',
      viewAll: '查看全部',
    },
  },
  a11yCaption: '紀錄清單、詳細資料、建立與編輯以及儀表板範本的行為',
} satisfies typeof ja;
