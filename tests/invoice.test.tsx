/**
 * 請求書のページ（P-74）。
 *
 * 見るのは、日本の適格請求書の記載事項（発行者と登録番号・取引の日・内容と軽減税率の対象である旨・税率ごとの対価の合計と
 * 税率・税率ごとの税額・受け取る側の名前）を渡した値で満たせることと、金額を勝手に計算しないこと。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Button, InvoicePage, SiteProvider, englishTemplateLabels, type InvoicePageProps } from '../src/index';

const templatesCss = readFileSync(resolve(__dirname, '../src/templates.css'), 'utf8');

const renderInSite = (node: ReactNode, english = false) =>
  render(
    <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="Asia/Tokyo" {...(english ? { labels: englishTemplateLabels } : {})}>
      {node}
    </SiteProvider>,
  );

const INVOICE: InvoicePageProps = {
  number: 'INV-2026-012',
  issuedAt: '2026-12-01',
  dueAt: '2026-12-31',
  issuer: { name: '株式会社アトラス', registrationNumber: 'T1234567890123', lines: ['〒100-0001 東京都千代田区千代田 1-1', '03-1234-5678'] },
  recipient: { name: '株式会社サンプル 御中', lines: ['〒530-0001 大阪府大阪市北区梅田 1-1'] },
  items: [
    { name: 'プロプラン', date: '2026-11-30', quantity: 1, unit: 'か月', unitPrice: 9000, taxRate: 10 },
    { name: '追加の席', quantity: 3, unit: '席', unitPrice: 1000, taxRate: 10 },
    { name: 'お茶（会議用）', quantity: 24, unit: '本', unitPrice: 100, taxRate: 8, reduced: true },
  ],
  taxes: [
    { rate: 10, taxable: 12000, tax: 1200 },
    { rate: 8, reduced: true, taxable: 2400, tax: 192 },
  ],
  total: 15792,
};

/** 表の中身（見出しの行と、行ごとの字）。 */
const cells = (table: HTMLElement): string[][] => [...table.querySelectorAll('tr')].map((row) => [...row.children].map((cell) => cell.textContent ?? ''));

describe('請求書 / P-74', () => {
  it('P-74 見出し・番号と発行日と期限・請求先と請求元・明細・税率ごとの合計の順に並べる', () => {
    renderInSite(<InvoicePage {...INVOICE} breadcrumbs={[{ label: '請求', href: '/billing' }, { label: 'INV-2026-012' }]} />);
    expect(screen.getByRole('heading', { level: 1, name: '請求書' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '請求' })).toHaveAttribute('href', '/billing');
    expect([...document.querySelectorAll('.g-invoice > .g-dl dt')].map((term) => term.textContent)).toEqual(['請求書番号', '発行日', 'お支払い期限']);
    expect(screen.getByText('INV-2026-012', { selector: 'dd' })).toBeInTheDocument();
    const [issued, due] = [...document.querySelectorAll<HTMLElement>('.g-invoice > .g-dl time')];
    expect(issued).toHaveTextContent('2026年12月1日');
    expect(issued).toHaveAttribute('datetime', '2026-12-01');
    expect(due).toHaveTextContent('2026年12月31日');
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['請求先', '請求元', 'ご請求の内容', '税率ごとの合計']);
    // 見出しの操作を渡さなければ、ボタンは無い
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('P-74 請求先と請求元は、名前のある節。請求元には登録番号を書く（渡さなければ出さない）', () => {
    const { unmount } = renderInSite(<InvoicePage {...INVOICE} />);
    const recipient = screen.getByRole('region', { name: '請求先' });
    expect(within(recipient).getByText('株式会社サンプル 御中')).toHaveClass('g-phrase');
    expect(recipient.querySelector('address')).toHaveTextContent('〒530-0001 大阪府大阪市北区梅田 1-1');
    const issuer = screen.getByRole('region', { name: '請求元' });
    expect(issuer.querySelector('.g-invoice-name')).toHaveTextContent('株式会社アトラス');
    expect(issuer.querySelector('address')).toHaveTextContent('〒100-0001 東京都千代田区千代田 1-103-1234-5678');
    expect(issuer.querySelector('.g-invoice-registration')).toHaveTextContent('登録番号 T1234567890123');
    // DOM の順は、請求先 → 請求元（受け取る人が、まず自分宛てかを確かめる）
    expect(recipient.compareDocumentPosition(issuer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    unmount();
    renderInSite(<InvoicePage {...INVOICE} issuer={{ name: '個人の店' }} />);
    expect(document.querySelector('.g-invoice-registration')).toBeNull();
    expect(screen.getByRole('region', { name: '請求元' }).querySelector('address')).toBeNull();
  });

  it('P-74 明細は表で、行の見出しは内容。取引の日と単価を下に添え、数量・税率・金額を並べる（金額の既定は、数量 × 単価）', () => {
    renderInSite(<InvoicePage {...INVOICE} />);
    const table = within(screen.getByRole('region', { name: 'ご請求の内容' })).getByRole('table');
    expect(cells(table)).toEqual([
      ['内容', '数量', '税率', '金額（税抜）'],
      ['プロプラン2026年11月30日単価 ￥9,000', '1 か月', '10%', '￥9,000'],
      ['追加の席単価 ￥1,000', '3 席', '10%', '￥3,000'],
      ['お茶（会議用）単価 ￥100', '24 本', '8%（軽減税率）', '￥2,400'],
    ]);
    const first = within(table).getByRole('rowheader', { name: /プロプラン/ });
    expect(first).toHaveAttribute('scope', 'row');
    expect(first.querySelector('time')).toHaveAttribute('datetime', '2026-11-30');
    expect(within(table).getAllByRole('columnheader').every((header) => header.getAttribute('scope') === 'col')).toBe(true);
  });

  it('P-74 文字列で渡した備考は、句で折る。空白で区切る書き方の日付（韓国語）は、空白でだけ折る', () => {
    const { unmount } = renderInSite(<InvoicePage {...INVOICE} notes="振込先: みずほ銀行 東京営業部 普通 1234567（振込手数料はご負担ください）" />);
    expect(document.querySelector('.g-invoice-notes .g-phrase')).not.toBeNull();
    // 区切りの無い日付（2026年11月30日）は、そのまま（狭い表で折れる余地を残す）
    expect(document.querySelector('.g-order-item-note time')?.children).toHaveLength(0);
    unmount();
    render(
      <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="Asia/Tokyo" labels={{ ...englishTemplateLabels, locale: 'ko-KR' }}>
        <InvoicePage {...INVOICE} />
      </SiteProvider>,
    );
    const date = document.querySelector('.g-order-item-note time');
    expect(date).toHaveTextContent('2026년 11월 30일');
    // 数字と、その後ろの単位（년・월・일）の境目を結ぶ（「11｜월」と折らない）
    expect([...(date?.querySelectorAll('.g-nobr') ?? [])].map((unit) => unit.textContent?.trim())).toEqual(['6년', '1월', '0일']);
  });

  it('P-74 軽減税率の対象は、記号ではなく、その行の税率の横に言葉で書く（税率ごとの合計でも同じ）', () => {
    renderInSite(<InvoicePage {...INVOICE} />);
    expect(screen.getAllByText('8%（軽減税率）')).toHaveLength(2);
    expect(document.querySelector('.g-invoice')?.textContent).not.toContain('※');
  });

  it('P-74 税率ごとの合計は、渡した対象額と税額をそのまま書く（税額を計算し直さない）。請求する金額も、渡した値', () => {
    // 行から計算すると 10% は 1,200 円になるが、発行する側が渡した 1,199 円（端数の処理は発行する側の決めごと）を、そのまま出す
    renderInSite(<InvoicePage {...INVOICE} taxes={[{ rate: 10, taxable: 12000, tax: 1199 }, INVOICE.taxes[1]!]} total={15791} />);
    const section = screen.getByRole('region', { name: '税率ごとの合計' });
    expect(cells(within(section).getByRole('table'))).toEqual([
      ['税率', '対象額（税抜）', '消費税額'],
      ['10%', '￥12,000', '￥1,199'],
      ['8%（軽減税率）', '￥2,400', '￥192'],
    ]);
    expect(within(section).getAllByRole('rowheader').map((header) => header.getAttribute('scope'))).toEqual(['row', 'row']);
    const total = section.querySelector('.g-order-total') as HTMLElement;
    expect(total.querySelector('dt')).toHaveTextContent('ご請求金額（税込）');
    expect(total.querySelector('dd')).toHaveTextContent('￥15,791');
  });

  it('P-74 priceBasis="inclusive" なら、金額と対象額の列の名前を「税込」にする。行の amount を渡すと、その金額を書く', () => {
    renderInSite(
      <InvoicePage
        {...INVOICE}
        priceBasis="inclusive"
        items={[{ name: 'プロプラン', quantity: 1, unit: 'か月', unitPrice: 9900, amount: 9400, taxRate: 10 }]}
        taxes={[{ rate: 10, taxable: 9400, tax: 854 }]}
        total={9400}
      />,
    );
    expect(cells(within(screen.getByRole('region', { name: 'ご請求の内容' })).getByRole('table'))).toEqual([
      ['内容', '数量', '税率', '金額（税込）'],
      ['プロプラン単価 ￥9,900', '1 か月', '10%', '￥9,400'],
    ]);
    expect(within(screen.getByRole('region', { name: '税率ごとの合計' })).getAllByRole('columnheader')[1]).toHaveTextContent('対象額（税込）');
  });

  it('P-74 状態は言葉の印で伝える。見出しの操作・知らせ・備考を置ける（備考は、渡したときだけ節を出す）', () => {
    const { rerender } = renderInSite(
      <InvoicePage {...INVOICE} status={{ label: '期限超過', tone: 'error' }} actions={<Button>印刷</Button>} notes={<p>振込先: みずほ銀行 東京営業部 普通 1234567</p>}>
        <p role="note">お支払いの期限を過ぎています</p>
      </InvoicePage>,
    );
    expect([...document.querySelectorAll('.g-invoice > .g-dl dt')].map((term) => term.textContent)).toEqual(['請求書番号', '発行日', 'お支払い期限', '状態']);
    expect(screen.getByText('期限超過').closest('.g-badge')).toHaveAttribute('data-tone', 'error');
    expect(screen.getByRole('button', { name: '印刷' })).toBeInTheDocument();
    // 知らせは、見出しのすぐ下（番号より前）
    const note = screen.getByRole('note');
    expect(note.previousElementSibling).toHaveClass('g-page-header');
    expect(screen.getByRole('region', { name: '備考' })).toHaveTextContent('振込先: みずほ銀行 東京営業部 普通 1234567');
    rerender(
      <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="Asia/Tokyo">
        <InvoicePage {...INVOICE} dueAt={undefined} />
      </SiteProvider>,
    );
    expect([...document.querySelectorAll('.g-invoice > .g-dl dt')].map((term) => term.textContent)).toEqual(['請求書番号', '発行日']);
    expect(screen.queryByRole('region', { name: '備考' })).toBeNull();
  });

  it('P-74 通貨と言語は、桁の区切り・小数・日付・税率の書き方に効く（英語と米ドル。小数の税率も書ける）', () => {
    renderInSite(
      <InvoicePage
        number="INV-7"
        issuedAt="2026-12-01"
        issuer={{ name: 'Atlas Inc.' }}
        recipient={{ name: 'Sample LLC' }}
        currency="USD"
        items={[{ name: 'Pro plan', quantity: 2, unitPrice: 49.5, taxRate: 8.875 }]}
        taxes={[{ rate: 8.875, taxable: 99, tax: 8.79 }]}
        total={107.79}
      />,
      true,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Invoice' })).toBeInTheDocument();
    expect(document.querySelector('.g-invoice > .g-dl time')).toHaveTextContent('December 1, 2026');
    expect(cells(within(screen.getByRole('region', { name: 'Items' })).getByRole('table'))).toEqual([
      ['Description', 'Quantity', 'Tax rate', 'Amount (excl. tax)'],
      ['Pro plan$49.50 each', '2', '8.875%', '$99.00'],
    ]);
    expect(cells(within(screen.getByRole('region', { name: 'Totals by tax rate' })).getByRole('table'))[1]).toEqual(['8.875%', '$99.00', '$8.79']);
    expect(document.querySelector('.g-order-total')).toHaveTextContent('Total due (incl. tax)$107.79');
  });

  it('P-74 同じ名前の行は key で見分ける。同じ税率でも、軽減税率かどうかで行を分ける', () => {
    renderInSite(
      <InvoicePage
        {...INVOICE}
        items={[
          { key: 'a', name: '弁当', quantity: 1, unitPrice: 800, taxRate: 8, reduced: true },
          { key: 'b', name: '弁当', quantity: 2, unitPrice: 800, taxRate: 8 },
        ]}
        taxes={[
          { rate: 8, reduced: true, taxable: 800, tax: 64 },
          { rate: 8, taxable: 1600, tax: 128 },
        ]}
        total={2592}
      />,
    );
    expect(within(screen.getByRole('region', { name: 'ご請求の内容' })).getAllByRole('rowheader')).toHaveLength(2);
    expect(within(screen.getByRole('region', { name: '税率ごとの合計' })).getAllByRole('rowheader').map((header) => header.textContent)).toEqual(['8%（軽減税率）', '8%']);
  });

  it('P-74 key を渡さなくても、同じ名前の行（月ごとの利用料）を取り違えない（消えた行を表に残さず、同じ key の警告も出さない）', () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const october = { name: '月額利用料', date: '2026-10-01', quantity: 1, unitPrice: 10000, taxRate: 10 };
    const november = { name: '月額利用料', date: '2026-11-01', quantity: 1, unitPrice: 10000, taxRate: 10 };
    const setup = { name: '初期費用', quantity: 1, unitPrice: 30000, taxRate: 10 };
    const page = (items: InvoicePageProps['items']): ReactNode => (
      <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="Asia/Tokyo">
        <InvoicePage {...INVOICE} items={items} />
      </SiteProvider>
    );
    const rows = (): (string | null)[] => within(screen.getByRole('region', { name: 'ご請求の内容' })).getAllByRole('rowheader').map((header) => header.textContent);
    const { rerender } = render(page([october, setup, november]));
    expect(rows()).toHaveLength(3);
    rerender(page([setup, november]));
    expect(rows()).toEqual(['初期費用単価 ￥30,000', '月額利用料2026年11月1日単価 ￥10,000']);
    rerender(page([november, october, setup]));
    expect(rows()).toEqual(['月額利用料2026年11月1日単価 ￥10,000', '月額利用料2026年10月1日単価 ￥10,000', '初期費用単価 ￥30,000']);
    expect(logged).not.toHaveBeenCalled();
  });

  it('P-74 備考に false や空の文字列（条件 && 要素）を渡したら、見出しだけの節を出さない', () => {
    const bank: string | null = null;
    const { rerender } = renderInSite(<InvoicePage {...INVOICE} notes={bank !== null && <p>{bank}</p>} />);
    expect(screen.queryByRole('region', { name: '備考' })).toBeNull();
    rerender(
      <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="Asia/Tokyo">
        <InvoicePage {...INVOICE} notes="" />
      </SiteProvider>,
    );
    expect(screen.queryByRole('region', { name: '備考' })).toBeNull();
  });

  it('P-74 期限に空の文字列を渡したら、期限の行を出さない（読めない日付でページを落とさない）', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderInSite(<InvoicePage {...INVOICE} dueAt="" />)).not.toThrow();
    expect([...document.querySelectorAll('.g-invoice > .g-dl dt')].map((term) => term.textContent)).toEqual(['請求書番号', '発行日']);
  });

  it('P-74 data-* と className を渡せる。金額は、途中で折らない', () => {
    renderInSite(<InvoicePage {...INVOICE} className="mine" data-testid="probe" />);
    const root = screen.getByTestId('probe');
    expect(root).toHaveClass('g-invoice', 'mine');
    const amounts = [...root.querySelectorAll('td.g-order-number')].map((cell) => cell.textContent);
    expect(amounts).toEqual(['1 か月', '￥9,000', '3 席', '￥3,000', '24 本', '￥2,400', '￥12,000', '￥1,200', '￥2,400', '￥192']);
  });

  it('P-74 CSS: 請求書は、自分を器にして、ほかのページと同じ間隔で積む。請求先と請求元は、器が 560px 以上なら横に並べる', () => {
    const roots = /:is\(([^)]*)\) \{\s*container-type: inline-size;/.exec(templatesCss)?.[1] ?? '';
    expect(roots.split(',').map((name) => name.trim())).toContain('.g-invoice');
    expect(templatesCss).toMatch(/:is\([^)]*\.g-invoice[^)]*\) > \.g-page-header \{ margin-block-end: 8px; \}/);
    expect(templatesCss).toMatch(/\.g-invoice-parties \{ display: grid; gap: 16px; \}/);
    expect(templatesCss).toMatch(/\.g-invoice-party \{ display: grid; align-content: start; gap: 4px; min-inline-size: 0; \}/);
    expect(templatesCss).toMatch(/@container \(min-width: 560px\) \{\s*\.g-invoice-parties \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
    expect(templatesCss).toMatch(/\.g-invoice-registration \{[^}]*font-variant-numeric: tabular-nums;/);
  });
});
