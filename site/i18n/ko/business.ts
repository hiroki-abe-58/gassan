import type ja from '../ja/business';

export default {
  lead: '레코드 목록·상세·생성과 편집, 그리고 대시보드. 업무용 앱에서 몇 번이고 다시 만들게 되는 “목록 → 상세 → 편집”과 첫 화면을, 앱 셸(P-12) 안에 두는 내용으로 준비했다. 데이터 가져오기·필터링·검증은 사용하는 쪽에 남겨 두고, 페이지는 조건을 넘기고, 흐름을 이어 가고, 상태를 읽어 주는 일만 맡는다.',
  list: {
    title: '레코드 목록',
    intro: '고객·주문·상품 같은 레코드의 목록. 필터링·정렬·페이지 나누기는 서버에서 한다. 페이지는 조건을 갖고 있지 않으며, `query`로 받고 바뀔 때마다 `onQueryChange`로 넘긴다. 검색어는 보냈을 때(Enter나 “검색”), 보기·필터·정렬은 골랐을 때 바뀌고, 바꾸면 1페이지로 돌아간다. 선택한 행은 조건이나 페이지를 바꾸면 선택이 풀린다(보이지 않는 행에는 작업을 적용하지 않는다). 아직 한 건도 없을 때는 `empty`에 넘긴 첫걸음을 보여 주고, 조건에 해당하는 것이 없을 뿐일 때는 표 안에 문장을 보여 준다.',
    code: `import { useState } from 'react';
import { Badge, Button, ButtonLink, EmptyState, ResourceListPage, type DataTableColumn, type ResourceQuery } from '@genelab/gassan';

import { useCustomers, type Customer } from './api'; // 조건을 받아 서버에서 한 페이지 분량을 읽는다

const COLUMNS: DataTableColumn<Customer>[] = [
  { key: 'name', header: '회사', cell: (row) => row.name, sortable: true },
  { key: 'plan', header: '요금제', cell: (row) => row.plan },
  { key: 'status', header: '상태', cell: (row) => <Badge tone={row.active ? 'success' : 'neutral'}>{row.active ? '활성' : '일시 중지'}</Badge> },
  { key: 'seats', header: '좌석', align: 'end', cell: (row) => row.seats, sortable: true },
];

export function Customers() {
  const [query, setQuery] = useState<ResourceQuery>({ text: '', view: 'all', filters: {}, sort: null, page: 1 });
  const { data, isLoading } = useCustomers(query);
  return (
    <ResourceListPage
      title="고객"
      label="고객 목록"
      actions={<ButtonLink href="/customers/new" variant="primary">고객 추가</ButtonLink>}
      query={query}
      onQueryChange={setQuery}
      rows={data?.rows ?? []}
      total={data?.total ?? 0}
      pageCount={data?.pageCount ?? 1}
      loading={isLoading}
      columns={COLUMNS}
      getRowId={(row) => row.id}
      views={[
        { value: 'all', label: '전체', count: data?.counts.all },
        { value: 'active', label: '활성', count: data?.counts.active },
      ]}
      searchLabel="회사 이름으로 검색"
      filters={[
        { key: 'plan', label: '요금제', options: [{ value: 'pro', label: 'Pro' }, { value: 'free', label: 'Free' }] },
        { key: 'created', label: '등록일', kind: 'dateRange' },
      ]}
      selectable
      bulkActions={(ids) => <Button size="sm" onAction={() => exportCustomers(ids)}>내보내기</Button>}
      // 같은 이름의 버튼이 행마다 놓이므로, 어느 행의 버튼인지를 이름에 넣는다
      rowActions={(row) => <ButtonLink size="sm" variant="tertiary" href={\`/customers/\${row.id}\`} aria-label={\`\${row.name} 열기\`}>열기</ButtonLink>}
      empty={<EmptyState title="아직 고객이 없습니다" description="첫 고객을 등록해 보세요." actions={<ButtonLink href="/customers/new" variant="primary">고객 추가</ButtonLink>} />}
    />
  );
}`,
  },
  detail: {
    title: '레코드 상세',
    intro: '레코드의 이름을 페이지 제목으로 삼고, 구역(제목이 있는 면)을 쌓는다. 구역에는 이름과 값의 목록(`items`)이나 표·글(`children`)을 싣는다. 담당이나 태그 같은 부가 정보는 `aside`에 넘기면, 넓은 컨테이너에서는 오른쪽 열에 놓이고 좁은 컨테이너에서는 구역 아래로 내려간다. “삭제”는 주요 작업보다 눈에 덜 띄게 두고, 레코드의 이름을 넣은 문장으로 확인한 뒤에 `onDelete`를 호출한다. 실패했다는 문장을 돌려주면 창 안에 보여 주고 창을 닫지 않는다. 불러오는 동안에는 `loading`을 넘긴다(구역의 제목은 남고, 내용만 스켈레톤으로 바뀐다).',
    code: `import { Badge, ButtonLink, ResourceDetailPage } from '@genelab/gassan';

export function CustomerDetail({ customer, history }: { customer: Customer; history: HistoryItem[] }) {
  return (
    <ResourceDetailPage
      name={customer.name}
      breadcrumbs={[{ label: '고객', href: '/customers' }, { label: customer.name }]}
      status={<Badge tone="success">활성</Badge>}
      meta={\`등록일 \${customer.createdAt}\`}
      actions={<ButtonLink href={\`/customers/\${customer.id}/edit\`} variant="primary">편집</ButtonLink>}
      sections={[
        { id: 'contract', title: '계약', items: [{ term: '요금제', details: customer.plan }, { term: '좌석', details: customer.seats }] },
        { id: 'notes', title: '메모', children: <p>{customer.notes}</p> },
      ]}
      aside={[{ id: 'owner', title: '담당', items: [{ term: '영업', details: customer.owner }] }]}
      activity={history.map((item) => ({ title: item.text, time: item.at }))}
      onDelete={async () => {
        const response = await fetch(\`/api/customers/\${customer.id}\`, { method: 'DELETE' });
        if (!response.ok) return { error: '청구 건이 남아 있어 삭제할 수 없습니다' };
      }}
      onDeleted={() => router.push('/customers')}
    />
  );
}`,
  },
  form: {
    title: '레코드 생성과 편집',
    intro: '입력값과 검증은 사용하는 쪽이 맡고, 페이지는 흐름을 맡는다. 바뀐 곳이 있는지(`dirty`)와 고칠 곳(`errors`)을 넘기면, 저장 바가 “저장하지 않은 변경 사항이 있습니다”라고 알리고, 제출한 뒤에 고칠 곳이 있으면 요약을 보여 주고 포커스를 옮긴다. 바는 화면 아래쪽에 붙어 있으므로, 긴 폼에서도 저장 버튼에 손이 닿는다. 바뀐 곳이 있는 동안에는 페이지를 떠나기(닫기·새로 고침) 전에 브라우저가 확인한다. 앱 안에서의 이동은 사용 중인 라우터의 기능으로 막는다.',
    code: `import { useState } from 'react';
import { ButtonLink, ModalField, ModalInput, ResourceFormPage } from '@genelab/gassan';

export function CustomerEdit({ customer }: { customer: Customer }) {
  const [saved, setSaved] = useState(customer);
  const [values, setValues] = useState(customer);
  const [errors, setErrors] = useState<(readonly [string, string])[]>([]);
  return (
    <ResourceFormPage
      title="고객 편집"
      dirty={JSON.stringify(values) !== JSON.stringify(saved)}
      errors={errors}
      onSubmit={async () => {
        // 고칠 곳은 [입력란의 id, 문장]. 있으면 다시 넘기고 여기서 끝낸다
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
      actions={<ButtonLink href={\`/customers/\${customer.id}\`} variant="tertiary">취소</ButtonLink>}
      sections={[
        {
          id: 'basic',
          title: '기본 정보',
          description: '청구서에 표시되는 이름과 연락처입니다.',
          children: (
            <ModalField id="customer-name" label="회사 이름" required error={errors.find(([id]) => id === 'customer-name')?.[1]}>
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
    title: '대시보드',
    intro: '주요 수치와 카드 그리드. 카드는 너비(`size`. 3분의 1·절반·한 줄)를 가지며, 좁은 컨테이너에서는 한 열로 쌓인다. 카드마다 불러오는 중(`loading`)·불러오지 못함(`error`와 `onRetry`)·보여 줄 것이 없음(`empty`)을 넘길 수 있으므로, 카드 한 장이 실패해도 페이지 전체가 멈추지 않는다. `layout`과 `onLayoutChange`를 넘기면 “표시 설정”이 나타나, 카드를 표시할지와 그 순서를 사용자가 정할 수 있다. 순서는 사용하는 쪽에서 저장한다(순서에 없는 카드는 넘긴 순서대로 뒤에 덧붙이므로, 나중에 카드를 늘려도 저장해 둔 순서는 깨지지 않는다).',
    code: `import { useState } from 'react';
import { DashboardPage, LineChart, Sparkline, type DashboardLayout } from '@genelab/gassan';

export function Dashboard() {
  const [range, setRange] = useState<DateRange | null>(null);
  // 순서는 사용자별로 저장한다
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
        { id: 'revenue', label: '이번 달 매출', value: '¥1,240,000', delta: '+12%', trend: 'up', description: '전월 대비', chart: <Sparkline label="매출 추이" data={sales.trend} /> },
        { id: 'churn', label: '해지율', value: '2.1%', delta: '−0.4pt', trend: 'down', goodWhen: 'down', description: '전월 대비' },
      ]}
      widgets={[
        {
          id: 'sales',
          title: '매출 추이',
          size: 'full',
          loading: sales.isLoading,
          error: sales.isError,
          onRetry: () => sales.refetch(),
          children: <LineChart label="월별 매출" data={sales.data} x="month" series={[{ key: 'revenue', label: '매출' }]} />,
        },
        { id: 'orders', title: '새 주문', empty: orders.length === 0, children: <OrderTable orders={orders} /> },
      ]}
    />
  );
}`,
  },
  samples: {
    nav: { customers: '고객', analytics: '분석', sales: '영업' },
    customers: {
      title: '고객',
      description: '계약 중인 회사의 목록입니다.',
      label: '고객 목록',
      add: '고객 추가',
      search: '회사 이름·담당으로 검색',
      company: '회사',
      plan: '요금제',
      owner: '담당',
      seats: '좌석',
      status: '상태',
      created: '등록일',
      open: '열기',
      openFor: '{0} 열기',
      export: '{0}건 내보내기',
      exported: '내보내기를 시작했습니다',
      views: { all: '전체', active: '활성', trial: '체험 중', paused: '일시 중지' },
      emptyVariant: '아직 한 건도 없을 때',
      emptyTitle: '아직 고객이 없습니다',
      emptyDescription: '첫 고객을 등록하면 여기에 표시됩니다.',
      names: ['한빛상회', '청솔공업', '북두운수', '벚꽃약국', '항만서비스', '푸른건설', '새벽디자인', '은하소프트', '새싹푸드', '아침전기', '자작나무출판', '한라관광'],
    },
    customer: {
      meta: '등록일 {0}',
      edit: '편집',
      contract: '계약',
      renewal: '다음 갱신일',
      billing: '청구처',
      billingValue: '청구서(월말 마감·익월 말 결제)',
      contact: '연락처',
      person: '담당자',
      personValue: '윤재현',
      email: '이메일 주소',
      notes: '메모',
      notesValue: '청구서는 월말에 모아서 보낸다. 다음 회계연도에 좌석을 늘리는 건으로 상담 요청 있음.',
      team: '담당',
      sales: '영업',
      support: '지원',
      tags: '태그',
      tagValues: ['소매', '간토', '연간 계약'],
      deleted: '{0} 항목을 삭제했습니다(견본)',
      activity: {
        plan: '요금제를 Pro로 변경',
        seats: '좌석을 12석으로 늘림',
        invoice: '10월 청구서 발송',
        created: '고객 등록',
      },
    },
    form: {
      title: '고객 편집',
      description: '변경한 내용은 저장하기 전까지 반영되지 않습니다.',
      basic: '기본 정보',
      basicDescription: '청구서에 표시되는 이름과 연락처입니다.',
      contractDescription: '요금제와 좌석 수를 바꾸면 다음 청구부터 반영됩니다.',
      notesDescription: '사내에서만 보는 메모입니다. 고객에게는 보이지 않습니다.',
      cancel: '취소',
      companyRequired: '회사 이름을 입력해 주세요',
      emailInvalid: '이메일 주소의 형식을 확인해 주세요',
      seatsInvalid: '좌석은 1 이상의 숫자로 입력해 주세요',
    },
    analytics: {
      title: '분석',
      description: '매출과 고객의 동향입니다.',
      newCustomers: '신규 고객',
      trend: '{0} 추이',
      plans: '요금제별 고객',
      recent: '최근 등록한 고객',
      recentEmpty: '이 기간에 등록한 고객이 없습니다',
      viewAll: '모두 보기',
    },
  },
  a11yCaption: '레코드 목록·상세·생성과 편집, 대시보드 템플릿의 동작',
} satisfies typeof ja;
