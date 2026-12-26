/**
 * ファイルと取り込み（U-44 ファイルの一覧・U-45 アップロードの一覧・P-45 ファイルの管理・P-46 CSV の取り込み）。
 *
 * 形（格子の升・重ねる受け皿・段の面）は CSS なので、ヘッドレス Chrome で確かめる。ここでは並び・名前・選択・
 * フォーカスの行き先・読み上げる領域・渡す値と、CSV の読み書きの規則を確かめる。
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  FileBrowser,
  FileManagerPage,
  ImportPage,
  SiteProvider,
  UploadList,
  decodeCsv,
  parseCsv,
  readCsvFile,
  toCsv,
  type FileEntry,
  type FileFolder,
  type FileManagerPageProps,
  type ImportField,
  type ImportPageProps,
  type UploadItem,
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

const ITEMS: FileEntry[] = [
  { id: 'f1', name: '見積書.pdf', size: 1_200_000, modified: '2026-10-20T09:12:00+09:00', type: 'PDF' },
  { id: 'd1', name: '資料', kind: 'folder', modified: '2026-10-18T10:00:00+09:00' },
  { id: 'f2', name: 'ロゴ.png', size: 2_400_000, modified: '2026-10-22T15:30:00+09:00', type: '画像', thumbnail: '/logo.png' },
  { id: 'd2', name: 'アーカイブ', kind: 'folder' },
];
const INNER: FileEntry[] = [{ id: 'f9', name: '議事録.txt', size: 1_200 }];
/** フォルダの名前。頭に、読み上げだけの「フォルダ」が付く（間の空白は、読み上げ名を作る実装によって詰まる）。 */
const FOLDER = /^フォルダ\s?資料$/;

/** 表の行の名前（上から）。フォルダは、読み上げの「フォルダ」が頭に付く。 */
const rowNames = (): string[] => [...document.querySelectorAll('tbody th')].map((cell) => cell.textContent ?? '');
const tileNames = (): string[] => [...document.querySelectorAll('.g-files-tile-name')].map((cell) => cell.textContent ?? '');

const banner = async (text: string): Promise<void> => {
  await vi.waitFor(() => expect(document.querySelector('.g-banner')).toHaveTextContent(text));
};

describe('CSV の読み書き / P-46', () => {
  it('P-46 parseCsv は引用符の中の区切り・改行・重ねた引用符を読み、BOM と空の行を除く', () => {
    const text = '\ufeff会社名,メモ\r\n"高橋, 工業","1 行目\n2 行目"\r\n\r\n山田商店,"「""特急""」で"\n';
    expect(parseCsv(text)).toEqual([
      ['会社名', 'メモ'],
      ['高橋, 工業', '1 行目\n2 行目'],
      ['山田商店', '「"特急"」で'],
    ]);
    // 欄の途中の引用符は文字のまま読み、前後の空白は削らない
    expect(parseCsv('a, b "c" ,\r\n')).toEqual([['a', ' b "c" ', '']]);
    expect(parseCsv('')).toEqual([]);
  });

  it('P-46 parseCsv は区切りを 1 行目の引用符の外から見分ける（カンマ・タブ・セミコロン）', () => {
    expect(parseCsv('名前\t会社,部署\t席数\n山田\t山田商店,営業\t3')).toEqual([
      ['名前', '会社,部署', '席数'],
      ['山田', '山田商店,営業', '3'],
    ]);
    // 同じ数なら、カンマと読む
    expect(parseCsv('a\tb,c')).toEqual([['a\tb', 'c']]);
    expect(parseCsv('"a,b,c";d\n1;2')).toEqual([
      ['a,b,c', 'd'],
      ['1', '2'],
    ]);
    // 渡した区切りは、見分けた結果より優先する
    expect(parseCsv('a;b,c', { delimiter: ',' })).toEqual([['a;b', 'c']]);
  });

  it('P-46 toCsv は区切り・引用符・改行を含む欄を引用符で包み、式に見える文字で始まる欄を式として読ませない', () => {
    const text = toCsv([
      ['会社名', '席数', 'メモ'],
      ['高橋, 工業', 12, '「"特急"」\nで'],
      ['=SUM(A1)', -5, null],
    ]);
    expect(text).toBe('\ufeff会社名,席数,メモ\r\n"高橋, 工業",12,"「""特急""」\nで"\r\n\'=SUM(A1),-5,');
    // 読み戻すと、元の欄に戻る
    expect(parseCsv(text)[1]).toEqual(['高橋, 工業', '12', '「"特急"」\nで']);
    expect(toCsv([['-5', '@a']], { bom: false, escapeFormulas: false, delimiter: '\t' })).toBe('-5\t@a');
  });

  it('P-46 readCsvFile は UTF-8 として読めないファイルを Shift_JIS として読み、BOM のある UTF-16 も読む', async () => {
    // 「名前,会社 / 山田,山田商店」を Shift_JIS で書いたバイト列（Excel が日本語の環境で書き出す形）
    const sjis = new Uint8Array([0x96, 0xbc, 0x91, 0x4f, 0x2c, 0x89, 0xef, 0x8e, 0xd0, 0x0d, 0x0a, 0x8e, 0x52, 0x93, 0x63, 0x2c, 0x8e, 0x52, 0x93, 0x63, 0x8f, 0xa4, 0x93, 0x58]);
    await expect(readCsvFile(new Blob([sjis]))).resolves.toEqual([
      ['名前', '会社'],
      ['山田', '山田商店'],
    ]);
    await expect(readCsvFile(new Blob(['名前,会社\n山田,山田商店']))).resolves.toEqual([
      ['名前', '会社'],
      ['山田', '山田商店'],
    ]);
    // UTF-16LE（BOM つき）の「a,b」
    expect(decodeCsv(new Uint8Array([0xff, 0xfe, 0x61, 0x00, 0x2c, 0x00, 0x62, 0x00]).buffer)).toBe('a,b');
    // 文字コードは渡して替えられる（EUC-KR の「이름」）
    expect(decodeCsv(new Uint8Array([0xc0, 0xcc, 0xb8, 0xa7]).buffer, 'euc-kr')).toBe('이름');
  });
});

describe('ファイルの一覧 / U-44', () => {
  it('U-44 FileBrowser はフォルダを先に名前の順で並べ、列の見出しで並べ替えても、フォルダは先のままにする', async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    renderInSite(<FileBrowser label="資料のファイル" items={ITEMS} onSortChange={onSortChange} />);
    expect(screen.getByRole('table', { name: '資料のファイル' })).toBeInTheDocument();
    expect(rowNames()).toEqual(['フォルダ アーカイブ', 'フォルダ 資料', 'ロゴ.png', '見積書.pdf']);
    expect(screen.getByRole('columnheader', { name: '名前' })).toHaveAttribute('aria-sort', 'ascending');
    // 大きさと日時は、言語と SiteProvider の時間帯で書く
    const row = screen.getByRole('row', { name: /見積書\.pdf/ });
    expect(row).toHaveTextContent('1.2 MB');
    expect(row.querySelector('time')).toHaveAttribute('datetime', '2026-10-20T00:12:00.000Z');
    expect(row.querySelector('time')).toHaveTextContent('2026/10/20 9:12');

    await user.click(screen.getByRole('button', { name: 'サイズ' }));
    expect(onSortChange).toHaveBeenLastCalledWith({ key: 'size', direction: 'ascending' });
    expect(rowNames()).toEqual(['フォルダ 資料', 'フォルダ アーカイブ', '見積書.pdf', 'ロゴ.png']);
    await user.click(screen.getByRole('button', { name: 'サイズ' }));
    expect(rowNames()).toEqual(['フォルダ 資料', 'フォルダ アーカイブ', 'ロゴ.png', '見積書.pdf']);
  });

  it('U-44 FileBrowser の名前はボタンで、押すと onOpen を呼ぶ。開けない項目と onOpen が無いときの名前は、文のまま出す', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const { rerender } = renderInSite(<FileBrowser label="資料のファイル" items={ITEMS} onOpen={onOpen} canOpen={(item) => item.id !== 'f2'} />);
    await user.click(screen.getByRole('button', { name: FOLDER }));
    expect(onOpen).toHaveBeenLastCalledWith(ITEMS[1]);
    await user.click(screen.getByRole('button', { name: '見積書.pdf' }));
    expect(onOpen).toHaveBeenLastCalledWith(ITEMS[0]);
    expect(screen.queryByRole('button', { name: 'ロゴ.png' })).toBeNull();
    expect(document.querySelector('.g-files-label')).toHaveTextContent('ロゴ.png');

    rerender(
      <Site>
        <FileBrowser label="資料のファイル" items={ITEMS} />
      </Site>,
    );
    expect(screen.queryByRole('button', { name: '見積書.pdf' })).toBeNull();
  });

  it('U-44 FileBrowser の格子の表示は、同じ並びを名前のある一覧で出し、選んだ数を帯と読み上げの領域で伝える', async () => {
    const user = userEvent.setup();
    const onSelectedChange = vi.fn();
    renderInSite(
      <FileBrowser
        label="資料のファイル"
        view="grid"
        items={ITEMS}
        selectable
        onSelectedChange={onSelectedChange}
        bulkActions={(ids) => <button type="button">{`${String(ids.length)} 件を移す`}</button>}
      />,
    );
    const list = screen.getByRole('list', { name: '資料のファイル' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    expect(tileNames()).toEqual(['フォルダ アーカイブ', 'フォルダ 資料', 'ロゴ.png', '見積書.pdf']);
    // サムネイルは飾り（名前が横にある）
    expect(list.querySelector('img')).toHaveAttribute('alt', '');
    expect(list.querySelector('img')).toHaveAttribute('src', '/logo.png');

    await user.click(screen.getByRole('checkbox', { name: 'ロゴ.png' }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(['f2']);
    expect(screen.getByRole('status')).toHaveTextContent('1 件を選択中');
    expect(screen.getByRole('button', { name: '1 件を移す' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'すべて選択' })).toHaveProperty('indeterminate', true);

    await user.click(screen.getByRole('checkbox', { name: 'すべて選択' }));
    expect(onSelectedChange).toHaveBeenLastCalledWith(['d2', 'd1', 'f2', 'f1']);
    await user.click(screen.getByRole('button', { name: '選択を解除' }));
    expect(onSelectedChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByRole('status')).toHaveTextContent('選択を解除しました');
  });

  it('U-44 FileBrowser の項目のメニューは、名前を入れた「…」から開き、操作を返さなかった項目には出さない', async () => {
    const user = userEvent.setup();
    const onRename = vi.fn();
    renderInSite(
      <FileBrowser
        label="資料のファイル"
        view="grid"
        items={ITEMS}
        itemActions={(item) => (item.kind === 'folder' ? [] : [{ value: 'rename', label: '名前を変更', onSelect: () => onRename(item.id) }])}
      />,
    );
    expect(screen.queryByRole('button', { name: '資料 の操作' })).toBeNull();
    await user.click(screen.getByRole('button', { name: '見積書.pdf の操作' }));
    await user.click(screen.getByRole('menuitem', { name: '名前を変更' }));
    expect(onRename).toHaveBeenCalledWith('f1');
  });

  it('U-44 FileBrowser は、引いているものがファイルのときだけ受け皿を出し、落としたファイルを onDropFiles に渡す', () => {
    const onDropFiles = vi.fn();
    renderInSite(<FileBrowser label="資料のファイル" items={ITEMS} onDropFiles={onDropFiles} data-probe="files" />);
    const root = document.querySelector('[data-probe="files"]') as HTMLElement;
    expect(root).toHaveClass('g-files');
    const file = new File(['x'], 'memo.txt', { type: 'text/plain' });

    fireEvent.dragOver(root, { dataTransfer: { types: ['text/plain'], files: [] } });
    expect(root).not.toHaveAttribute('data-dragging');
    fireEvent.dragOver(root, { dataTransfer: { types: ['Files'], files: [file] } });
    expect(root).toHaveAttribute('data-dragging');
    // 受け皿は飾り。落とす操作の代わりは、利用側のボタンが持つ
    expect(root.querySelector('.g-files-drop')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.drop(root, { dataTransfer: { types: ['Files'], files: [file] } });
    expect(root).not.toHaveAttribute('data-dragging');
    expect(onDropFiles).toHaveBeenCalledWith([file]);
  });

  it('U-44 FileBrowser は読み込み中に骨組みを出し、項目が無いときは empty を出す', () => {
    const { rerender } = renderInSite(<FileBrowser label="資料のファイル" view="grid" items={[]} loading />);
    expect(screen.getByRole('list', { name: '資料のファイル' })).toHaveAttribute('aria-busy', 'true');
    rerender(
      <Site>
        <FileBrowser label="資料のファイル" view="grid" items={[]} empty="このフォルダは空です" />
      </Site>,
    );
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByText('このフォルダは空です')).toHaveClass('g-files-empty');
  });
});

describe('アップロードの一覧 / U-45', () => {
  const UPLOADS: UploadItem[] = [
    { id: 'u1', name: '見積書.pdf', size: 482_000, status: 'done' },
    { id: 'u2', name: '動画.mp4', size: 48_000_000, status: 'uploading', progress: 0.45 },
    { id: 'u3', name: '写真.heic', status: 'error', error: '20 MB を超えています' },
    { id: 'u4', name: 'メモ.txt', status: 'queued' },
  ];

  it('U-45 UploadList は進み具合のまとめを role="status" で伝え、送っている行に名前のある進捗を出す', () => {
    const { rerender } = render(<UploadList items={UPLOADS} data-probe="uploads" />);
    const group = screen.getByRole('group', { name: 'アップロード' });
    expect(group).toHaveAttribute('data-probe', 'uploads');
    expect(screen.getByRole('status')).toHaveTextContent('4 件中 1 件が完了、1 件が失敗');
    const bar = screen.getByRole('progressbar', { name: '動画.mp4' });
    expect(bar).toHaveAttribute('aria-valuenow', '45');
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    const rows = within(group).getAllByRole('listitem');
    expect(rows.map((row) => row.querySelector('.g-uploads-state')?.textContent)).toEqual(['完了', '45%', '失敗', '待機中']);
    expect(rows[1]).toHaveTextContent('48 MB');
    expect(rows[2]).toHaveTextContent('20 MB を超えています');

    // 割合が分からない間は「どれだけ進んだか分からない」進捗にし、段階を言葉で出す
    rerender(<UploadList items={[{ id: 'u2', name: '動画.mp4', status: 'uploading' }]} />);
    expect(screen.getByRole('progressbar', { name: '動画.mp4' })).not.toHaveAttribute('aria-valuenow');
    expect(document.querySelector('.g-uploads-state')).toHaveTextContent('アップロード中');
    // 空でも、読み上げの領域は置いたままにする
    rerender(<UploadList items={[]} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('U-45 UploadList のやめる・やり直す・消すボタンは名前にファイルの名前を持ち、押した行が消えたら、同じ位置の行へフォーカスを移す', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    function Harness(): ReactNode {
      const [items, setItems] = useState(UPLOADS);
      const drop = (id: string): void => setItems((current) => current.filter((item) => item.id !== id));
      return (
        <UploadList
          items={items}
          onCancel={drop}
          onRemove={drop}
          onRetry={(id) => {
            onRetry(id);
            setItems((current) => current.map((item) => (item.id === id ? { ...item, status: 'uploading', error: undefined } : item)));
          }}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByRole('button', { name: '見積書.pdf を取り除く' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '動画.mp4 のアップロードをやめる' })).toBeInTheDocument();

    // やり直すと、失敗の行は送っている行に変わり、押したボタンは消える。同じ行のやめるボタンへ移す
    await user.click(screen.getByRole('button', { name: '写真.heic をもう一度アップロード' }));
    expect(onRetry).toHaveBeenCalledWith('u3');
    expect(screen.getByRole('button', { name: '写真.heic のアップロードをやめる' })).toHaveFocus();

    // 行が消えたら、同じ位置に来た行へ移す
    await user.click(screen.getByRole('button', { name: '動画.mp4 のアップロードをやめる' }));
    expect(screen.getByRole('button', { name: '写真.heic のアップロードをやめる' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'メモ.txt のアップロードをやめる' }));
    expect(screen.getByRole('button', { name: '写真.heic のアップロードをやめる' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: '写真.heic のアップロードをやめる' }));
    await user.click(screen.getByRole('button', { name: '見積書.pdf を取り除く' }));
    // 最後の行が消えたら、一覧そのものへ移す
    expect(screen.getByRole('group', { name: 'アップロード' })).toHaveFocus();
  });
});

describe('ファイルの管理 / P-45', () => {
  function Drive(props: Partial<FileManagerPageProps>): ReactNode {
    const [path, setPath] = useState<FileFolder[]>([]);
    return (
      <FileManagerPage
        path={path}
        onNavigate={(id) => setPath(id === null ? [] : [{ id, name: ITEMS.find((item) => item.id === id)?.name ?? id }])}
        items={path.length === 0 ? ITEMS : INNER}
        {...props}
      />
    );
  }

  it('P-45 FileManagerPage は道筋と一覧のフォルダで移り、移ったらフォーカスを道筋のいまのフォルダへ移して、選んだ項目を外す', async () => {
    const user = userEvent.setup();
    renderInSite(<Drive onDelete={vi.fn()} data-probe="drive" />);
    expect(document.querySelector('[data-probe="drive"]')).toHaveClass('g-file-manager');
    expect(screen.getByRole('heading', { level: 1, name: 'ファイル' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'フォルダの場所' });
    expect(within(nav).getByText('すべてのファイル')).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('checkbox', { name: '見積書.pdf' }));
    expect(document.querySelector('.g-data-table-count')).toHaveTextContent('1 件を選択中');

    await user.click(screen.getByRole('button', { name: FOLDER }));
    expect(rowNames()).toEqual(['議事録.txt']);
    expect(within(nav).getByText('資料')).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByText('資料')).toHaveFocus();
    expect(document.querySelector('.g-data-table-count')).toBeNull();

    await user.click(within(nav).getByRole('button', { name: 'すべてのファイル' }));
    expect(rowNames()).toHaveLength(4);
    expect(within(nav).getByText('すべてのファイル')).toHaveFocus();
    expect(document.querySelector('.g-data-table-count')).toBeNull();
  });

  it('P-45 FileManagerPage のファイルの名前は、onOpenFile を渡したときだけ押せる。表示を格子にすると、並べ替えの選択を出す', async () => {
    const user = userEvent.setup();
    const onOpenFile = vi.fn();
    const onViewChange = vi.fn();
    const { rerender } = renderInSite(<Drive />);
    expect(screen.queryByRole('button', { name: '見積書.pdf' })).toBeNull();
    expect(screen.getByRole('button', { name: FOLDER })).toBeInTheDocument();
    // 操作を渡していなければ、選ぶ印も「…」も出さない
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button', { name: '見積書.pdf の操作' })).toBeNull();

    rerender(
      <Site>
        <Drive onOpenFile={onOpenFile} onViewChange={onViewChange} />
      </Site>,
    );
    await user.click(screen.getByRole('button', { name: '見積書.pdf' }));
    expect(onOpenFile).toHaveBeenCalledWith(ITEMS[0]);

    const tools = screen.getByRole('search', { name: '検索と表示' });
    expect(within(tools).queryByRole('combobox', { name: '並べ替え' })).toBeNull();
    await user.click(within(tools).getByRole('radio', { name: 'グリッド' }));
    expect(onViewChange).toHaveBeenCalledWith('grid');
    expect(screen.getByRole('list', { name: 'ファイル' })).toBeInTheDocument();
    await user.click(within(tools).getByRole('combobox', { name: '並べ替え' }));
    await user.click(screen.getByRole('option', { name: '大きい順' }));
    expect(tileNames()).toEqual(['フォルダ 資料', 'フォルダ アーカイブ', 'ロゴ.png', '見積書.pdf']);
  });

  it('P-45 FileManagerPage の「新しいフォルダ」と「名前を変更」は名前を聞く窓で、空のままは送らず、失敗は窓の中に出して閉じない', async () => {
    const user = userEvent.setup();
    const onCreateFolder = vi.fn<(name: string) => { error: string } | undefined>((name) => (name === '資料' ? { error: '同じ名前のフォルダがあります' } : undefined));
    const onRename = vi.fn();
    renderInSite(<Drive onCreateFolder={onCreateFolder} onRename={onRename} />);

    await user.click(screen.getByRole('button', { name: '新しいフォルダ' }));
    const dialog = screen.getByRole('dialog', { name: '新しいフォルダ' });
    const input = within(dialog).getByRole('textbox', { name: /フォルダの名前/ });
    expect(input).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: '作成' }));
    expect(onCreateFolder).not.toHaveBeenCalled();
    expect(input).toHaveAccessibleDescription('フォルダの名前を入力してください');
    expect(input).toHaveFocus();

    // Enter でも送れる。失敗は窓の中に出し、入力は残す
    await user.type(input, ' 資料 {Enter}');
    expect(onCreateFolder).toHaveBeenLastCalledWith('資料');
    await vi.waitFor(() => expect(within(dialog).getByRole('alert')).toHaveTextContent('同じ名前のフォルダがあります'));
    expect(dialog).toHaveAttribute('open');
    await user.clear(input);
    await user.type(input, '請求書{Enter}');
    await banner('フォルダ「請求書」を作成しました');
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(screen.getByRole('button', { name: '見積書.pdf の操作' }));
    await user.click(screen.getByRole('menuitem', { name: '名前を変更' }));
    const rename = screen.getByRole('dialog', { name: '「見積書.pdf」の名前を変更' });
    const name = within(rename).getByRole('textbox', { name: /新しい名前/ });
    expect(name).toHaveValue('見積書.pdf');
    await user.clear(name);
    await user.type(name, '見積書（改）.pdf');
    await user.click(within(rename).getByRole('button', { name: '保存' }));
    expect(onRename).toHaveBeenCalledWith(ITEMS[0], '見積書（改）.pdf');
    await banner('名前を「見積書（改）.pdf」に変更しました');
  });

  it('P-45 FileManagerPage の名前を聞く窓は、返事を待つ間は Esc でもキャンセルでも閉じさせず、同じ名前を 2 度送らせない', async () => {
    const user = userEvent.setup();
    let finish: () => void = () => undefined;
    const onCreateFolder = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    renderInSite(<Drive onCreateFolder={onCreateFolder} />);
    await user.click(screen.getByRole('button', { name: '新しいフォルダ' }));
    const dialog = screen.getByRole('dialog', { name: '新しいフォルダ' });
    const cancel = within(dialog).getByRole('button', { name: 'キャンセル' });
    expect(cancel).not.toHaveAttribute('aria-disabled');
    await user.type(within(dialog).getByRole('textbox', { name: /フォルダの名前/ }), '請求書{Enter}');
    expect(onCreateFolder).toHaveBeenCalledTimes(1);

    await vi.waitFor(() => expect(cancel).toHaveAttribute('aria-disabled', 'true'));
    await user.click(cancel);
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(dialog).toHaveAttribute('open');
    await vi.waitFor(() => expect(dialog.querySelector(':scope > [role="status"]')).toHaveTextContent('処理中'));

    await act(async () => {
      finish();
      await Promise.resolve();
    });
    await banner('フォルダ「請求書」を作成しました');
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onCreateFolder).toHaveBeenCalledTimes(1);
  });

  it('P-45 FileManagerPage の削除は、名前か数を入れた文で確かめてから呼び、済んだら数を知らせて選択を外す', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    renderInSite(<Drive onDelete={onDelete} />);

    await user.click(screen.getByRole('button', { name: '見積書.pdf の操作' }));
    await user.click(screen.getByRole('menuitem', { name: '削除' }));
    const one = screen.getByRole('dialog', { name: '「見積書.pdf」を削除しますか' });
    expect(one).toHaveAccessibleDescription(/この操作は取り消せません/);
    await user.click(within(one).getByRole('button', { name: 'キャンセル' }));
    expect(onDelete).not.toHaveBeenCalled();

    await user.click(screen.getByRole('checkbox', { name: '見積書.pdf' }));
    await user.click(screen.getByRole('checkbox', { name: FOLDER }));
    await user.click(within(document.querySelector('.g-data-table-bulk') as HTMLElement).getByRole('button', { name: '削除' }));
    const many = screen.getByRole('dialog', { name: '2 件を削除しますか' });
    await user.click(within(many).getByRole('button', { name: '削除' }));
    expect(onDelete).toHaveBeenCalledWith([ITEMS[0], ITEMS[1]]);
    await banner('2 件を削除しました');
    expect(document.querySelector('.g-data-table-count')).toBeNull();
  });

  it('P-45 FileManagerPage は、選んだ項目が items から消えたら、選択からも外す（0 件の削除を確かめさせない）', async () => {
    const user = userEvent.setup();
    const props = { onNavigate: vi.fn(), onDelete: vi.fn() };
    const { rerender } = renderInSite(<FileManagerPage items={ITEMS} {...props} />);
    await user.click(screen.getByRole('checkbox', { name: '見積書.pdf' }));
    await user.click(screen.getByRole('checkbox', { name: 'ロゴ.png' }));
    expect(document.querySelector('.g-data-table-count')).toHaveTextContent('2 件を選択中');
    // 見積書.pdf が、ほかの操作（移す・ほかの人の削除）で一覧から消えた
    rerender(
      <Site>
        <FileManagerPage items={ITEMS.filter((item) => item.id !== 'f1')} {...props} />
      </Site>,
    );
    expect(document.querySelector('.g-data-table-count')).toHaveTextContent('1 件を選択中');
    await user.click(within(document.querySelector('.g-data-table-bulk') as HTMLElement).getByRole('button', { name: '削除' }));
    expect(screen.getByRole('dialog', { name: '「ロゴ.png」を削除しますか' })).toBeInTheDocument();
  });

  it('P-45 FileManagerPage の窓の題は、閉じた後も開いていたときのまま（閉じる動きの間に、別の文に変わらない）', async () => {
    const user = userEvent.setup();
    renderInSite(<Drive onCreateFolder={vi.fn()} onRename={vi.fn()} onDelete={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: '見積書.pdf の操作' }));
    await user.click(screen.getByRole('menuitem', { name: '削除' }));
    const confirm = screen.getByRole('dialog', { name: '「見積書.pdf」を削除しますか' });
    await user.click(within(confirm).getByRole('button', { name: 'キャンセル' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // 閉じる動きの間に「0 件を削除しますか」へ変わらない（閉じた窓の中身は、閉じる動きの間に見えていたもの）
    expect(confirm).toHaveTextContent('「見積書.pdf」を削除しますか');

    await user.click(screen.getByRole('button', { name: '見積書.pdf の操作' }));
    await user.click(screen.getByRole('menuitem', { name: '名前を変更' }));
    const rename = screen.getByRole('dialog', { name: '「見積書.pdf」の名前を変更' });
    await user.click(within(rename).getByRole('button', { name: 'キャンセル' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(rename).toHaveTextContent('「見積書.pdf」の名前を変更');
    expect(within(rename).getByRole('button', { name: '保存', hidden: true })).toBeInTheDocument();

    // 次に「新しいフォルダ」で開けば、その題と空の欄になる
    await user.click(screen.getByRole('button', { name: '新しいフォルダ' }));
    expect(within(screen.getByRole('dialog', { name: '新しいフォルダ' })).getByRole('textbox', { name: /フォルダの名前/ })).toHaveValue('');
  });

  it('P-45 FileManagerPage の格子は、表で選んだ並び（選択に無い列・逆の向き）を引き継がず、並べ替えの選択が言うとおりに並べる', async () => {
    const user = userEvent.setup();
    renderInSite(<Drive />);
    const tools = screen.getByRole('search', { name: '検索と表示' });
    // 表で名前を降順に（はじめは昇順）
    await user.click(screen.getByRole('button', { name: '名前' }));
    expect(screen.getByRole('columnheader', { name: '名前' })).toHaveAttribute('aria-sort', 'descending');
    await user.click(within(tools).getByRole('radio', { name: 'グリッド' }));
    // 選択は「名前順」と言うので、名前の昇順で並べる
    expect(within(tools).getByRole('combobox', { name: '並べ替え' })).toHaveTextContent('名前順');
    expect(tileNames()).toEqual(['フォルダ アーカイブ', 'フォルダ 資料', 'ロゴ.png', '見積書.pdf']);
    // 選択に無い列（種類）で並べた後も同じ
    await user.click(within(tools).getByRole('radio', { name: 'リスト' }));
    await user.click(screen.getByRole('button', { name: '種類' }));
    await user.click(within(tools).getByRole('radio', { name: 'グリッド' }));
    expect(within(tools).getByRole('combobox', { name: '並べ替え' })).toHaveTextContent('名前順');
    expect(tileNames()).toEqual(['フォルダ アーカイブ', 'フォルダ 資料', 'ロゴ.png', '見積書.pdf']);
    // 表に戻れば、表で選んだ並びのまま
    await user.click(within(tools).getByRole('radio', { name: 'リスト' }));
    expect(screen.getByRole('columnheader', { name: '種類' })).toHaveAttribute('aria-sort', 'ascending');
  });

  it('P-45 FileManagerPage の容量は、上限を超えていても、使っている量をそのまま書く（上限に丸めて「10 GB のうち 10 GB」と言わない）', () => {
    renderInSite(<Drive usage={{ used: 12_000_000_000, total: 10_000_000_000 }} />);
    const bar = screen.getByRole('progressbar', { name: '使用中の容量' });
    expect(bar).toHaveAttribute('aria-valuetext', '10 GB のうち 12 GB を使用中');
    expect(document.querySelector('.g-file-manager-usage')).toHaveTextContent('10 GB のうち 12 GB を使用中');
  });

  it('P-45 FileManagerPage の「アップロード」は選んだファイルを渡し、進み具合と容量を名前のある形で出す', async () => {
    const user = userEvent.setup();
    const onUpload = vi.fn();
    renderInSite(
      <Drive
        onUpload={onUpload}
        accept=".pdf,image/*"
        uploads={[{ id: 'u1', name: '動画.mp4', status: 'uploading', progress: 0.5 }]}
        usage={{ used: 4_200_000_000, total: 10_000_000_000 }}
        search="見積"
        onSearch={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'アップロード' })).toBeInTheDocument();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute('accept', '.pdf,image/*');
    expect(input).toHaveAttribute('aria-hidden', 'true');
    const file = new File(['x'], '請求書.pdf', { type: 'application/pdf' });
    await user.upload(input, file);
    expect(onUpload).toHaveBeenCalledWith([file]);
    // 同じファイルを続けて選べるよう、欄は空に戻す
    expect(input.value).toBe('');

    expect(screen.getByRole('progressbar', { name: '動画.mp4' })).toHaveAttribute('aria-valuenow', '50');
    expect(screen.getByRole('progressbar', { name: '使用中の容量' })).toHaveAttribute('aria-valuetext', '10 GB のうち 4.2 GB を使用中');
    expect(screen.getByRole('searchbox', { name: 'ファイルを検索' })).toHaveValue('見積');
  });

  it('P-45 FileManagerPage は、探した言葉に合うものが無いときと、フォルダが空のときを言い分ける', () => {
    const { rerender } = renderInSite(<FileManagerPage onNavigate={vi.fn()} items={[]} search="見積" onSearch={vi.fn()} empty="ファイルを置いてください" />);
    expect(screen.getByText('条件に合うファイルはありません')).toBeInTheDocument();
    rerender(
      <Site>
        <FileManagerPage onNavigate={vi.fn()} items={[]} empty="ファイルを置いてください" />
      </Site>,
    );
    expect(screen.getByText('ファイルを置いてください')).toBeInTheDocument();
  });
});

describe('CSV の取り込み / P-46', () => {
  const FIELDS: ImportField[] = [
    { key: 'company', label: '会社名', required: true },
    {
      key: 'email',
      label: 'メール',
      aliases: ['メールアドレス', 'email'],
      validate: (value) => (/^\S+@\S+$/.test(value) ? null : 'メールアドレスの形式が正しくありません'),
    },
    { key: 'seats', label: '席数' },
  ];
  const CSV = ['会社名,ＥＭＡＩＬ,席数', '山田商店,yamada@example.com, 12 ', ',sato@example.com,3', '鈴木物産,not-an-email,5', '"高橋, 工業",takahashi@example.com,8'].join('\r\n');
  const csv = (text: string, name = 'customers.csv'): File => new File([text], name, { type: 'text/csv' });

  const renderImport = (props: Partial<ImportPageProps> = {}) => renderInSite(<ImportPage title="顧客を取り込む" fields={FIELDS} onImport={vi.fn()} {...props} />);

  /** 段の頭の文（読み込んだ行の数・取り込める行の数）。文節の器に分かれるので、要素の文字で確かめる。 */
  const note = (): Element | null => document.querySelector('.g-import-note');

  const choose = async (user: ReturnType<typeof userEvent.setup>, file: File): Promise<void> => {
    await user.upload(screen.getByLabelText(/CSV ファイル/), file);
  };

  it('P-46 ImportPage はファイルを読むと、列を見出しの名前で対応づけて、次の段の見出しへフォーカスを移す', async () => {
    const user = userEvent.setup();
    renderImport({ 'data-probe': 'import' } as Partial<ImportPageProps>);
    expect(document.querySelector('[data-probe="import"]')).toHaveClass('g-import');
    const steps = screen.getByRole('list', { name: '取り込みの手順' });
    expect(within(steps).getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByRole('heading', { level: 2, name: 'ファイルを選ぶ' })).toBeInTheDocument();
    // 取り込める項目を、必須の印と一緒に先に見せる
    expect(document.querySelector('.g-import-fields')).toHaveTextContent('取り込める項目会社名必須メール席数');

    await choose(user, csv(CSV));
    const heading = await screen.findByRole('heading', { level: 2, name: '列を対応づける' });
    expect(heading).toHaveFocus();
    expect(note()).toHaveTextContent('「customers.csv」から 4 行を読み込みました。項目ごとに、ファイルの列を選びます。');
    // 見出しは、別名と、全角と半角・大文字と小文字の違いを越えて当てる
    expect(screen.getByRole('combobox', { name: /会社名/ })).toHaveTextContent('会社名（例: 山田商店）');
    expect(screen.getByRole('combobox', { name: /メール/ })).toHaveTextContent('ＥＭＡＩＬ（例: yamada@example.com）');
    expect(screen.getByRole('combobox', { name: /席数/ })).toHaveTextContent('席数（例: 12）');

    // 戻っても、選んだファイルと対応づけは残り、選び直さずに進める
    await user.click(screen.getByRole('button', { name: '戻る' }));
    expect(screen.getByRole('heading', { level: 2, name: 'ファイルを選ぶ' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: '次へ' }));
    expect(screen.getByRole('combobox', { name: /会社名/ })).toHaveTextContent('会社名（例: 山田商店）');
  });

  it('P-46 ImportPage は、必須の項目の列を選んでいないと、直す所のまとめへフォーカスを移して先へ進めない', async () => {
    const user = userEvent.setup();
    renderImport();
    await choose(user, csv('name,mail\n山田商店,yamada@example.com'));
    await screen.findByRole('heading', { level: 2, name: '列を対応づける' });
    const company = screen.getByRole('combobox', { name: /会社名/ });
    expect(company).toHaveTextContent('取り込まない');
    // 押すまでは、足りない所を責めない
    expect(screen.queryByRole('alert')).toBeNull();

    await user.click(screen.getByRole('button', { name: '次へ' }));
    const summary = document.querySelector('.g-form-summary') as HTMLElement;
    expect(summary).toHaveFocus();
    expect(within(summary).getByRole('link', { name: '会社名に対応する列を選んでください' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: '列を対応づける' })).toBeInTheDocument();
    await user.click(within(summary).getByRole('link', { name: '会社名に対応する列を選んでください' }));
    expect(company).toHaveFocus();

    await user.click(company);
    await user.click(screen.getByRole('option', { name: 'name（例: 山田商店）' }));
    await user.click(screen.getByRole('button', { name: '次へ' }));
    expect(screen.getByRole('heading', { level: 2, name: '内容を確かめる' })).toHaveFocus();
    expect(note()).toHaveTextContent('1 行のうち 1 行を取り込めます。');

    // 一度進んだ後は、押しても状態が変わらない（描き直しが起きない）。それでも、その場でまとめへ移す
    await user.click(screen.getByRole('button', { name: '戻る' }));
    await user.click(screen.getByRole('combobox', { name: /会社名/ }));
    await user.click(screen.getByRole('option', { name: '取り込まない' }));
    await user.click(screen.getByRole('button', { name: '次へ' }));
    expect(document.querySelector('.g-form-summary')).toHaveFocus();
    expect(screen.getByRole('heading', { level: 2, name: '列を対応づける' })).toBeInTheDocument();
  });

  it('P-46 ImportPage の確かめる段は、直す所のある行を行の番号・項目・理由で出し、直す所の無い行だけを渡す', async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    renderImport({ onImport, doneActions: <a href="/app/customers">顧客の一覧へ</a> });
    await choose(user, csv(CSV));
    await screen.findByRole('heading', { level: 2, name: '列を対応づける' });
    await user.click(screen.getByRole('button', { name: '次へ' }));

    expect(note()).toHaveTextContent('4 行のうち 2 行を取り込めます。');
    const issues = screen.getByRole('table', { name: '直す所のある行（2 行）' });
    expect([...issues.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['3 行目', '会社名', '値がありません'],
      ['4 行目', 'メール', 'メールアドレスの形式が正しくありません'],
    ]);
    const preview = screen.getByRole('table', { name: '取り込む内容（はじめの 2 行）' });
    expect([...preview.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['山田商店', 'yamada@example.com', '12'],
      ['高橋, 工業', 'takahashi@example.com', '8'],
    ]);

    await user.click(screen.getByRole('button', { name: '2 行を取り込む' }));
    expect(onImport).toHaveBeenCalledWith([
      { company: '山田商店', email: 'yamada@example.com', seats: '12' },
      { company: '高橋, 工業', email: 'takahashi@example.com', seats: '8' },
    ]);
    const done = await screen.findByRole('heading', { level: 2, name: '2 行を取り込みました' });
    expect(done).toHaveFocus();
    expect(screen.getByRole('link', { name: '顧客の一覧へ' })).toBeInTheDocument();
    // 完了の段に着いたら、4 つの段をどれも済んだ印にする
    expect(document.querySelectorAll('.g-steps [aria-current]')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: '別のファイルを取り込む' }));
    expect(screen.getByRole('heading', { level: 2, name: 'ファイルを選ぶ' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: '次へ' })).toBeNull();
  });

  it('P-46 ImportPage は、取り込みが失敗したら確かめる段に理由を出し、サーバーで弾かれた行は完了の段にファイルの行の番号で出す', async () => {
    const user = userEvent.setup();
    const onImport = vi
      .fn<NonNullable<ImportPageProps['onImport']>>()
      .mockResolvedValueOnce({ error: 'サーバーが混み合っています' })
      .mockResolvedValueOnce({ failures: [{ index: 1, message: '同じ会社が登録されています' }] });
    renderImport({ onImport });
    await choose(user, csv(CSV));
    await screen.findByRole('heading', { level: 2, name: '列を対応づける' });
    await user.click(screen.getByRole('button', { name: '次へ' }));

    await user.click(screen.getByRole('button', { name: '2 行を取り込む' }));
    await vi.waitFor(() => expect(screen.getByText('サーバーが混み合っています')).toBeInTheDocument());
    expect(screen.getByRole('heading', { level: 2, name: '内容を確かめる' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '2 行を取り込む' }));
    await screen.findByRole('heading', { level: 2, name: '1 行を取り込みました' });
    expect(document.querySelector('.g-banner')).toHaveTextContent('1 行は取り込めませんでした');
    const failures = screen.getByRole('table', { name: '1 行は取り込めませんでした' });
    expect([...failures.querySelectorAll('tbody tr')].map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([['5 行目', '同じ会社が登録されています']]);
  });

  it('P-46 ImportPage は、行が無いファイルと多すぎるファイルを、ファイルを選ぶ段で断る', async () => {
    const user = userEvent.setup();
    renderImport({ maxRows: 3 });
    await choose(user, csv(''));
    await vi.waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('ファイルに行がありません。'));
    await choose(user, csv(CSV, 'many.csv'));
    await vi.waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('一度に取り込めるのは 3 行までです。ファイルを分けてください。'));
    expect(screen.getByRole('heading', { level: 2, name: 'ファイルを選ぶ' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '次へ' })).toBeNull();
  });

  it('P-46 ImportPage は、「1 行目は見出し」を外して行が maxRows を超えたら、確かめる段へ進めずに理由を出す', async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    renderImport({ onImport, maxRows: 2 });
    // 見出しを除くと 2 行なので、ファイルを選ぶ段は通る
    await choose(user, csv('会社名,メール,席数\n山田商店,yamada@example.com,12\n佐藤商会,sato@example.com,3'));
    await screen.findByRole('heading', { level: 2, name: '列を対応づける' });
    await user.click(screen.getByRole('checkbox', { name: '1 行目は見出し' }));
    expect(note()).toHaveTextContent('3 行を読み込みました');
    await user.click(screen.getByRole('button', { name: '次へ' }));
    expect(screen.getByRole('alert')).toHaveTextContent('一度に取り込めるのは 2 行までです。ファイルを分けてください。');
    expect(screen.getByRole('heading', { level: 2, name: '列を対応づける' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /行を取り込む/ })).toBeNull();
    // 見出しに戻せば 2 行なので、進める
    await user.click(screen.getByRole('checkbox', { name: '1 行目は見出し' }));
    expect(screen.queryByRole('alert')).toBeNull();
    await user.click(screen.getByRole('button', { name: '次へ' }));
    expect(screen.getByRole('heading', { level: 2, name: '内容を確かめる' })).toBeInTheDocument();
  });

  it('P-46 ImportPage は、全部の欄が空の行（表計算ソフトが付ける「,,」だけの行）を取り込む行に数えず、直す所にも出さない。残りの行の番号は変えない', async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    renderImport({ onImport, maxRows: 3 });
    await choose(user, csv(['会社名,メール,席数', '山田商店,yamada@example.com,12', ',,', ',sato@example.com,3', '鈴木物産,suzuki@example.com,5', ',,', ' , ,'].join('\r\n')));
    await screen.findByRole('heading', { level: 2, name: '列を対応づける' });
    // 空の行は数えない（6 行ではなく 3 行。maxRows にも数えない）
    expect(note()).toHaveTextContent('「customers.csv」から 3 行を読み込みました。');
    await user.click(screen.getByRole('button', { name: '次へ' }));
    expect(note()).toHaveTextContent('3 行のうち 2 行を取り込めます');
    // 直す所は、値の欠けた行だけ。番号は、空の行を数えたファイルの中の位置のまま
    const issues = screen.getByRole('table', { name: '直す所のある行（1 行）' });
    expect([...issues.querySelectorAll('tbody tr')].map((row) => row.textContent)).toEqual(['4 行目会社名値がありません']);
    await user.click(screen.getByRole('button', { name: '2 行を取り込む' }));
    expect(onImport).toHaveBeenCalledWith([
      { company: '山田商店', email: 'yamada@example.com', seats: '12' },
      { company: '鈴木物産', email: 'suzuki@example.com', seats: '5' },
    ]);
  });

  it('P-46 ImportPage は、見出しの無いファイルを、項目の並びのとおりに左から対応づけ、行の番号を 1 から数える', async () => {
    const user = userEvent.setup();
    const onImport = vi.fn();
    renderImport({ onImport });
    await choose(user, csv('山田商店,yamada@example.com,12\n,sato@example.com,3'));
    await screen.findByRole('heading', { level: 2, name: '列を対応づける' });
    expect(screen.getByRole('combobox', { name: /会社名/ })).toHaveTextContent('取り込まない');

    await user.click(screen.getByRole('checkbox', { name: '1 行目は見出し' }));
    expect(note()).toHaveTextContent('「customers.csv」から 2 行を読み込みました。項目ごとに、ファイルの列を選びます。');
    expect(screen.getByRole('combobox', { name: /会社名/ })).toHaveTextContent('列 1（例: 山田商店）');
    expect(screen.getByRole('combobox', { name: /席数/ })).toHaveTextContent('列 3（例: 12）');

    await user.click(screen.getByRole('button', { name: '次へ' }));
    const issues = screen.getByRole('table', { name: '直す所のある行（1 行）' });
    expect(issues.querySelector('tbody tr')).toHaveTextContent('2 行目会社名値がありません');
    await user.click(screen.getByRole('button', { name: '1 行を取り込む' }));
    expect(onImport).toHaveBeenCalledWith([{ company: '山田商店', email: 'yamada@example.com', seats: '12' }]);
  });
});
