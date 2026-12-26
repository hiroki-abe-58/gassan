import { useEffect, useRef, useState, type ReactNode } from 'react';

import { ButtonLink, FileManagerPage, ImportPage, toCsv, toast, type FileEntry, type ImportField, type UploadItem } from '@genelab/gassan';

import { fmt, useT } from '../i18n';
import { minutesAgo, preview, wait } from './shared';

const DAY = 24 * 60;
const GB = 1_000_000_000;
/** 見本のサーバーが受け取れる大きさ。超えるファイルは失敗にする。 */
const MAX_UPLOAD = 20_000_000;
/** 見本の外で使っている容量（合わせて 10 GB のうち 4 GB 強を使っていることにする）。 */
const USED_ELSEWHERE = 4.19 * GB;

type FileKind = 'pdf' | 'doc' | 'image' | 'sheet' | 'text' | 'other';
type NameKey = 'contracts' | 'design' | 'estimate' | 'minutes' | 'storefront' | 'sales' | 'memo' | 'nda' | 'master' | 'logo' | 'banner';

/** 見本の中の項目。parent は入っているフォルダ（null はいちばん上）。 */
interface FileNode extends FileEntry {
  parent: string | null;
}

const KIND_OF_EXTENSION: Record<string, FileKind> = {
  pdf: 'pdf',
  doc: 'doc',
  docx: 'doc',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  webp: 'image',
  xlsx: 'sheet',
  csv: 'sheet',
  txt: 'text',
};
const kindOf = (name: string): FileKind => KIND_OF_EXTENSION[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'other';

/** 画像の見本（色の面に山と日）。本物の画像の代わりに、格子の表示の小さい画像にする。 */
const picture = (ground: string, shape: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="${ground}"/><circle cx="116" cy="40" r="16" fill="${shape}"/><path d="M0 120 50 60l34 36 24-22 52 46Z" fill="${shape}" opacity=".75"/></svg>`,
  )}`;

const PICTURES: Partial<Record<NameKey, string>> = {
  storefront: picture('#dbe7f3', '#3b6ea5'),
  logo: picture('#f3e6d8', '#b0662a'),
  banner: picture('#e2efdf', '#3f7d4e'),
};

/** 見本の項目: 名前の鍵・入っているフォルダ・大きさ（フォルダは 0）・変えたのが何分前か。名前は言語ごと。 */
const SEEDS: readonly (readonly [NameKey, NameKey | null, number, number])[] = [
  ['contracts', null, 0, 3 * DAY],
  ['design', null, 0, 9 * DAY],
  ['estimate', null, 1_240_000, 90],
  ['minutes', null, 86_000, 26 * 60],
  ['storefront', null, 3_400_000, 2 * DAY],
  ['sales', null, 412_000, 5 * DAY],
  ['memo', null, 2_100, 12 * DAY],
  ['nda', 'contracts', 310_000, 20 * DAY],
  ['master', 'contracts', 780_000, 41 * DAY],
  ['logo', 'design', 96_000, 7 * DAY],
  ['banner', 'design', 1_800_000, 8 * DAY],
];

/** 消す項目と、その中身を除く。 */
function without(nodes: FileNode[], ids: ReadonlySet<string>): FileNode[] {
  const kept = nodes.filter((node) => !ids.has(node.id));
  const inside = new Set(kept.filter((node) => node.parent !== null && ids.has(node.parent)).map((node) => node.id));
  return inside.size === 0 ? kept : without(kept, inside);
}

/**
 * ファイルの管理（P-45）。サーバーの代わりに見本の中でフォルダの木を持ち、フォルダを移る・探すと少し待ってから中身を返す。
 * アップロードは 1 つずつ進め、済んだら、選んだときにいたフォルダへ入れる。20 MB を超えるファイルは失敗にする。
 */
export function FilesContent(): ReactNode {
  const s = useT().files.samples.files;
  const [nodes, setNodes] = useState<FileNode[]>(() =>
    SEEDS.map(([key, parent, size, minutes]): FileNode => {
      const shared = { id: key, name: s.names[key], parent, modified: minutesAgo(minutes) };
      return size === 0 ? { ...shared, kind: 'folder' } : { ...shared, size, thumbnail: PICTURES[key] };
    }),
  );
  const [pathIds, setPathIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const serial = useRef(0);
  /** 送っているファイルの入れ先（選んだときにいたフォルダ）。 */
  const targets = useRef(new Map<string, string | null>());

  const folderId = pathIds.at(-1) ?? null;
  // 一覧に出している中身の条件。フォルダか探す言葉が変わってから届くまでが読み込み中
  const wanted = `${folderId ?? ''}\n${search}`;
  const [shown, setShown] = useState(wanted);
  useEffect(() => {
    const timer = setTimeout(() => setShown(wanted), 350);
    return () => clearTimeout(timer);
  }, [wanted]);

  // 1 つずつ進める。済んだら一覧に足す
  useEffect(() => {
    const active = uploads.find((item) => item.status === 'uploading') ?? uploads.find((item) => item.status === 'queued');
    if (!active) return undefined;
    const timer = setTimeout(() => {
      const progress = (active.progress ?? 0) + 0.25;
      const next: UploadItem = progress >= 1 ? { ...active, status: 'done', progress: undefined } : { ...active, status: 'uploading', progress };
      setUploads((current) => current.map((item) => (item.id === active.id ? next : item)));
      if (next.status !== 'done') return;
      const parent = targets.current.get(active.id) ?? null;
      setNodes((current) => [...current, { id: `file-${active.id}`, name: active.name, parent, size: active.size, modified: new Date().toISOString() }]);
    }, 400);
    return () => clearTimeout(timer);
  }, [uploads]);

  // 種類の名前は、名前の拡張子から付ける（名前を変えたら付け直る）
  const inFolder = nodes
    .filter((node) => node.parent === folderId)
    .map((node): FileNode => ({ ...node, type: node.kind === 'folder' ? s.types.folder : s.types[kindOf(node.name)] }));
  const needle = search.trim().toLowerCase();
  const taken = (name: string, except?: string): boolean => inFolder.some((node) => node.id !== except && node.name === name);
  const dropUpload = (id: string): void => setUploads((current) => current.filter((item) => item.id !== id));

  return (
    <FileManagerPage
      description={s.description}
      path={pathIds.map((id) => ({ id, name: nodes.find((node) => node.id === id)?.name ?? '' }))}
      onNavigate={(id) => {
        // 道筋のフォルダならそこまで戻り、一覧のフォルダなら 1 つ進む
        const index = id === null ? -1 : pathIds.indexOf(id);
        setPathIds(id === null ? [] : index >= 0 ? pathIds.slice(0, index + 1) : [...pathIds, id]);
        setSearch('');
      }}
      items={needle === '' ? inFolder : inFolder.filter((node) => node.name.toLowerCase().includes(needle))}
      loading={shown !== wanted}
      search={search}
      onSearch={setSearch}
      onOpenFile={(item) => toast(fmt(s.opened, item.name))}
      onUpload={(files) => {
        const added = files.map((file): UploadItem => {
          serial.current += 1;
          const id = String(serial.current);
          targets.current.set(id, folderId);
          return file.size > MAX_UPLOAD
            ? { id, name: file.name, size: file.size, status: 'error', error: s.tooLarge }
            : { id, name: file.name, size: file.size, status: 'queued' };
        });
        setUploads((current) => [...current, ...added]);
      }}
      uploads={uploads}
      onUploadCancel={dropUpload}
      onUploadRemove={dropUpload}
      onCreateFolder={async (name) => {
        await wait(400);
        if (taken(name)) return { error: s.duplicate };
        serial.current += 1;
        const id = `folder-${String(serial.current)}`;
        setNodes((current) => [...current, { id, name, kind: 'folder', parent: folderId, modified: new Date().toISOString() }]);
        return undefined;
      }}
      onRename={async (item, name) => {
        await wait(400);
        if (taken(name, item.id)) return { error: s.duplicate };
        setNodes((current) => current.map((node) => (node.id === item.id ? { ...node, name } : node)));
        return undefined;
      }}
      onDelete={async (items) => {
        await wait(400);
        const ids = new Set(items.map((item) => item.id));
        setNodes((current) => without(current, ids));
        return undefined;
      }}
      itemActions={(item) => (item.kind === 'folder' ? [] : [{ value: 'download', label: s.download, onSelect: () => toast.success(fmt(s.downloaded, item.name)) }])}
      usage={{ used: USED_ELSEWHERE + nodes.reduce((sum, node) => sum + (node.size ?? 0), 0), total: 10 * GB }}
    />
  );
}

const EMAIL = /^\S+@\S+\.\S+$/;
/** プランの名前は商品の名前なので、どの言語でも同じ。 */
const PLAN_NAMES = ['free', 'pro', 'business'];

/**
 * CSV の取り込み（P-46）。顧客の一覧（P-41）から来る。見本のサーバーは、同じ名前の会社が登録されている行を弾く
 * （雛形のファイルの 2 社は登録されていないので、そのまま取り込める）。
 */
export function ImportContent(): ReactNode {
  const { files, business } = useT();
  const s = files.samples.import;
  const registered = business.samples.customers.names;
  const fields: ImportField[] = [
    { key: 'company', label: s.fields.company, required: true, aliases: s.aliases.company },
    { key: 'email', label: s.fields.email, aliases: s.aliases.email, validate: (value) => (EMAIL.test(value) ? null : s.emailInvalid) },
    { key: 'plan', label: s.fields.plan, validate: (value) => (PLAN_NAMES.includes(value.toLowerCase()) ? null : s.planInvalid) },
    { key: 'seats', label: s.fields.seats, aliases: s.aliases.seats, validate: (value) => (/^[1-9]\d*$/.test(value) ? null : s.seatsInvalid) },
  ];
  const template = toCsv([
    fields.map((field) => field.label),
    [s.newCompanies[0], 'info@example.com', 'Pro', 12],
    [s.newCompanies[1], 'hello@example.com', 'Free', 3],
  ]);
  return (
    <ImportPage
      title={s.title}
      description={s.description}
      breadcrumbs={[{ label: business.samples.nav.customers, href: preview('app-customers') }, { label: s.title }]}
      fields={fields}
      templateHref={`data:text/csv;charset=utf-8,${encodeURIComponent(template)}`}
      maxRows={1000}
      onImport={async (rows) => {
        await wait(700);
        return { failures: rows.flatMap((row, index) => (registered.includes(row.company ?? '') ? [{ index, message: s.duplicate }] : [])) };
      }}
      doneActions={
        <ButtonLink href={preview('app-customers')} variant="primary">
          {s.back}
        </ButtonLink>
      }
    />
  );
}
