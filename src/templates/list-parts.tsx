import { useRef, type ReactNode } from 'react';

import { Button } from '../button';
import { SearchForm } from './page-parts';

/*
 * 一覧のページ（監査ログ・記録の一覧）が共有する、絞り込みの行と件数。公開はしない。
 */

export interface ListFiltersProps {
  /** 目印（role="search"）の名前。 */
  label: string;
  /** 探す欄。渡さなければ出さない。送ったとき（Enter か「検索」）に onSubmit を呼ぶ。 */
  search?: { value: string; label: string; onSubmit: (text: string) => void };
  /** 選ぶ絞り込み（ModalSelect・期間）。className="g-list-filter" を付けて渡す。 */
  children?: ReactNode;
  /** 条件を掛けているか。true の間「条件をクリア」を出す。 */
  filtered: boolean;
  clearLabel: string;
  onClear: () => void;
}

/**
 * 絞り込みの行。名前のある role="search" の中に、探す欄と選ぶ絞り込みを折り返す 1 行で並べる。
 * 「条件をクリア」は押すと消えるので、行の先頭の欄（探す欄。無ければ最初の絞り込み）へフォーカスを移す。
 */
export function ListFilters({ label, search, children, filtered, clearLabel, onClear }: ListFiltersProps): ReactNode {
  const rootRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={rootRef} className="g-list-filters" role="search" aria-label={label}>
      {search ? <SearchForm value={search.value} onSubmit={search.onSubmit} label={search.label} /> : null}
      {children}
      {filtered ? (
        <Button
          variant="tertiary"
          onClick={() => {
            onClear();
            rootRef.current?.querySelector<HTMLElement>('input, button')?.focus();
          }}
        >
          {clearLabel}
        </Button>
      ) : null}
    </div>
  );
}

/** 条件に合う数。いつも置いてある role="status" で、読み込み中は空にする（読み込み終えたら、同じ数でも読み上げ直す）。 */
export function ListCount({ loading, children }: { loading: boolean; children: ReactNode }): ReactNode {
  return (
    <p className="g-list-count" role="status">
      {loading ? null : children}
    </p>
  );
}
