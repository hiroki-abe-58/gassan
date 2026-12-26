import { useEffect, useRef, type ReactNode, type RefObject } from 'react';

import { ModalBody } from '../body';
import { ModalCheckboxGroup } from '../choices';
import { ModalButton, ModalFooter } from '../footer';
import { ModalClose, ModalControls, ModalHeader, ModalTitle } from '../header';
import { usePhrase } from '../phrase';
import { ModalRoot } from '../root';
import { useTemplateLabels } from './site';

/*
 * 絞り込みのある一覧（検索結果 P-40・商品の一覧 P-47）が共有する部品。公開するのは型だけ。
 */

/** 絞り込みを、ページの中（左の列）に出す器の幅。templates.css の T23 の @container と同じ値にする。 */
export const FACETS_WIDE = 760;

export interface SearchFacetOption {
  value: string;
  label: string;
  /** 当てはまる数。渡すと選択肢に添える。 */
  count?: number;
}

export interface SearchFacet {
  id: string;
  label: string;
  options: readonly SearchFacetOption[];
}

/** 絞り込みの値（facet の id ごとの、選んだ value）。 */
export type FacetValue = Readonly<Record<string, readonly string[]>>;

/** 選んでいる絞り込みの数。 */
export const countFacets = (value: FacetValue): number => Object.values(value).reduce((sum, values) => sum + values.length, 0);

interface FacetsProps {
  facets: readonly SearchFacet[];
  value: FacetValue;
  onChange: (next: FacetValue) => void;
}

/** 文言のまとまりは要らない。件数の書き方（locale）だけを読む。 */
const NO_LABELS = {} as const;

/** 絞り込みの束。送らずにすぐ効くので、必須・任意の印は付けない（名前は legend）。 */
export function Facets({ facets, value, onChange, listRef }: FacetsProps & { listRef?: RefObject<HTMLDivElement | null> }): ReactNode {
  const phrase = usePhrase();
  // 件数は、文言の言語で書く（言語を渡さないと実行する環境の言語になり、サーバーとブラウザで文字が食い違う）
  const { locale } = useTemplateLabels(NO_LABELS);
  return (
    <div ref={listRef} className="g-results-facet-list">
      {facets.map((facet) => (
        <fieldset key={facet.id} className="g-results-facet">
          <legend className="g-results-facet-title">{phrase(facet.label)}</legend>
          <ModalCheckboxGroup
            options={facet.options.map((option) => ({
              value: option.value,
              label:
                option.count === undefined ? (
                  option.label
                ) : (
                  <>
                    {option.label} <span className="g-results-facet-count">{option.count.toLocaleString(locale)}</span>
                  </>
                ),
            }))}
            value={value[facet.id] ?? []}
            onValueChange={(selected) => onChange({ ...value, [facet.id]: selected })}
          />
        </fieldset>
      ))}
    </div>
  );
}

interface FacetSheetProps extends FacetsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 面の題（「絞り込み」）。 */
  title: string;
  /** 件数の文。面の外は、開いている間は読めないので、面の中でも読み上げる。読み込み中は null。 */
  status: ReactNode;
  clearLabel: string;
  /** 閉じるボタン（「12 件の結果を見る」）。 */
  showLabel: string;
}

/** 狭い器で、「絞り込み」のボタンから開く面。「外す」は、選んでいる絞り込みがあるときだけ出す。 */
export function FacetSheet({ open, onOpenChange, title, status, clearLabel, showLabel, facets, value, onChange }: FacetSheetProps): ReactNode {
  const listRef = useRef<HTMLDivElement>(null);
  return (
    <ModalRoot open={open} onOpenChange={onOpenChange} kind="view" placement="sheet" label={title}>
      <ModalHeader>
        <ModalControls end={<ModalClose />} />
        <ModalTitle>{title}</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <Facets facets={facets} value={value} onChange={onChange} listRef={listRef} />
        <p className="g-sr-only" role="status">
          {status}
        </p>
      </ModalBody>
      <ModalFooter>
        {countFacets(value) > 0 ? (
          <ModalButton
            variant="tertiary"
            onClick={() => {
              onChange({});
              // 押したボタンは消えるので、面の中の最初の選択肢へ移す（ページの側の「外す」が、見出しへ移すのと同じ）
              listRef.current?.querySelector<HTMLElement>('input:not(:disabled)')?.focus();
            }}
          >
            {clearLabel}
          </ModalButton>
        ) : null}
        <ModalButton variant="primary" onClick={() => onOpenChange(false)}>
          {showLabel}
        </ModalButton>
      </ModalFooter>
    </ModalRoot>
  );
}

/**
 * ボタンでページを送ったら、新しいページの頭（結果の見出し）から読む。ページが変わって描き終えてから移す
 * （ページ送りは、端に着くと今のページへフォーカスを移すので、その後に移す。子の effect が先に走る）。
 * リンクで送るなら、フォーカスはアプリ（ルーター）に任せるので、focusNext を呼ばない。
 *
 * focusNext には、送ろうとしているページを渡す。そのページになったときだけ移す。利用側が受けなかったページ送りの
 * 合図を残すと、後で別の理由（絞り込み・探し直し）でページが変わったときに、操作している所からフォーカスを奪う。
 * 行き先を渡さない呼び方は、これまでどおり、次にページが変わったときに移す。
 */
export function useResultsFocus(page: number): { headingRef: RefObject<HTMLHeadingElement | null>; focusNext: (target?: number) => void } {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pending = useRef<{ target: number | undefined } | null>(null);
  useEffect(() => {
    const sent = pending.current;
    if (!sent) return;
    pending.current = null;
    if (sent.target === undefined || sent.target === page) headingRef.current?.focus();
  }, [page]);
  return {
    headingRef,
    focusNext: (target) => {
      pending.current = { target };
    },
  };
}
