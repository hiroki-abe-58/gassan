/**
 * 業務アプリの土台のページ（P-41 記録の一覧・P-42 記録の詳細・P-43 記録の作成と編集・P-44 ダッシュボード）。
 *
 * 形（横の柱の並び・貼り付く保存の帯・カードの格子）は templates.css なので、ヘッドレス Chrome で確かめる。ここでは
 * 条件を変えたときに渡す値・選んだ行の外し方・確かめる窓・フォーカスの行き先・読み上げる領域・名前を確かめる。
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  Badge,
  Button,
  DashboardPage,
  EmptyState,
  ResourceDetailPage,
  ResourceFormPage,
  ResourceListPage,
  SiteProvider,
  type DashboardLayout,
  type DashboardWidget,
  type DataTableColumn,
  type ResourceFilter,
  type ResourceQuery,
  type ResourceSection,
} from '../src';

afterEach(() => {
  vi.restoreAllMocks();
});

function Site({ children }: { children: ReactNode }): ReactNode {
  return (
    <SiteProvider name="Atlas" links={{ home: '/app' }} timeZone="Asia/Tokyo">
      {children}
    </SiteProvider>
  );
}

const renderInSite = (node: ReactNode) => render(<Site>{node}</Site>);

const banner = async (text: string): Promise<void> => {
  await vi.waitFor(() => expect(document.querySelector('.g-banner')).toHaveTextContent(text));
};

describe('業務アプリの土台 / P-41〜P-44', () => {
  it('P-41〜P-44 のテンプレートは data-* を外側の要素へ渡す', () => {
    renderInSite(
      <>
        <ResourceListPage title="顧客" label="顧客の一覧" columns={[]} rows={[]} getRowId={() => ''} query={{ text: '', view: null, filters: {}, sort: null, page: 1 }} onQueryChange={vi.fn()} total={0} pageCount={0} data-probe="list" />
        <ResourceDetailPage name="山田商店" sections={[]} data-probe="detail" />
        <ResourceFormPage title="顧客を編集" sections={[]} dirty={false} onSubmit={vi.fn()} data-probe="form" />
        <DashboardPage widgets={[]} data-probe="dashboard" />
      </>,
    );
    expect([...document.querySelectorAll('[data-probe]')].map((node) => [node.getAttribute('data-probe'), node.className.split(' ')[0]])).toEqual([
      ['list', 'g-resource-list'],
      ['detail', 'g-resource-detail'],
      ['form', 'g-resource-form'],
      ['dashboard', 'g-dashboard'],
    ]);
  });
});

/* -------------------------------------------------------------------------- */
/* P-41 記録の一覧                                                             */
/* -------------------------------------------------------------------------- */

interface Customer {
  id: string;
  name: string;
  plan: string;
  seats: number;
}

const CUSTOMERS: Customer[] = [
  { id: 'c1', name: '山田商店', plan: 'プロ', seats: 12 },
  { id: 'c2', name: '青葉工業', plan: 'スタンダード', seats: 4 },
];
const COLUMNS: DataTableColumn<Customer>[] = [
  { key: 'name', header: '会社', cell: (row) => row.name, sortable: true },
  { key: 'plan', header: 'プラン', cell: (row) => row.plan },
  { key: 'seats', header: '席', align: 'end', cell: (row) => String(row.seats), sortable: true },
];
const VIEWS = [
  { value: 'all', label: 'すべて', count: 1234 },
  { value: 'active', label: '有効', count: 1200 },
];
const FILTERS: ResourceFilter[] = [
  {
    key: 'plan',
    label: 'プラン',
    options: [
      { value: 'pro', label: 'プロ' },
      { value: 'standard', label: 'スタンダード' },
    ],
  },
  { key: 'created', label: '登録日', kind: 'dateRange' },
];
const QUERY: ResourceQuery = { text: '', view: 'all', filters: {}, sort: null, page: 1 };

function list(props: Partial<Parameters<typeof ResourceListPage<Customer>>[0]> = {}): ReactNode {
  return (
    <Site>
      <ResourceListPage
        title="顧客"
        label="顧客の一覧"
        columns={COLUMNS}
        rows={CUSTOMERS}
        getRowId={(row) => row.id}
        query={QUERY}
        onQueryChange={vi.fn()}
        total={1234}
        pageCount={62}
        views={VIEWS}
        searchLabel="会社の名前で探す"
        filters={FILTERS}
        {...props}
      />
    </Site>
  );
}

describe('記録の一覧 / P-41', () => {
  it('P-41 見方のタブ・絞り込み・件数・表・ページ送りを積み、件数は role="status" で伝えて、読み込み中は空にする', () => {
    const { rerender } = render(list({ actions: <Button variant="primary">顧客を追加</Button> }));
    expect(screen.getByRole('heading', { level: 1, name: '顧客' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '顧客を追加' })).toBeInTheDocument();
    const tabs = within(screen.getByRole('tablist', { name: '表示の切り替え' })).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['すべて1,234', '有効1,200']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    const filters = screen.getByRole('search', { name: '一覧の絞り込み' });
    expect(within(filters).getByRole('searchbox', { name: '会社の名前で探す' })).toBeInTheDocument();
    // 選ぶ絞り込みは、何の絞り込みかを「すべて」の選択肢に書く（欄にラベルを出さないので）
    expect(within(filters).getByRole('combobox', { name: 'プラン' })).toHaveTextContent('プラン: すべて');
    expect(within(filters).getByRole('button', { name: '登録日' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: '顧客の一覧' });
    expect(within(table).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['山田商店', '青葉工業']);
    const count = document.querySelector('.g-list-count');
    expect(count).toHaveAttribute('role', 'status');
    expect(count).toHaveTextContent('1,234 件');
    expect(screen.getByRole('navigation', { name: 'ページ送り' })).toBeInTheDocument();
    rerender(list({ loading: true }));
    expect(count).toBeEmptyDOMElement();
    // 骨組みの行は、いま渡している行と同じ数（読み込みで表の高さが跳ねない）
    expect(table.querySelectorAll('tbody tr[data-loading]')).toHaveLength(CUSTOMERS.length);
  });

  it('P-41 探す言葉は送ったときに、見方・絞り込み・並べ替えは選んだときに、1 ページ目へ戻して渡す。条件をクリアしても見方と並べ替えは残す', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    const start: ResourceQuery = { ...QUERY, page: 3 };
    const { rerender } = render(list({ query: start, onQueryChange }));
    const search = screen.getByRole('searchbox', { name: '会社の名前で探す' });
    await user.type(search, '山田');
    expect(onQueryChange).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onQueryChange).toHaveBeenLastCalledWith({ ...start, text: '山田', page: 1 });

    await user.click(screen.getByRole('tab', { name: /有効/ }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ ...start, view: 'active', page: 1 });

    await user.click(screen.getByRole('combobox', { name: 'プラン' }));
    await user.click(screen.getByRole('option', { name: 'プロ' }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ ...start, filters: { plan: 'pro' }, page: 1 });

    await user.click(within(screen.getByRole('columnheader', { name: '席' })).getByRole('button'));
    expect(onQueryChange).toHaveBeenLastCalledWith({ ...start, sort: { key: 'seats', direction: 'ascending' }, page: 1 });

    await user.click(within(screen.getByRole('navigation', { name: 'ページ送り' })).getByRole('button', { name: '次のページ' }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ ...start, page: 4 });

    const narrowed: ResourceQuery = { text: '山田', view: 'active', filters: { plan: 'pro' }, sort: { key: 'seats', direction: 'descending' }, page: 2 };
    rerender(list({ query: narrowed, onQueryChange }));
    expect(screen.getByRole('combobox', { name: 'プラン' })).toHaveTextContent('プロ');
    await user.click(screen.getByRole('button', { name: '条件をクリア' }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ ...narrowed, text: '', filters: {}, page: 1 });
    // 「条件をクリア」は消えるので、絞り込みの先頭の欄へフォーカスを移す
    expect(screen.getByRole('searchbox', { name: '会社の名前で探す' })).toHaveFocus();
  });

  it('P-41 選んだ行への操作を出し、選んだ行は条件やページを変えると外す（見えていない行に操作を掛けない）', async () => {
    const user = userEvent.setup();
    const bulk = vi.fn((ids: string[]) => <Button size="sm">{`${String(ids.length)} 件を書き出す`}</Button>);
    const { rerender } = render(list({ selectable: true, bulkActions: bulk }));
    await user.click(screen.getByRole('checkbox', { name: '山田商店' }));
    expect(screen.getByText('1 件を選択中')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1 件を書き出す' })).toBeInTheDocument();
    expect(bulk).toHaveBeenLastCalledWith(['c1']);
    // 同じ中身の条件を作り直して渡しても、選んだ行は残す
    rerender(list({ selectable: true, bulkActions: bulk, query: { ...QUERY } }));
    expect(screen.getByRole('checkbox', { name: '山田商店' })).toBeChecked();
    rerender(list({ selectable: true, bulkActions: bulk, query: { ...QUERY, page: 2 } }));
    expect(screen.getByRole('checkbox', { name: '山田商店' })).not.toBeChecked();
    expect(screen.queryByRole('button', { name: /件を書き出す/ })).toBeNull();
  });

  it('P-41 選んだ行が rows から消えたら（同じ条件のまま取り直した）、選択からも外して操作に渡さない', async () => {
    const user = userEvent.setup();
    const bulk = vi.fn((ids: string[]) => <Button size="sm">{`${String(ids.length)} 件を書き出す`}</Button>);
    const { rerender } = render(list({ selectable: true, bulkActions: bulk }));
    await user.click(screen.getByRole('checkbox', { name: '山田商店' }));
    await user.click(screen.getByRole('checkbox', { name: '青葉工業' }));
    expect(bulk).toHaveBeenLastCalledWith(['c1', 'c2']);
    // 山田商店を消して、同じ条件のまま行を取り直した
    rerender(list({ selectable: true, bulkActions: bulk, rows: CUSTOMERS.slice(1) }));
    expect(document.querySelector('.g-data-table-count')).toHaveTextContent('1 件を選択中');
    expect(bulk).toHaveBeenLastCalledWith(['c2']);
    rerender(list({ selectable: true, bulkActions: bulk, rows: [] }));
    expect(document.querySelector('.g-data-table-bulk')).toBeNull();
  });

  it('P-41 まだ 1 件も無い画面は絞り込みと表の代わりに最初の一歩を出し、条件に合わないだけなら表の中に文を出す', () => {
    const empty = <EmptyState title="まだ顧客がいません" actions={<Button variant="primary">顧客を追加</Button>} />;
    const { rerender } = render(list({ rows: [], total: 0, pageCount: 0, empty }));
    expect(screen.getByRole('heading', { name: 'まだ顧客がいません' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('search')).toBeNull();
    // 条件を掛けている・既定でない見方を見ているときは、表を残して「条件に合うものはありません」を出す
    rerender(list({ rows: [], total: 0, pageCount: 0, empty, query: { ...QUERY, text: '山田' } }));
    expect(screen.getByRole('table', { name: '顧客の一覧' })).toHaveTextContent('条件に合うものはありません');
    expect(screen.getByRole('button', { name: '条件をクリア' })).toBeInTheDocument();
    rerender(list({ rows: [], total: 0, pageCount: 0, empty, query: { ...QUERY, view: 'active' } }));
    expect(screen.getByRole('table', { name: '顧客の一覧' })).toHaveTextContent('条件に合うものはありません');
    // 読み込み中は、まだ無いとは言わない
    rerender(list({ rows: [], total: 0, pageCount: 0, empty, loading: true }));
    expect(screen.queryByRole('heading', { name: 'まだ顧客がいません' })).toBeNull();
  });

  it('P-41 今のページがページ数を超えたら（最後のページの行を消した）、まだ無い画面にせず、ページ送りを残して戻れるようにする', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    const empty = <EmptyState title="まだ顧客がいません" />;
    render(list({ rows: [], total: 20, pageCount: 1, empty, query: { ...QUERY, page: 2 }, onQueryChange }));
    // 20 件あるので「まだ無い」とは言わない
    expect(screen.queryByRole('heading', { name: 'まだ顧客がいません' })).toBeNull();
    expect(screen.getByRole('table', { name: '顧客の一覧' })).toBeInTheDocument();
    // 1 ページしか無くても、戻る道としてページ送りを出す
    const nav = screen.getByRole('navigation', { name: 'ページ送り' });
    await user.click(within(nav).getByRole('button', { name: '1ページ目' }));
    expect(onQueryChange).toHaveBeenLastCalledWith({ ...QUERY, page: 1 });
  });
});

/* -------------------------------------------------------------------------- */
/* P-42 記録の詳細                                                             */
/* -------------------------------------------------------------------------- */

const SECTIONS: ResourceSection[] = [
  {
    id: 'contract',
    title: '契約',
    items: [
      { term: 'プラン', details: 'プロ' },
      { term: '席', details: '12' },
    ],
  },
  { id: 'notes', title: 'メモ', children: <p>請求書は月末にまとめて送る。</p> },
];
const ASIDE: ResourceSection[] = [{ id: 'owner', title: '担当', items: [{ term: '営業', details: '佐藤 葵' }] }];

describe('記録の詳細 / P-42', () => {
  it('P-42 記録の名前を見出しに、節は見出しを名前にした region に名前と値を並べ、横の柱は名前のある領域、履歴は経過で出す', () => {
    renderInSite(
      <ResourceDetailPage
        name="山田商店"
        breadcrumbs={[{ label: '顧客', href: '/customers' }, { label: '山田商店' }]}
        status={<Badge tone="success">有効</Badge>}
        meta="登録 2026年4月1日"
        actions={<Button variant="primary">編集</Button>}
        sections={SECTIONS}
        aside={ASIDE}
        activity={[{ title: 'プランをプロに変えた', time: '2026-10-20T09:30', timeLabel: '10月20日 9:30' }]}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: '山田商店' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'パンくずリスト' })).toBeInTheDocument();
    expect(document.querySelector('.g-resource-meta')).toHaveTextContent('有効登録 2026年4月1日');
    const contract = screen.getByRole('region', { name: '契約' });
    expect(within(contract).getByRole('heading', { level: 2, name: '契約' })).toBeInTheDocument();
    expect(within(contract).getAllByRole('term').map((term) => term.textContent)).toEqual(['プラン', '席']);
    expect(within(contract).getAllByRole('definition').map((item) => item.textContent)).toEqual(['プロ', '12']);
    expect(screen.getByRole('region', { name: 'メモ' })).toHaveTextContent('請求書は月末にまとめて送る。');
    const aside = screen.getByRole('complementary', { name: '補足' });
    expect(within(aside).getByRole('region', { name: '担当' })).toHaveTextContent('営業佐藤 葵');
    const activity = screen.getByRole('region', { name: '履歴' });
    expect(within(activity).getByText('10月20日 9:30')).toHaveAttribute('dateTime', '2026-10-20T09:30');
    // 削除を渡さなければ、削除のボタンは出さない
    expect(screen.queryByRole('button', { name: '削除' })).toBeNull();
  });

  it('P-42 「削除」は記録の名前を入れて確かめてから呼び、失敗は窓の中に出して閉じない。済んだら onDeleted を呼ぶ', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn<() => { error?: ReactNode } | undefined>(() => ({ error: '請求が残っているので削除できません' }));
    const onDeleted = vi.fn();
    renderInSite(<ResourceDetailPage name="山田商店" sections={SECTIONS} activity={[]} onDelete={onDelete} onDeleted={onDeleted} />);
    expect(screen.getByRole('region', { name: '履歴' })).toHaveTextContent('まだ履歴はありません');
    await user.click(screen.getByRole('button', { name: '削除' }));
    const dialog = screen.getByRole('dialog', { name: '山田商店 を削除しますか' });
    expect(dialog).toHaveTextContent('削除すると、元に戻せません。');
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: '削除' }));
    await vi.waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent('請求が残っているので削除できません'));
    expect(onDeleted).not.toHaveBeenCalled();
    onDelete.mockImplementation(() => undefined);
    await user.click(within(dialog).getByRole('button', { name: '削除' }));
    await vi.waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('P-42 読み込み中は節の見出しを残して中身を骨組みにし、ページを aria-busy にする', () => {
    const { container, rerender } = renderInSite(<ResourceDetailPage name="山田商店" sections={SECTIONS} aside={ASIDE} loading />);
    const root = container.querySelector('.g-resource-detail') as HTMLElement;
    expect(root).toHaveAttribute('aria-busy', 'true');
    const contract = screen.getByRole('region', { name: '契約' });
    expect(within(contract).queryByRole('term')).toBeNull();
    // 骨組みの行は、名前と値の並びと同じ数
    expect(contract.querySelectorAll('.g-skeleton')).toHaveLength(2);
    rerender(
      <Site>
        <ResourceDetailPage name="山田商店" sections={SECTIONS} aside={ASIDE} />
      </Site>,
    );
    expect(root).not.toHaveAttribute('aria-busy');
    expect(within(contract).getAllByRole('term')).toHaveLength(2);
  });
});

/* -------------------------------------------------------------------------- */
/* P-43 記録の作成と編集                                                       */
/* -------------------------------------------------------------------------- */

interface FormHarnessProps {
  onSubmit?: (name: string) => { error?: ReactNode } | undefined | Promise<undefined>;
  mode?: 'create' | 'edit';
}

/** 名前の欄を 1 つ持つフォーム。空で送ると直す所を渡し、保存できたら基準の値を入れ替える。 */
function FormHarness({ onSubmit, mode }: FormHarnessProps): ReactNode {
  const [saved, setSaved] = useState('山田商店');
  const [name, setName] = useState('山田商店');
  const [errors, setErrors] = useState<(readonly [string, string])[]>([]);
  return (
    <Site>
      <ResourceFormPage
        title="顧客を編集"
        mode={mode}
        dirty={name !== saved}
        errors={errors}
        onSubmit={async () => {
          if (name === '') {
            setErrors([['customer-name', '会社の名前を入力してください']]);
            return undefined;
          }
          setErrors([]);
          const result = await onSubmit?.(name);
          if (!result?.error) setSaved(name);
          return result;
        }}
        onDiscard={() => {
          setName(saved);
          setErrors([]);
        }}
        sections={[
          {
            id: 'basic',
            title: '基本の情報',
            description: '請求書に載る名前です。',
            children: <input id="customer-name" aria-label="会社の名前" value={name} onChange={(event) => setName(event.target.value)} />,
          },
        ]}
      />
    </Site>
  );
}

describe('記録の作成と編集 / P-43', () => {
  it('P-43 節は見出しを名前にした region で、保存の帯は変えた所がある間「保存していない変更があります」を、保存したら「保存しました」を role="status" で伝える', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(() => undefined);
    const { unmount } = render(<FormHarness onSubmit={onSubmit} />);
    expect(screen.getByRole('heading', { level: 1, name: '顧客を編集' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '基本の情報' })).toHaveTextContent('請求書に載る名前です。');
    const status = document.querySelector('.g-resource-bar [role="status"]') as HTMLElement;
    expect(status).toBeEmptyDOMElement();
    // 変えた所が無い間は、破棄のボタンを出さない
    expect(screen.queryByRole('button', { name: '変更を破棄' })).toBeNull();
    await user.type(screen.getByRole('textbox', { name: '会社の名前' }), ' 本店');
    expect(status).toHaveTextContent('保存していない変更があります');
    await user.click(screen.getByRole('button', { name: '保存' }));
    expect(onSubmit).toHaveBeenCalledWith('山田商店 本店');
    await vi.waitFor(() => expect(status).toHaveTextContent('保存しました'));
    // また変えたら「保存しました」を消す
    await user.type(screen.getByRole('textbox', { name: '会社の名前' }), '2');
    expect(status).toHaveTextContent('保存していない変更があります');
    unmount();
    // 新しく作るときは、保存のボタンの名前が「作成」になる
    render(<FormHarness mode="create" />);
    expect(screen.getByRole('button', { name: '作成' })).toBeInTheDocument();
  });

  it('P-43 送信の間は二度押しできず、直す所があればまとめへフォーカスを移し、失敗の文はフォームの上に出して入力を残す', async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onSubmit = vi.fn<(name: string) => { error?: ReactNode } | undefined | Promise<undefined>>(
      () => new Promise<undefined>((resolve) => (finish = () => resolve(undefined))),
    );
    render(<FormHarness onSubmit={onSubmit} />);
    const input = screen.getByRole('textbox', { name: '会社の名前' });
    await user.type(input, ' 本店');
    const save = screen.getByRole('button', { name: '保存' });
    await user.click(save);
    await user.click(save);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(save).toHaveAttribute('aria-busy', 'true');
    await act(async () => {
      finish();
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(save).not.toHaveAttribute('aria-busy'));

    // 空にして送ると、直す所のまとめを出してフォーカスを移す。まとめの行は欄へのリンク
    await user.clear(input);
    await user.click(save);
    const summary = document.querySelector('.g-form-summary') as HTMLElement;
    await vi.waitFor(() => expect(summary).toHaveFocus());
    expect(within(summary).getByRole('alert')).toHaveTextContent('会社の名前を入力してください');
    await user.click(within(summary).getByRole('link', { name: '会社の名前を入力してください' }));
    expect(input).toHaveFocus();
    expect(document.querySelector('.g-resource-bar [role="status"]')).toHaveTextContent('保存していない変更があります');

    // サーバーが理由を返したら、フォームの上に出す。入力は消さない
    onSubmit.mockImplementation(() => ({ error: '同じ名前の顧客がすでにあります' }));
    await user.type(input, '青葉工業');
    await user.click(save);
    await vi.waitFor(() => expect(screen.getByText('同じ名前の顧客がすでにあります')).toBeInTheDocument());
    expect(input).toHaveValue('青葉工業');
    expect(document.querySelector('.g-form-summary')).toBeNull();
  });

  it('P-43 変えた所がある間はページを離れる前に確かめ、「変更を破棄」は確かめてから呼んで保存のボタンへフォーカスを移す', async () => {
    const user = userEvent.setup();
    render(<FormHarness />);
    const leave = (): boolean => !fireEvent(window, new Event('beforeunload', { cancelable: true }));
    expect(leave()).toBe(false);
    const input = screen.getByRole('textbox', { name: '会社の名前' });
    await user.type(input, ' 本店');
    expect(leave()).toBe(true);
    await user.click(screen.getByRole('button', { name: '変更を破棄' }));
    const dialog = screen.getByRole('dialog', { name: '変更を破棄しますか' });
    expect(dialog).toHaveTextContent('保存していない変更は失われます。');
    expect(input).toHaveValue('山田商店 本店');
    await user.click(within(dialog).getByRole('button', { name: '変更を破棄' }));
    await vi.waitFor(() => expect(input).toHaveValue('山田商店'));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // 「変更を破棄」は消えるので、保存のボタンへフォーカスを移す
    await vi.waitFor(() => expect(screen.getByRole('button', { name: '保存' })).toHaveFocus());
    expect(screen.queryByRole('button', { name: '変更を破棄' })).toBeNull();
    expect(leave()).toBe(false);
  });
});

/* -------------------------------------------------------------------------- */
/* P-44 ダッシュボード                                                         */
/* -------------------------------------------------------------------------- */

const WIDGETS: DashboardWidget[] = [
  { id: 'sales', title: '売上の推移', size: 'full', children: <p>グラフ</p> },
  { id: 'orders', title: '新しい注文', children: <p>注文の表</p> },
  { id: 'tasks', title: 'やること', size: 'third', children: <p>一覧</p> },
];
const cards = (): string[] => [...document.querySelectorAll('.g-dashboard-cell')].map((cell) => within(cell as HTMLElement).getByRole('heading').textContent);

describe('ダッシュボード / P-44', () => {
  it('P-44 主な数字は名前のある並びで、カードは見出しを名前にした region。読み込み中・読み込めない・出すものが無い、を出し分ける', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const widgets: DashboardWidget[] = [
      WIDGETS[0] as DashboardWidget,
      { ...(WIDGETS[1] as DashboardWidget), loading: true },
      { ...(WIDGETS[2] as DashboardWidget), error: true, onRetry },
      { id: 'reviews', title: 'レビュー', empty: true, children: <p>レビューの一覧</p> },
    ];
    const { rerender } = renderInSite(
      <DashboardPage
        updatedAt="2026-10-26T00:41:00Z"
        stats={[
          { id: 'revenue', label: '今月の売上', value: '¥1,204,000', delta: '+12%', trend: 'up', description: '前月比', chart: <svg aria-hidden="true" /> },
          { id: 'churn', label: '解約率', value: '1.8%' },
        ]}
        widgets={widgets}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'ダッシュボード' })).toBeInTheDocument();
    expect(document.querySelector('.g-dashboard-updated time')).toHaveTextContent('最終更新 2026/10/26 9:41');
    const stats = screen.getByRole('list', { name: '主な数字' });
    expect(within(stats).getAllByRole('listitem').map((item) => item.querySelector('.g-stat-label')?.textContent)).toEqual(['今月の売上', '解約率']);
    expect(stats.querySelector('.g-dashboard-stat-chart svg')).not.toBeNull();

    const sales = screen.getByRole('region', { name: '売上の推移' });
    expect(sales).toHaveTextContent('グラフ');
    expect(sales.closest('.g-dashboard-cell')).toHaveAttribute('data-size', 'full');
    // 幅を渡さないカードは半分
    const orders = screen.getByRole('region', { name: '新しい注文' });
    expect(orders.closest('.g-dashboard-cell')).toHaveAttribute('data-size', 'half');
    expect(orders.closest('.g-dashboard-cell')).toHaveAttribute('aria-busy', 'true');
    expect(orders).not.toHaveTextContent('注文の表');
    const tasks = screen.getByRole('region', { name: 'やること' });
    expect(tasks).toHaveTextContent('このカードを読み込めませんでした');
    await user.click(within(tasks).getByRole('button', { name: 'もう一度試す' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    const reviews = screen.getByRole('region', { name: 'レビュー' });
    expect(reviews).toHaveTextContent('この期間のデータはありません');
    expect(reviews).not.toHaveTextContent('レビューの一覧');

    // 全体が読み込み中なら、数とすべてのカードを骨組みにする
    rerender(
      <Site>
        <DashboardPage stats={[{ id: 'revenue', label: '今月の売上', value: '¥1,204,000' }]} widgets={WIDGETS} loading />
      </Site>,
    );
    expect(screen.getByRole('list', { name: '主な数字' })).not.toHaveTextContent('¥1,204,000');
    expect(document.querySelectorAll('.g-dashboard-cell[aria-busy="true"]')).toHaveLength(WIDGETS.length);
  });

  it('P-44 「もう一度試す」を押してカードが読み込み中に変わっても、フォーカスを文書の頭に落とさず、そのカードへ移す', async () => {
    const user = userEvent.setup();
    function Page(): ReactNode {
      const [loading, setLoading] = useState(false);
      return (
        <DashboardPage
          widgets={[
            WIDGETS[0] as DashboardWidget,
            { id: 'orders', title: '新しい注文', children: <p>注文の表</p>, error: !loading, loading, onRetry: () => setLoading(true) },
          ]}
        />
      );
    }
    renderInSite(<Page />);
    const orders = screen.getByRole('region', { name: '新しい注文' });
    await user.click(within(orders).getByRole('button', { name: 'もう一度試す' }));
    expect(within(orders).queryByRole('button', { name: 'もう一度試す' })).toBeNull();
    expect(orders.closest('.g-dashboard-cell')).toHaveFocus();
  });

  it('P-44 並びと出し分けは layout に従い、「表示を変える」のスイッチと並べ替えで、変えるたびに並びを渡す', async () => {
    const user = userEvent.setup();
    const onLayoutChange = vi.fn();
    function Harness(): ReactNode {
      const [layout, setLayout] = useState<DashboardLayout>({ order: ['tasks'], hidden: ['orders'] });
      return (
        <Site>
          <DashboardPage
            widgets={WIDGETS}
            layout={layout}
            onLayoutChange={(next) => {
              onLayoutChange(next);
              setLayout(next);
            }}
          />
        </Site>
      );
    }
    render(<Harness />);
    // order にあるカードが先、無いカードは渡した順で後ろ。hidden は描かない
    expect(cards()).toEqual(['やること', '売上の推移']);
    await user.click(screen.getByRole('button', { name: '表示を変える' }));
    const dialog = screen.getByRole('dialog', { name: 'ダッシュボードの表示を変える' });
    const switches = within(dialog).getAllByRole('switch');
    expect(switches.map((toggle) => `${toggle.textContent}:${toggle.getAttribute('aria-checked') ?? ''}`)).toEqual(['やること:true', '売上の推移:true', '新しい注文:false']);
    await user.click(within(dialog).getByRole('switch', { name: '新しい注文' }));
    expect(onLayoutChange).toHaveBeenLastCalledWith({ order: ['tasks', 'sales', 'orders'], hidden: [] });
    expect(cards()).toEqual(['やること', '売上の推移', '新しい注文']);
    await user.click(within(dialog).getByRole('switch', { name: 'やること' }));
    expect(onLayoutChange).toHaveBeenLastCalledWith({ order: ['tasks', 'sales', 'orders'], hidden: ['tasks'] });

    // 並べ替えは、つまみのメニューから（U-40）
    await user.click(within(dialog).getByRole('button', { name: '「新しい注文」を並べ替える' }));
    await user.click(screen.getByRole('menuitem', { name: '先頭へ移す' }));
    expect(onLayoutChange).toHaveBeenLastCalledWith({ order: ['orders', 'tasks', 'sales'], hidden: ['tasks'] });
    expect(cards()).toEqual(['新しい注文', '売上の推移']);

    await user.click(within(dialog).getByRole('button', { name: '既定に戻す' }));
    expect(onLayoutChange).toHaveBeenLastCalledWith({ order: [], hidden: [] });
    expect(cards()).toEqual(['売上の推移', '新しい注文', 'やること']);
    await user.click(within(dialog).getByRole('button', { name: '完了' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('P-44 すべてのカードを隠したら出し方を書き、「更新」は終わるまで二度押しできず、結果を知らせの帯で読み上げる。期間を選ぶと渡す', async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onRefresh = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const onRangeChange = vi.fn();
    renderInSite(
      <DashboardPage
        widgets={WIDGETS}
        layout={{ order: [], hidden: ['sales', 'orders', 'tasks'] }}
        onLayoutChange={vi.fn()}
        onRefresh={onRefresh}
        range={null}
        onRangeChange={onRangeChange}
      />,
    );
    expect(document.querySelector('.g-dashboard-hidden')).toHaveTextContent('カードをすべて隠しています。「表示を変える」から出せます。');
    const refresh = screen.getByRole('button', { name: '更新' });
    await user.click(refresh);
    await user.click(refresh);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    act(() => finish());
    await banner('最新の内容に更新しました');

    await user.click(screen.getByRole('button', { name: '期間' }));
    await user.click(screen.getByRole('button', { name: '過去7日間' }));
    expect(onRangeChange).toHaveBeenCalledTimes(1);
    const picked = onRangeChange.mock.calls[0]?.[0] as { start: string; end: string };
    expect(picked.start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(picked.end).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
