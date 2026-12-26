import { useEffect, useId, useMemo, useState, type DragEvent, type ReactNode } from 'react';

import { IconButton } from './button';
import { ModalCheckbox } from './choices';
import { DataTable, type DataTableColumn, type DataTableSort } from './data-table';
import { Skeleton } from './feedback';
import { BulkBar } from './internal/bulk-bar';
import { formatBytes } from './internal/bytes';
import { useControllable } from './internal/controllable';
import { warnDuplicateKeys } from './internal/dom';
import { Icon, PathIcon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { SelectBox } from './internal/select-box';
import { useLabels } from './labels';
import { Menu, type MenuEntry } from './overlay';
import { usePhrase } from './phrase';
import { formatDateTime } from './templates/form';
import { useTimeZone } from './templates/site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** フォルダの印。この部品だけが使うので、共有の表（ICONS）には入れない。 */
const FOLDER_ICON = 'M3.5 6.5A1.5 1.5 0 0 1 5 5h2.9l1.6 1.75H15a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 15 15.75H5a1.5 1.5 0 0 1-1.5-1.5V6.5Z';

export interface FileEntry {
  id: string;
  name: string;
  /** 既定 'file'。フォルダはいつも先に並べる。 */
  kind?: 'file' | 'folder';
  /** 大きさ（バイト）。 */
  size?: number;
  /** 最後に変えた日時。 */
  modified?: Date | string;
  /** 種類の名前（「PDF」「画像」）。 */
  type?: string;
  /** 小さい画像の URL。格子の表示で、印の代わりに出す。飾りとして扱う（名前が横にある）。 */
  thumbnail?: string;
  /** 印。既定はフォルダかファイルの印。飾りなので aria-hidden にして渡す。 */
  icon?: ReactNode;
}

export type FileBrowserView = 'list' | 'grid';

export interface FileBrowserProps extends DataAttributes {
  /** 一覧の名前（読み上げ。「資料のファイル」）。 */
  label: string;
  items: readonly FileEntry[];
  /** 表（list）か、格子（grid）。既定 'list'。 */
  view?: FileBrowserView;
  /** 並べ替え。鍵は 'name'・'type'・'modified'・'size'。null は渡した順（フォルダは先）。既定は名前の昇順。 */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort) => void;
  /** 名前を押したとき（フォルダなら中へ移る、ファイルなら開く）。渡さなければ、名前は押せない文になる。 */
  onOpen?: (item: FileEntry) => void;
  /** その項目を開けるか（中身を見せられない種類のファイルなどは false）。開けない項目の名前は、押せない文になる。 */
  canOpen?: (item: FileEntry) => boolean;
  /** 項目を選べるようにする（チェックボックス）。 */
  selectable?: boolean;
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectedChange?: (ids: string[]) => void;
  /** 選んだ項目への操作。「N 件を選択中」の横に出す。 */
  bulkActions?: (ids: string[]) => ReactNode;
  /** 項目ごとの操作（名前を変える・移す・削除）。「…」のメニューに出す。空を返した項目には出さない。 */
  itemActions?: (item: FileEntry) => readonly MenuEntry[];
  /** 外からファイルを落としたとき。渡すと、引いている間だけ受け皿を重ねる。同じ操作をボタンでもできるようにすること。 */
  onDropFiles?: (files: File[]) => void;
  /** 項目が無いときに出すもの（EmptyState など）。既定は labels.emptyTable。 */
  empty?: ReactNode;
  /** 読み込み中。項目の代わりに骨組みを出す。 */
  loading?: boolean;
  className?: string;
}

const DEFAULT_SORT: DataTableSort = { key: 'name', direction: 'ascending' };

/** 引いているものがファイルか（文字や要素を引いているときは、受け皿を出さない）。 */
const carriesFiles = (event: DragEvent): boolean => event.dataTransfer.types.includes('Files');

const sortKey = (item: FileEntry, key: string): string | number | null => {
  if (key === 'size') return item.size ?? null;
  if (key === 'modified') return item.modified === undefined ? null : new Date(item.modified).getTime();
  if (key === 'type') return item.type ?? null;
  return item.name;
};

/**
 * ファイルとフォルダの一覧。U-44。
 *
 * 表（U-26）と格子の 2 つの表示を、同じ項目・同じ選択・同じ並べ替えで切り替える。フォルダはいつも先に並べる。
 * 名前はボタンで、押すと onOpen を呼ぶ（1 回押すだけ。2 回押す操作には頼らない）。項目ごとの操作は「…」のメニュー、
 * 選んだ項目への操作は上の帯に出す。外からファイルを落とせる（onDropFiles）が、落とす操作は指やキーではできないので、
 * 同じことをするボタンを利用側が別に置く（WCAG 2.5.7）。項目・選択・いまのフォルダは利用側が持つ。
 */
export function FileBrowser({
  label,
  items,
  view = 'list',
  sort: sortProp,
  defaultSort = DEFAULT_SORT,
  onSortChange,
  onOpen,
  canOpen,
  selectable = false,
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  bulkActions,
  itemActions,
  onDropFiles,
  empty,
  loading = false,
  className,
  ...rest
}: FileBrowserProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const timeZone = useTimeZone();
  const base = useId();
  const [sortState, setSortState] = useState<DataTableSort | null>(defaultSort);
  const sort = sortProp !== undefined ? sortProp : sortState;
  const [selected, setSelected] = useControllable<readonly string[]>(
    selectedProp,
    defaultSelected,
    onSelectedChange ? (next) => onSelectedChange([...next]) : undefined,
  );
  const [announcement, setAnnouncement] = useState('');
  const [dragging, setDragging] = useState(false);

  const idKey = items.map((item) => item.id).join('\u0000');
  useEffect(() => {
    warnDuplicateKeys('FileBrowser', 'items[].id', idKey.split('\u0000'));
  }, [idKey]);

  const collator = useMemo(() => new Intl.Collator(labels.locale, { numeric: true, sensitivity: 'base' }), [labels.locale]);
  const sorted = useMemo(() => {
    const factor = sort?.direction === 'descending' ? -1 : 1;
    return items
      .map((item, index) => ({ item, index, key: sort ? sortKey(item, sort.key) : null }))
      .sort((a, b) => {
        const folders = Number(b.item.kind === 'folder') - Number(a.item.kind === 'folder');
        if (folders !== 0) return folders;
        // 値の無い項目は、向きにかかわらず最後に並べる
        if (a.key === null || b.key === null) return a.key === b.key ? a.index - b.index : a.key === null ? 1 : -1;
        const order = typeof a.key === 'number' && typeof b.key === 'number' ? a.key - b.key : collator.compare(String(a.key), String(b.key));
        return factor * order || a.index - b.index;
      })
      .map((entry) => entry.item);
  }, [items, sort, collator]);

  const changeSort = (next: DataTableSort): void => {
    if (sortProp === undefined) setSortState(next);
    onSortChange?.(next);
  };

  /** 名前を押したときの働き。開けない項目には無い。 */
  const opener = (item: FileEntry): (() => void) | undefined => (onOpen && canOpen?.(item) !== false ? () => onOpen(item) : undefined);

  const icon = (item: FileEntry): ReactNode => item.icon ?? (item.kind === 'folder' ? <PathIcon d={FOLDER_ICON} /> : <Icon name="file" />);

  /** 名前。フォルダは、読み上げにだけ「フォルダ」を添える（印は飾りなので、目に見える違いを言葉でも伝える）。 */
  const name = (item: FileEntry): ReactNode => (
    <>
      {item.kind === 'folder' ? <span className="g-sr-only">{labels.folder} </span> : null}
      {item.name}
    </>
  );

  const modified = (item: FileEntry): ReactNode => {
    if (item.modified === undefined) return null;
    const { text, iso } = formatDateTime(item.modified, labels.locale, timeZone);
    return <time dateTime={iso}>{text}</time>;
  };

  const menu = (item: FileEntry): ReactNode => {
    const entries = itemActions?.(item) ?? [];
    return entries.length > 0 ? (
      <Menu
        align="end"
        trigger={
          <IconButton label={labels.fileActions(item.name)} size="sm">
            <Icon name="more" />
          </IconButton>
        }
        items={entries}
      />
    ) : null;
  };

  const dropProps = onDropFiles
    ? {
        'data-dragging': dragging ? '' : undefined,
        onDragOver: (event: DragEvent<HTMLDivElement>) => {
          if (!carriesFiles(event)) return;
          event.preventDefault();
          setDragging(true);
        },
        onDragLeave: (event: DragEvent<HTMLDivElement>) => {
          // 中の要素へ移っただけなら、受け皿を消さない
          if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        },
        onDrop: (event: DragEvent<HTMLDivElement>) => {
          if (!carriesFiles(event)) return;
          event.preventDefault();
          setDragging(false);
          const files = [...event.dataTransfer.files];
          if (files.length > 0) onDropFiles(files);
        },
      }
    : undefined;

  const drop = onDropFiles ? (
    // 引いている間だけ見せる飾り。落とす操作の代わりは、利用側のボタンが持つ
    <div className="g-files-drop" aria-hidden="true">
      <Icon name="upload" />
      <span>{phrase(labels.dropFiles)}</span>
    </div>
  ) : null;

  if (view === 'list') {
    const has = (key: 'type' | 'modified' | 'size'): boolean => items.some((item) => item[key] !== undefined);
    const columns: DataTableColumn<FileEntry>[] = [
      {
        key: 'name',
        header: labels.fileName,
        sortable: true,
        rowHeader: true,
        cell: (item) => {
          const open = opener(item);
          return (
            <span className="g-files-name" data-kind={item.kind ?? 'file'}>
              <span className="g-files-icon">{icon(item)}</span>
              {open ? (
                <button type="button" className="g-files-open" onClick={open}>
                  {name(item)}
                </button>
              ) : (
                <span className="g-files-label">{name(item)}</span>
              )}
            </span>
          );
        },
      },
      ...(has('type') ? [{ key: 'type', header: labels.fileType, sortable: true, cell: (item: FileEntry) => item.type ?? null }] : []),
      ...(has('modified') ? [{ key: 'modified', header: labels.fileModified, sortable: true, cell: modified }] : []),
      ...(has('size')
        ? [
            {
              key: 'size',
              header: labels.fileSize,
              sortable: true,
              align: 'end' as const,
              cell: (item: FileEntry) => (item.size === undefined ? null : formatBytes(item.size, labels.locale)),
            },
          ]
        : []),
    ];
    return (
      <div {...domPassthrough(rest, 'FileBrowser')} {...dropProps} className={cx('g-files', className)} data-view="list">
        <DataTable
          label={label}
          columns={columns}
          rows={sorted}
          getRowId={(item) => item.id}
          sort={sort}
          onSortChange={changeSort}
          selectable={selectable}
          selected={selected}
          onSelectedChange={setSelected}
          bulkActions={bulkActions}
          rowActions={itemActions ? menu : undefined}
          empty={empty}
          loading={loading}
        />
        {drop}
      </div>
    );
  }

  const selectedSet = new Set(selected);
  const shownIds = sorted.map((item) => item.id);
  const selectedHere = shownIds.filter((id) => selectedSet.has(id)).length;
  const updateSelection = (next: string[]): void => {
    setSelected(next);
    setAnnouncement(labels.selectedCount(next.length));
  };
  const toggleAll = (checked: boolean): void => {
    const visible = new Set(shownIds);
    const others = selected.filter((id) => !visible.has(id));
    updateSelection(checked ? [...others, ...shownIds] : others);
  };

  return (
    <div {...domPassthrough(rest, 'FileBrowser')} {...dropProps} className={cx('g-files', className)} data-view="grid">
      {selected.length > 0 ? <BulkBar count={selected.length} actions={bulkActions?.([...selected])} onClear={() => updateSelection([])} /> : null}
      {selectable && !loading && sorted.length > 0 ? (
        <ModalCheckbox
          className="g-files-all"
          checked={selectedHere === shownIds.length}
          indeterminate={selectedHere > 0 && selectedHere < shownIds.length}
          onCheckedChange={toggleAll}
        >
          {labels.selectAll}
        </ModalCheckbox>
      ) : null}
      {loading ? (
        // 骨組みは飾り。読み上げは一覧の aria-busy に任せる
        <ul className="g-files-grid" aria-label={label} aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={`g-loading-${String(index)}`} className="g-files-tile" aria-hidden="true" data-loading="">
              <span className="g-files-thumb">
                <Skeleton shape="rect" width="100%" height="100%" />
              </span>
              <Skeleton width="70%" />
            </li>
          ))}
        </ul>
      ) : sorted.length === 0 ? (
        <div className="g-files-empty">{empty ?? phrase(labels.emptyTable)}</div>
      ) : (
        <ul className="g-files-grid" aria-label={label}>
          {sorted.map((item, index) => {
            const nameId = `${base}-name-${String(index)}`;
            const isSelected = selectedSet.has(item.id);
            const face = (
              <>
                <span className="g-files-thumb" data-kind={item.kind ?? 'file'}>
                  {item.thumbnail ? <img src={item.thumbnail} alt="" loading="lazy" /> : icon(item)}
                </span>
                <span className="g-files-tile-name" id={nameId}>
                  {name(item)}
                </span>
              </>
            );
            const meta = item.size === undefined ? modified(item) : formatBytes(item.size, labels.locale);
            const open = opener(item);
            return (
              <li key={item.id} className="g-files-tile" data-selected={isSelected ? '' : undefined}>
                {selectable ? (
                  <SelectBox
                    className="g-files-check"
                    checked={isSelected}
                    onChange={(checked) => updateSelection(checked ? [...selected, item.id] : selected.filter((id) => id !== item.id))}
                    labelledBy={nameId}
                  />
                ) : null}
                {open ? (
                  <button type="button" className="g-files-face" onClick={open}>
                    {face}
                  </button>
                ) : (
                  <div className="g-files-face">{face}</div>
                )}
                <div className="g-files-foot">
                  <span className="g-files-meta">{meta}</span>
                  {menu(item)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {drop}
      {/* 選んだ数は、目に見える帯とは別に、いつも置いてある領域で読み上げる */}
      <p className="g-sr-only" role="status">
        {announcement}
      </p>
    </div>
  );
}
