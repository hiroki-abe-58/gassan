import { useEffect, useRef, useState, type ReactNode } from 'react';

import { ModalBody } from '../body';
import { Button } from '../button';
import { ModalSegmented } from '../choices';
import type { DataTableSort } from '../data-table';
import { Progress } from '../feedback';
import { ModalField } from '../fields';
import { FileBrowser, type FileBrowserView, type FileEntry } from '../file-browser';
import { ModalButton, ModalFooter } from '../footer';
import { ModalHeader, ModalTitle } from '../header';
import { ModalInput } from '../inputs';
import { formatBytes } from '../internal/bytes';
import { Icon } from '../internal/icons';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { useLabels } from '../labels';
import type { MenuEntry } from '../overlay';
import { PageHeader } from '../page-header';
import { ModalRoot } from '../root';
import { ModalSelect } from '../select';
import { UploadList, type UploadItem } from '../upload-list';
import { FormError, runAction, type SubmitResult } from './form';
import { commonLabels, fileManagerLabels } from './labels';
import { CancelButton, ConfirmDialog, SearchForm, pendingDismiss, presentIds, useLast, useNotice } from './page-parts';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** フォルダ（道筋の 1 つ）。 */
export interface FileFolder {
  id: string;
  name: string;
}

export interface FileManagerPageProps extends DataAttributes {
  /** 既定 labels.fileManager.title（「ファイル」）。 */
  title?: ReactNode;
  description?: ReactNode;
  /** いまのフォルダまでの道筋（上から順）。空なら一番上。 */
  path?: readonly FileFolder[];
  /** フォルダへ移る（道筋のフォルダ・一覧のフォルダの名前を押したとき）。null は一番上。 */
  onNavigate: (folderId: string | null) => void;
  /** いまのフォルダの中身。探す・フォルダを移る処理は利用側（サーバー）で行う。 */
  items: readonly FileEntry[];
  /** 読み込み中。フォルダを移ったら、中身が届くまで true にする。 */
  loading?: boolean;
  /** ファイルの名前を押したとき（中身を見せる・ダウンロードする）。渡さなければ、ファイルの名前は押せない文になる。 */
  onOpenFile?: (item: FileEntry) => void;
  /** 表（list）か、格子（grid）。 */
  view?: FileBrowserView;
  defaultView?: FileBrowserView;
  onViewChange?: (view: FileBrowserView) => void;
  /** いま探している言葉。 */
  search?: string;
  /** 探す欄を送ったとき。渡すと探す欄を出す。 */
  onSearch?: (text: string) => void;
  /** アップロードするファイルを選んだとき（ボタンでも、一覧に落としても）。渡すと「アップロード」を出す。 */
  onUpload?: (files: File[]) => void;
  /** 選べるファイルの種類（input の accept）。 */
  accept?: string;
  /** アップロードの進み具合。渡すと一覧の下に出す。 */
  uploads?: readonly UploadItem[];
  onUploadCancel?: (id: string) => void;
  onUploadRetry?: (id: string) => void;
  onUploadRemove?: (id: string) => void;
  /** フォルダを作る。渡すと「新しいフォルダ」を出す。失敗の文（同じ名前がある、など）を返すと窓の中に出す。 */
  onCreateFolder?: (name: string) => SubmitResult | Promise<SubmitResult>;
  /** 名前を変える。渡すと、項目のメニューに「名前を変更」を出す。 */
  onRename?: (item: FileEntry, name: string) => SubmitResult | Promise<SubmitResult>;
  /** 削除する。渡すと、項目のメニューと選んだ項目の帯に「削除」を出し、確かめてから呼ぶ。 */
  onDelete?: (items: FileEntry[]) => SubmitResult | Promise<SubmitResult>;
  /** 項目ごとの、ほかの操作（ダウンロード・共有・移す）。「名前を変更」と「削除」の前に並べる。 */
  itemActions?: (item: FileEntry) => readonly MenuEntry[];
  /** 選んだ項目への、ほかの操作。「削除」の前に並べる。 */
  bulkActions?: (ids: string[]) => ReactNode;
  /** 使っている容量（バイト）。渡すと下に線で出す。 */
  usage?: { used: number; total: number };
  /** フォルダが空のときに出すもの（EmptyState と最初の一歩）。探した言葉に合うものが無いだけのときは出さない。 */
  empty?: ReactNode;
  className?: string;
}

const FILE_MANAGER_LABELS = { common: commonLabels, fileManager: fileManagerLabels } as const;

const SORTS = {
  name: { key: 'name', direction: 'ascending' },
  modified: { key: 'modified', direction: 'descending' },
  size: { key: 'size', direction: 'descending' },
} as const satisfies Record<string, DataTableSort>;
const SORT_KEYS = ['name', 'modified', 'size'] as const;

/**
 * ファイルの管理（ドライブ・資料の置き場・素材の棚）。P-45。AppShell の中に置く中身。
 *
 * 見出しと操作（新しいフォルダ・アップロード）、いまのフォルダまでの道筋、探す欄と表示の切り替え、ファイルの一覧（U-44）、
 * アップロードの進み具合（U-45）、使っている容量を積む。フォルダを移ると（道筋・一覧のフォルダ）、選んだ項目を外し、
 * フォーカスを道筋のいまのフォルダへ移す（押したボタンは消えるので）。名前の変更とフォルダの作成は名前を聞く窓で、
 * 削除は名前か数を入れた文で確かめてから呼び、失敗は窓の中に出して閉じない。済んだら知らせの帯で伝える。
 * 中身・道筋・アップロードの処理は利用側が持つ。
 */
export function FileManagerPage({
  title,
  description,
  path = [],
  onNavigate,
  items,
  loading = false,
  onOpenFile,
  view: viewProp,
  defaultView = 'list',
  onViewChange,
  search,
  onSearch,
  onUpload,
  accept,
  uploads,
  onUploadCancel,
  onUploadRetry,
  onUploadRemove,
  onCreateFolder,
  onRename,
  onDelete,
  itemActions,
  bulkActions,
  usage,
  empty,
  className,
  ...rest
}: FileManagerPageProps): ReactNode {
  const { fileManager: l, locale } = useTemplateLabels(FILE_MANAGER_LABELS);
  const { notice, show } = useNotice();
  const [viewState, setViewState] = useState(defaultView);
  const view = viewProp ?? viewState;
  const [sort, setSort] = useState<DataTableSort>(SORTS.name);
  /** 格子の並べ替えの選択に出す鍵。表で選んだ列が選択に無ければ、名前の順。 */
  const gridSortKey = SORT_KEYS.find((key) => key === sort.key) ?? 'name';
  /** 名前を聞く窓。item が null なら新しいフォルダ、あれば名前の変更。 */
  const [naming, setNaming] = useState<{ item: FileEntry | null } | null>(null);
  const [deleting, setDeleting] = useState<readonly FileEntry[] | null>(null);
  // 窓の中身は、閉じる動きの間も開いていたときの項目で描く（null に戻した値で描くと、題が別の文に変わって見える）
  const named = useLast(naming)?.item ?? null;
  const doomed = useLast(deleting) ?? [];
  const fileRef = useRef<HTMLInputElement>(null);
  const currentRef = useRef<HTMLSpanElement>(null);

  // 選んだ項目は、フォルダか探す言葉が変わったら外す（見えていない項目に操作を掛けない）。
  // 持っている範囲と比べるだけだと、元のフォルダへ戻ったときに前の選択がよみがえるので、変わった時点で捨てる
  const pathKey = path.map((folder) => folder.id).join('/');
  const scope = `${pathKey}\u0000${search ?? ''}`;
  const [selection, setSelection] = useState<{ scope: string; ids: string[] }>({ scope, ids: [] });
  if (selection.scope !== scope) setSelection({ scope, ids: [] });
  // 同じフォルダのまま項目が消えたら（移した・ほかの人が消した）、その項目も外す
  const selected = presentIds(
    selection.scope === scope ? selection.ids : [],
    items.map((item) => item.id),
  );

  // フォルダを移ると、押したボタン（道筋・一覧のフォルダ）は消える。フォーカスを失っていたら、道筋のいまのフォルダへ移す
  const lastPath = useRef(pathKey);
  useEffect(() => {
    if (lastPath.current === pathKey) return;
    lastPath.current = pathKey;
    if (document.activeElement === null || document.activeElement === document.body) currentRef.current?.focus();
  }, [pathKey, loading]);

  const changeView = (next: FileBrowserView): void => {
    if (viewProp === undefined) setViewState(next);
    onViewChange?.(next);
  };

  const actionsFor = (item: FileEntry): MenuEntry[] => [
    ...(itemActions?.(item) ?? []),
    ...(onRename ? [{ value: 'rename', label: l.rename, onSelect: () => setNaming({ item }) }] : []),
    ...(onDelete ? [{ value: 'delete', label: l.delete, tone: 'danger' as const, onSelect: () => setDeleting([item]) }] : []),
  ];
  const hasItemActions = Boolean(itemActions ?? onRename ?? onDelete);
  const hasBulk = Boolean(bulkActions ?? onDelete);
  const crumbs = [{ id: null, name: l.root }, ...path];
  const searching = (search ?? '') !== '';
  const doomedOne = doomed.length === 1 ? doomed[0] : undefined;

  return (
    <div {...domPassthrough(rest, 'FileManagerPage')} className={cx('g-file-manager', className)}>
      <PageHeader
        title={title ?? l.title}
        description={description}
        actions={
          onCreateFolder || onUpload ? (
            <>
              {onCreateFolder ? <Button onClick={() => setNaming({ item: null })}>{l.newFolder}</Button> : null}
              {onUpload ? (
                <>
                  <Button variant="primary" onClick={() => fileRef.current?.click()}>
                    {l.upload}
                  </Button>
                  {/* ボタンが開く、目に見えないファイルの欄。同じファイルを続けて選べるよう、選んだら空に戻す */}
                  <input
                    ref={fileRef}
                    type="file"
                    className="g-sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    multiple
                    accept={accept}
                    onChange={(event) => {
                      const files = [...(event.target.files ?? [])];
                      event.target.value = '';
                      if (files.length > 0) onUpload(files);
                    }}
                  />
                </>
              ) : null}
            </>
          ) : undefined
        }
      />
      {notice}
      <nav className="g-breadcrumbs" aria-label={l.path}>
        <ol className="g-breadcrumbs-list">
          {crumbs.map((folder, index) => {
            const current = index === crumbs.length - 1;
            return (
              <li key={folder.id ?? ''} className="g-breadcrumbs-item">
                {current ? (
                  <span ref={currentRef} className="g-breadcrumbs-text" aria-current="page" tabIndex={-1}>
                    {folder.name}
                  </span>
                ) : (
                  <>
                    <button type="button" className="g-breadcrumbs-link g-file-manager-crumb" onClick={() => onNavigate(folder.id)}>
                      {folder.name}
                    </button>
                    <Icon name="chevronRight" className="g-breadcrumbs-separator" />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="g-list-filters" role="search" aria-label={l.tools}>
        {onSearch ? <SearchForm value={search ?? ''} onSubmit={onSearch} label={l.search} /> : null}
        {view === 'grid' ? (
          <ModalSelect
            aria-label={l.sort}
            className="g-list-filter"
            options={SORT_KEYS.map((key) => ({ value: key, label: l.sortName(key) }))}
            value={gridSortKey}
            onValueChange={(key) => setSort(SORTS[SORT_KEYS.find((candidate) => candidate === key) ?? 'name'])}
          />
        ) : null}
        <ModalSegmented
          aria-label={l.view}
          className="g-file-manager-view"
          options={[
            { value: 'list', label: l.viewName('list') },
            { value: 'grid', label: l.viewName('grid') },
          ]}
          value={view}
          onValueChange={(next) => changeView(next === 'grid' ? 'grid' : 'list')}
        />
      </div>
      <FileBrowser
        label={typeof title === 'string' ? title : l.title}
        items={items}
        view={view}
        // 格子は、並べ替えの選択が言う並び（決まった向き）で並べる。表で選んだ、選択に無い列や逆の向きは引き継がない
        sort={view === 'grid' ? SORTS[gridSortKey] : sort}
        onSortChange={setSort}
        loading={loading}
        onOpen={(item) => (item.kind === 'folder' ? onNavigate(item.id) : onOpenFile?.(item))}
        canOpen={(item) => item.kind === 'folder' || onOpenFile !== undefined}
        selectable={hasBulk}
        selected={selected}
        onSelectedChange={(ids) => setSelection({ scope, ids })}
        bulkActions={
          hasBulk
            ? (ids) => (
                <>
                  {bulkActions?.(ids)}
                  {onDelete ? (
                    <Button size="sm" onClick={() => setDeleting(items.filter((item) => ids.includes(item.id)))}>
                      {l.delete}
                    </Button>
                  ) : null}
                </>
              )
            : undefined
        }
        itemActions={hasItemActions ? actionsFor : undefined}
        onDropFiles={onUpload}
        empty={searching ? l.noMatch : (empty ?? l.empty)}
      />
      {uploads ? <UploadList items={uploads} onCancel={onUploadCancel} onRetry={onUploadRetry} onRemove={onUploadRemove} /> : null}
      {usage ? (
        <Progress
          className="g-file-manager-usage"
          label={l.usage}
          size="sm"
          value={usage.used}
          max={usage.total}
          tone={usage.used / usage.total >= 0.9 ? 'warning' : 'accent'}
          // Progress は値を上限に丸めて渡すので、文には元の値を使う（上限を超えたことを隠さない）
          valueText={() => l.usageValue(formatBytes(usage.used, locale), formatBytes(usage.total, locale))}
        />
      ) : null}
      {onCreateFolder || onRename ? (
        <NameDialog
          open={naming !== null}
          onClose={() => setNaming(null)}
          title={named ? l.renameTitle(named.name) : l.newFolder}
          label={named ? l.newName : l.folderName}
          initial={named?.name ?? ''}
          submitLabel={named ? l.save : l.create}
          onSubmit={(name) => (named ? onRename?.(named, name) : onCreateFolder?.(name))}
          onDone={(name) => show(named ? l.renamed(name) : l.created(name))}
        />
      ) : null}
      {onDelete ? (
        <ConfirmDialog
          open={deleting !== null}
          onClose={() => setDeleting(null)}
          title={doomedOne ? l.deleteTitle(doomedOne.name) : l.deleteManyTitle(doomed.length)}
          description={l.deleteDescription}
          confirm={l.delete}
          onConfirm={() => onDelete([...doomed])}
          onDone={() => {
            show(l.deleted(doomed.length));
            setSelection({ scope, ids: [] });
          }}
          fallbackFocus={currentRef}
        />
      ) : null}
    </div>
  );
}

const COMMON_LABELS = { common: commonLabels } as const;

/**
 * 名前を 1 つ聞く窓（新しいフォルダ・名前の変更）。空のままは送らず、欄へフォーカスを戻す。
 * 失敗は窓の中に出して閉じない。Enter でも送れる（変換を確定する Enter では送らない）。
 */
function NameDialog({
  open,
  onClose,
  title,
  label,
  initial,
  submitLabel,
  onSubmit,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  label: string;
  initial: string;
  submitLabel: ReactNode;
  onSubmit: (name: string) => SubmitResult | Promise<SubmitResult>;
  onDone: (name: string) => void;
}): ReactNode {
  const { common } = useTemplateLabels(COMMON_LABELS);
  const gassan = useLabels();
  const [name, setName] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ReactNode>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // 開き直したら、名前をはじめの値に戻し、前の失敗を持ち越さない
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(initial);
      setSubmitted(false);
      setError(null);
    }
  }

  const submit = async (): Promise<void> => {
    if (pending) return;
    setSubmitted(true);
    setError(null);
    const value = name.trim();
    if (!value) {
      inputRef.current?.focus();
      return;
    }
    setPending(true);
    const failure = await runAction(() => onSubmit(value), common.submitFailed);
    setPending(false);
    if (failure) {
      setError(failure);
      return;
    }
    onDone(value);
    onClose();
  };

  return (
    <ModalRoot
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      kind="form"
      initialFocus={inputRef}
      // 返事を待つ間は閉じさせない（閉じると、同じ名前をもう一度送れてしまう）
      dismiss={pendingDismiss(pending)}
      blockedMessage={pending ? gassan.loading : undefined}
    >
      <ModalHeader>
        <ModalTitle>{title}</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <FormError>{error}</FormError>
        <ModalField label={label} required error={submitted && !name.trim() ? common.requiredField(label) : undefined}>
          {(control) => (
            <ModalInput
              {...control}
              ref={inputRef}
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                event.preventDefault();
                void submit();
              }}
            />
          )}
        </ModalField>
      </ModalBody>
      <ModalFooter>
        <CancelButton pending={pending} onClick={onClose} />
        <ModalButton variant="primary" loading={pending} onClick={() => void submit()}>
          {submitLabel}
        </ModalButton>
      </ModalFooter>
    </ModalRoot>
  );
}
