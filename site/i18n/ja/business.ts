export default {
  lead: '記録の一覧・詳細・作成と編集、そしてダッシュボード。業務アプリで何度も作り直される「一覧 → 詳細 → 編集」と入口の画面を、アプリの枠（P-12）の中に置く中身として用意した。データの取得・絞り込み・検証は利用側に残し、ページは条件を渡す・流れを保つ・状態を読み上げる、だけを受け持つ。',
  list: {
    title: '記録の一覧',
    intro: '顧客・注文・商品のような記録の一覧。絞り込み・並べ替え・ページ分けはサーバーで行う。ページは条件を持たず、`query` で受け取り、変わるたびに `onQueryChange` で渡す。探す言葉は送ったとき（Enter か「検索」）に、見方・絞り込み・並べ替えは選んだときに変わり、変えると 1 ページ目に戻る。選んだ行は、条件やページを変えると外れる（見えていない行に操作を掛けない）。まだ 1 件も無いときは `empty` に渡した最初の一歩を、条件に合わないだけのときは表の中に文を出す。',
    code: `import { useState } from 'react';
import { Badge, Button, ButtonLink, EmptyState, ResourceListPage, type DataTableColumn, type ResourceQuery } from '@genelab/gassan';

import { useCustomers, type Customer } from './api'; // 条件を受けて、サーバーから 1 ページ分を読む

const COLUMNS: DataTableColumn<Customer>[] = [
  { key: 'name', header: '会社', cell: (row) => row.name, sortable: true },
  { key: 'plan', header: 'プラン', cell: (row) => row.plan },
  { key: 'status', header: '状態', cell: (row) => <Badge tone={row.active ? 'success' : 'neutral'}>{row.active ? '有効' : '停止中'}</Badge> },
  { key: 'seats', header: '席', align: 'end', cell: (row) => row.seats, sortable: true },
];

export function Customers() {
  const [query, setQuery] = useState<ResourceQuery>({ text: '', view: 'all', filters: {}, sort: null, page: 1 });
  const { data, isLoading } = useCustomers(query);
  return (
    <ResourceListPage
      title="顧客"
      label="顧客の一覧"
      actions={<ButtonLink href="/customers/new" variant="primary">顧客を追加</ButtonLink>}
      query={query}
      onQueryChange={setQuery}
      rows={data?.rows ?? []}
      total={data?.total ?? 0}
      pageCount={data?.pageCount ?? 1}
      loading={isLoading}
      columns={COLUMNS}
      getRowId={(row) => row.id}
      views={[
        { value: 'all', label: 'すべて', count: data?.counts.all },
        { value: 'active', label: '有効', count: data?.counts.active },
      ]}
      searchLabel="会社の名前で探す"
      filters={[
        { key: 'plan', label: 'プラン', options: [{ value: 'pro', label: 'Pro' }, { value: 'free', label: 'Free' }] },
        { key: 'created', label: '登録日', kind: 'dateRange' },
      ]}
      selectable
      bulkActions={(ids) => <Button size="sm" onAction={() => exportCustomers(ids)}>書き出す</Button>}
      // 同じ名前のボタンが行ごとに並ぶので、どの行のものかを名前に入れる
      rowActions={(row) => <ButtonLink size="sm" variant="tertiary" href={\`/customers/\${row.id}\`} aria-label={\`\${row.name} を開く\`}>開く</ButtonLink>}
      empty={<EmptyState title="まだ顧客がいません" description="最初の顧客を登録しましょう。" actions={<ButtonLink href="/customers/new" variant="primary">顧客を追加</ButtonLink>} />}
    />
  );
}`,
  },
  detail: {
    title: '記録の詳細',
    intro: '記録の名前をページの見出しにして、節（見出しのある面）を積む。節には名前と値の並び（`items`）や、表・文（`children`）を載せる。担当やタグのような補足は `aside` に渡すと、広い器では右の柱に、狭い器では節の下に回る。「削除」は主な操作より控えめに出し、記録の名前を入れた文で確かめてから `onDelete` を呼ぶ。失敗の文を返すと窓の中に出して閉じない。読み込んでいる間は `loading` を渡す（節の見出しは残り、中身だけが骨組みになる）。',
    code: `import { Badge, ButtonLink, ResourceDetailPage } from '@genelab/gassan';

export function CustomerDetail({ customer, history }: { customer: Customer; history: HistoryItem[] }) {
  return (
    <ResourceDetailPage
      name={customer.name}
      breadcrumbs={[{ label: '顧客', href: '/customers' }, { label: customer.name }]}
      status={<Badge tone="success">有効</Badge>}
      meta={\`登録 \${customer.createdAt}\`}
      actions={<ButtonLink href={\`/customers/\${customer.id}/edit\`} variant="primary">編集</ButtonLink>}
      sections={[
        { id: 'contract', title: '契約', items: [{ term: 'プラン', details: customer.plan }, { term: '席', details: customer.seats }] },
        { id: 'notes', title: 'メモ', children: <p>{customer.notes}</p> },
      ]}
      aside={[{ id: 'owner', title: '担当', items: [{ term: '営業', details: customer.owner }] }]}
      activity={history.map((item) => ({ title: item.text, time: item.at }))}
      onDelete={async () => {
        const response = await fetch(\`/api/customers/\${customer.id}\`, { method: 'DELETE' });
        if (!response.ok) return { error: '請求が残っているので削除できません' };
      }}
      onDeleted={() => router.push('/customers')}
    />
  );
}`,
  },
  form: {
    title: '記録の作成と編集',
    intro: '入力の値と検証は利用側が持ち、ページは流れを受け持つ。変えた所があるか（`dirty`）と直す所（`errors`）を渡すと、保存の帯が「保存していない変更があります」を伝え、送信の後に直す所があればまとめを出してフォーカスを移す。帯は画面の下に貼り付くので、長いフォームでも保存に手が届く。変えた所がある間は、ページを離れる（閉じる・読み込み直す）前にブラウザが確かめる。アプリの中の移動は、使っているルーターの仕組みで止める。',
    code: `import { useState } from 'react';
import { ButtonLink, ModalField, ModalInput, ResourceFormPage } from '@genelab/gassan';

export function CustomerEdit({ customer }: { customer: Customer }) {
  const [saved, setSaved] = useState(customer);
  const [values, setValues] = useState(customer);
  const [errors, setErrors] = useState<(readonly [string, string])[]>([]);
  return (
    <ResourceFormPage
      title="顧客を編集"
      dirty={JSON.stringify(values) !== JSON.stringify(saved)}
      errors={errors}
      onSubmit={async () => {
        // 直す所は [入力欄の id, 文]。あれば渡し直して、ここで終える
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
      actions={<ButtonLink href={\`/customers/\${customer.id}\`} variant="tertiary">キャンセル</ButtonLink>}
      sections={[
        {
          id: 'basic',
          title: '基本の情報',
          description: '請求書に載る名前と連絡先です。',
          children: (
            <ModalField id="customer-name" label="会社の名前" required error={errors.find(([id]) => id === 'customer-name')?.[1]}>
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
    title: 'ダッシュボード',
    intro: '主な数字と、カードの格子。カードは幅（`size`。3 分の 1・半分・1 行）を持ち、狭い器では 1 列に積む。カードごとに読み込み中（`loading`）・読み込めなかった（`error` と `onRetry`）・出すものが無い（`empty`）を渡せるので、1 枚の失敗でページ全体を止めずに済む。`layout` と `onLayoutChange` を渡すと「表示を変える」が出て、カードを出すかどうかと並びを使う人が決められる。並びは利用側で保存する（並びに無いカードは渡した順で後ろに足すので、後からカードを増やしても保存した並びは壊れない）。',
    code: `import { useState } from 'react';
import { DashboardPage, LineChart, Sparkline, type DashboardLayout } from '@genelab/gassan';

export function Dashboard() {
  const [range, setRange] = useState<DateRange | null>(null);
  // 並びは使う人ごとに保存する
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
        { id: 'revenue', label: '今月の売上', value: '¥1,240,000', delta: '+12%', trend: 'up', description: '前月比', chart: <Sparkline label="売上の推移" data={sales.trend} /> },
        { id: 'churn', label: '解約率', value: '2.1%', delta: '−0.4pt', trend: 'down', goodWhen: 'down', description: '前月比' },
      ]}
      widgets={[
        {
          id: 'sales',
          title: '売上の推移',
          size: 'full',
          loading: sales.isLoading,
          error: sales.isError,
          onRetry: () => sales.refetch(),
          children: <LineChart label="月ごとの売上" data={sales.data} x="month" series={[{ key: 'revenue', label: '売上' }]} />,
        },
        { id: 'orders', title: '新しい注文', empty: orders.length === 0, children: <OrderTable orders={orders} /> },
      ]}
    />
  );
}`,
  },
  samples: {
    nav: { customers: '顧客', analytics: '分析', sales: '営業' },
    customers: {
      title: '顧客',
      description: '契約している会社の一覧です。',
      label: '顧客の一覧',
      add: '顧客を追加',
      search: '会社の名前・担当で探す',
      company: '会社',
      plan: 'プラン',
      owner: '担当',
      seats: '席',
      status: '状態',
      created: '登録日',
      open: '開く',
      openFor: '{0} を開く',
      export: '{0} 件を書き出す',
      exported: '書き出しを始めました',
      views: { all: 'すべて', active: '有効', trial: '試用中', paused: '停止中' },
      emptyVariant: 'まだ 1 件も無いとき',
      emptyTitle: 'まだ顧客がいません',
      emptyDescription: '最初の顧客を登録すると、ここに並びます。',
      names: ['山田商店', '青葉工業', '北斗運輸', 'さくら薬局', '港湾サービス', 'みどり建設', '東雲デザイン', '銀河ソフト', '若葉フーズ', '旭電機', '白樺出版', '千歳観光'],
    },
    customer: {
      meta: '登録 {0}',
      edit: '編集',
      contract: '契約',
      renewal: '次の更新日',
      billing: '請求先',
      billingValue: '請求書（月末締め・翌月末払い）',
      contact: '連絡先',
      person: '担当者',
      personValue: '山田 健一',
      email: 'メールアドレス',
      notes: 'メモ',
      notesValue: '請求書は月末にまとめて送る。来期に席を増やす相談あり。',
      team: '担当',
      sales: '営業',
      support: 'サポート',
      tags: 'タグ',
      tagValues: ['小売', '関東', '年間契約'],
      deleted: '{0} を削除しました（見本）',
      activity: {
        plan: 'プランを Pro に変えた',
        seats: '席を 12 に増やした',
        invoice: '10 月の請求書を送った',
        created: '顧客を登録した',
      },
    },
    form: {
      title: '顧客を編集',
      description: '変えた内容は、保存するまで反映されません。',
      basic: '基本の情報',
      basicDescription: '請求書に載る名前と連絡先です。',
      contractDescription: 'プランと席の数を変えると、次の請求から反映されます。',
      notesDescription: '社内だけで見るメモです。顧客には見えません。',
      cancel: 'キャンセル',
      companyRequired: '会社の名前を入力してください',
      emailInvalid: 'メールアドレスの形を確かめてください',
      seatsInvalid: '席は 1 以上の数で入力してください',
    },
    analytics: {
      title: '分析',
      description: '売上と顧客の動きです。',
      newCustomers: '新しい顧客',
      trend: '{0}の推移',
      plans: 'プランごとの顧客',
      recent: '最近登録した顧客',
      recentEmpty: 'この期間に登録した顧客はいません',
      viewAll: 'すべて見る',
    },
  },
  a11yCaption: '記録の一覧・詳細・作成と編集、ダッシュボードの振る舞い',
};
