import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { Button, ButtonLink } from '../button';
import { ModalCheckbox } from '../choices';
import { readCsvFile } from '../csv';
import { DataTable, type DataTableColumn } from '../data-table';
import { Badge } from '../display';
import { Banner } from '../feedback';
import { ModalField } from '../fields';
import { ModalFileDrop } from '../file-drop';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { useLabels } from '../labels';
import { Steps, type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { ModalSelect } from '../select';
import { ErrorSummary, FormError, runAction, useSummaryFocus } from './form';
import { commonLabels, dataImportLabels } from './labels';
import { useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** 取り込み先の項目。 */
export interface ImportField {
  /** onImport に渡す行の鍵。 */
  key: string;
  /** 項目の名前（「会社名」）。 */
  label: string;
  /** 必須の項目。列を対応づけないと先へ進めず、値が空の行は取り込まない。 */
  required?: boolean;
  /** ファイルの見出しの別名。列を自動で対応づけるときに、label と key のほかに見る（大文字と小文字・全角と半角は区別しない）。 */
  aliases?: readonly string[];
  /** 値を確かめる。直す所があれば、その文を返す。空の値では呼ばない（空を許すかは required で決める）。 */
  validate?: (value: string) => string | null | undefined;
}

/** 取り込む 1 行。鍵は、列を対応づけた項目の key。値は前後の空白を除いた文字列。 */
export type ImportRow = Record<string, string>;

/** サーバーで取り込めなかった行。 */
export interface ImportFailure {
  /** onImport に渡した配列の中の位置（0 から）。 */
  index: number;
  message: string;
}

/**
 * onImport が返せるもの。error を返すと確かめる段に出して、取り込みをやり直せる。
 * imported は取り込めた数（省くと、渡した行から failures を引いた数）。
 */
export type ImportResult = void | { error?: ReactNode; imported?: number; failures?: readonly ImportFailure[] };

export interface ImportPageProps extends DataAttributes {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  fields: readonly ImportField[];
  /** 取り込む。渡すのは、直す所の無い行だけ。 */
  onImport: (rows: ImportRow[]) => ImportResult | Promise<ImportResult>;
  /** 雛形のファイルの URL。渡すと、ファイルを選ぶ段にダウンロードのリンクを出す。 */
  templateHref?: string;
  /** 一度に取り込める行の数。超えるファイルは、ファイルを選ぶ段で断る。 */
  maxRows?: number;
  /** UTF-8 として読めないファイルの文字コード（TextDecoder の名前）。既定 'shift_jis'。 */
  encoding?: string;
  /** 取り込み終えた画面に置く操作（一覧へのリンクなど）。 */
  doneActions?: ReactNode;
  className?: string;
}

const IMPORT_LABELS = { common: commonLabels, dataImport: dataImportLabels } as const;

const ACCEPT = '.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain';
/** 確かめる段で見せる行の数（取り込む内容・直す所）。 */
const PREVIEW_ROWS = 5;
const ISSUE_ROWS = 20;
/** 「取り込まない」の値（ModalSelect の選択肢として置き、対応づけでは null にする）。 */
const SKIP = '';
/** 列の選択肢に添える値の例の長さ。 */
const SAMPLE_LENGTH = 24;

type Mapping = Readonly<Record<string, number | null>>;

interface Issue {
  /** ファイルの中の行（1 から。見出しの行も数える）。 */
  row: number;
  field: string;
  message: string;
}

const normalize = (text: string): string => text.normalize('NFKC').trim().toLowerCase();

/**
 * 項目とファイルの列を、名前で対応づける。見出しが無ければ、項目の並びのとおりに左から当てる。
 */
function guessMapping(fields: readonly ImportField[], header: readonly string[] | null, columnCount: number): Mapping {
  const names = header?.map(normalize);
  return Object.fromEntries(
    fields.map((field, position) => {
      if (!names) return [field.key, position < columnCount ? position : null];
      const wanted = [field.label, field.key, ...(field.aliases ?? [])].map(normalize);
      const index = names.findIndex((name) => name !== '' && wanted.includes(name));
      return [field.key, index === -1 ? null : index];
    }),
  );
}

/** 欄が 1 つでも埋まっている行か。全部の欄が空の行（表計算ソフトが末尾に付ける「,,」だけの行）は、空の行として数えない。 */
const hasValue = (cells: readonly string[]): boolean => cells.some((cell) => cell.trim() !== '');

/**
 * CSV の取り込み。P-46。AppShell の中に置く中身。
 *
 * ファイルを選ぶ → 列を対応づける → 内容を確かめる → 完了、の 4 段。段は上の並び（U-24）で示し、段を移るたびに
 * その段の見出しへフォーカスを移す。ファイルはブラウザの中で読み（文字コードを見分け、引用符の中の改行も読む）、
 * 列は見出しの名前から自動で対応づける。必須の項目の列を選んでいなければ、直す所のまとめを出して先へ進めない。
 * 確かめる段では、取り込める行の数と、直す所のある行（何行目の、どの項目が、なぜ）を見せ、取り込むのは直す所の
 * 無い行だけにする。取り込みが失敗したら同じ段に理由を出し、選んだファイルと対応づけは残す。
 */
export function ImportPage({
  title,
  description,
  breadcrumbs,
  fields,
  onImport,
  templateHref,
  maxRows,
  encoding,
  doneActions,
  className,
  ...rest
}: ImportPageProps): ReactNode {
  const { common, dataImport: l } = useTemplateLabels(IMPORT_LABELS);
  const gassan = useLabels();
  const phrase = usePhrase();
  const base = useId();
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [table, setTable] = useState<string[][]>([]);
  const [hasHeader, setHasHeader] = useState(true);
  const [mapping, setMapping] = useState<Mapping>({});
  const [fileError, setFileError] = useState<ReactNode>(null);
  /** 列を対応づける段で「次へ」を押したか（押すまでは、足りない所を責めない）。 */
  const [checked, setChecked] = useState(false);
  const [importError, setImportError] = useState<ReactNode>(null);
  const [outcome, setOutcome] = useState<{ imported: number; failures: Issue[] } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { summaryRef, focusSummary } = useSummaryFocus();
  /** 読んでいる途中で別のファイルを選んだら、前の結果を捨てるための番号。 */
  const reading = useRef(0);

  // 段を移ったら、その段の見出しへフォーカスを移す（押したボタンは消える）
  const lastStep = useRef(step);
  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    headingRef.current?.focus();
  }, [step]);

  const columnCount = table.reduce((max, row) => Math.max(max, row.length), 0);
  const header = hasHeader ? (table[0] ?? []) : null;
  /** 取り込む行と、読んだ行の中での位置（空の行を外しても、残りの行の番号を変えないために持つ）。 */
  const body = (hasHeader ? table.slice(1) : table).map((cells, index) => ({ cells, index })).filter((row) => hasValue(row.cells));
  /** 行の番号（ファイルの中の位置。見出しの行も数える）。 */
  const rowNumber = (index: number): number => index + (hasHeader ? 2 : 1);
  /** 「1 行目は見出し」を外すと 1 行増えるので、ファイルを選ぶ段を通っていても、進む前にもう一度見る。 */
  const tooMany = maxRows !== undefined && body.length > maxRows;

  const choose = (next: File[]): void => {
    setFiles(next);
    setFileError(null);
    setTable([]);
    reading.current += 1;
    const token = reading.current;
    const file = next[0];
    if (!file) return;
    readCsvFile(file, { encoding }).then(
      (rows) => {
        if (token !== reading.current) return;
        if (rows.length === 0) {
          setFileError(l.emptyFile);
          return;
        }
        if (maxRows !== undefined && rows.slice(1).filter(hasValue).length > maxRows) {
          setFileError(l.tooManyRows(maxRows));
          return;
        }
        setTable(rows);
        setHasHeader(true);
        setMapping(guessMapping(fields, rows[0] ?? [], rows.reduce((max, row) => Math.max(max, row.length), 0)));
        setChecked(false);
        setStep(1);
      },
      (error: unknown) => {
        if (token !== reading.current) return;
        console.error('[gassan] the import file could not be read.', error);
        setFileError(l.readFailed);
      },
    );
  };

  const reset = (): void => {
    reading.current += 1;
    setFiles([]);
    setTable([]);
    setMapping({});
    setFileError(null);
    setImportError(null);
    setOutcome(null);
    setChecked(false);
    setStep(0);
  };

  const columnOf = (field: ImportField): number | null => mapping[field.key] ?? null;
  const unmapped = fields.filter((field) => field.required && columnOf(field) === null);
  const fieldId = (field: ImportField): string => `${base}-map-${String(fields.indexOf(field))}`;

  const heading = (text: ReactNode): ReactNode => (
    <h2 ref={headingRef} className="g-import-heading" tabIndex={-1}>
      {phrase(text)}
    </h2>
  );

  const content = ((): ReactNode => {
    if (step === 0) {
      return (
        <>
          {heading(l.stepFile)}
          <FormError>{fileError}</FormError>
          <ModalField label={l.file} help={l.fileHelp} required>
            {(control) => <ModalFileDrop {...control} accept={ACCEPT} value={files} onValueChange={choose} onReject={() => setFileError(l.readFailed)} />}
          </ModalField>
          <div className="g-import-fields">
            <h3 className="g-import-subheading">{phrase(l.fields)}</h3>
            <ul className="g-import-field-list">
              {fields.map((field) => (
                <li key={field.key}>
                  {phrase(field.label)}
                  {field.required ? <Badge tone="accent">{gassan.required}</Badge> : null}
                </li>
              ))}
            </ul>
          </div>
          {templateHref !== undefined || table.length > 0 ? (
            <div className="g-import-actions">
              {templateHref !== undefined ? (
                <ButtonLink href={templateHref} variant="tertiary" download>
                  {l.template}
                </ButtonLink>
              ) : null}
              {table.length > 0 ? (
                <Button variant="primary" onClick={() => setStep(1)}>
                  {gassan.next}
                </Button>
              ) : null}
            </div>
          ) : null}
        </>
      );
    }

    if (step === 1) {
      const sampleRow = body[0]?.cells ?? [];
      const options = [
        { value: SKIP, label: l.skip },
        ...Array.from({ length: columnCount }, (_, index) => {
          const named = header?.[index]?.trim();
          const name = named ? named : l.column(index + 1);
          const sample = (sampleRow[index] ?? '').trim();
          const shown = sample.length > SAMPLE_LENGTH ? `${sample.slice(0, SAMPLE_LENGTH)}…` : sample;
          return { value: String(index), label: shown ? l.sample(name, shown) : name };
        }),
      ];
      return (
        <>
          {heading(l.stepMap)}
          <p className="g-import-note">{phrase(l.loaded(files[0]?.name ?? '', body.length))}</p>
          <ErrorSummary title={common.errorSummary} items={checked ? unmapped.map((field) => [fieldId(field), l.mapRequired(field.label)] as const) : []} summaryRef={summaryRef} />
          <FormError>{checked && maxRows !== undefined && tooMany ? l.tooManyRows(maxRows) : null}</FormError>
          <ModalCheckbox
            checked={hasHeader}
            onCheckedChange={(next) => {
              setHasHeader(next);
              setMapping(guessMapping(fields, next ? (table[0] ?? []) : null, columnCount));
            }}
          >
            {l.hasHeader}
          </ModalCheckbox>
          <div className="g-import-map">
            {fields.map((field) => {
              const column = columnOf(field);
              return (
                <ModalField
                  key={field.key}
                  id={fieldId(field)}
                  label={field.label}
                  required={field.required}
                  error={checked && unmapped.includes(field) ? l.mapRequired(field.label) : undefined}
                >
                  {(control) => (
                    <ModalSelect
                      {...control}
                      options={options}
                      value={column === null ? SKIP : String(column)}
                      onValueChange={(value) => setMapping({ ...mapping, [field.key]: value === SKIP ? null : Number(value) })}
                    />
                  )}
                </ModalField>
              );
            })}
          </div>
          <div className="g-import-actions">
            <Button onClick={() => setStep(0)}>{gassan.back}</Button>
            <Button
              variant="primary"
              onClick={() => {
                setChecked(true);
                if (unmapped.length > 0) {
                  focusSummary();
                  return;
                }
                if (tooMany) return;
                setImportError(null);
                setStep(2);
              }}
            >
              {gassan.next}
            </Button>
          </div>
        </>
      );
    }

    if (step === 2) {
      const mapped = fields.filter((field) => columnOf(field) !== null);
      const rows = body.map(({ cells, index }) => {
        const values: ImportRow = {};
        const issues: Issue[] = [];
        for (const field of mapped) {
          const value = (cells[columnOf(field) ?? -1] ?? '').trim();
          values[field.key] = value;
          const message = value === '' ? (field.required ? l.requiredValue : null) : field.validate?.(value);
          if (message) issues.push({ row: rowNumber(index), field: field.label, message });
        }
        return { row: rowNumber(index), values, issues };
      });
      const valid = rows.filter((row) => row.issues.length === 0);
      const issues = rows.flatMap((row) => row.issues);
      const columns: DataTableColumn<(typeof rows)[number]>[] = mapped.map((field) => ({
        key: field.key,
        header: field.label,
        cell: (row) => row.values[field.key] ?? '',
      }));
      const run = async (): Promise<void> => {
        setImportError(null);
        // runAction は失敗の文だけを返すので、結果は器で受け取る
        const received: { result: ImportResult } = { result: undefined };
        const failure = await runAction(async () => {
          received.result = await onImport(valid.map((row) => row.values));
          return received.result;
        }, common.submitFailed);
        if (failure) {
          setImportError(failure);
          return;
        }
        const info: Exclude<ImportResult, void> = typeof received.result === 'object' ? received.result : {};
        const failures = (info.failures ?? []).map((item) => ({ row: valid[item.index]?.row ?? item.index + 1, field: '', message: item.message }));
        setOutcome({ imported: info.imported ?? valid.length - failures.length, failures });
        setStep(3);
      };
      return (
        <>
          {heading(l.stepReview)}
          <p className="g-import-note">{phrase(l.summary(valid.length, rows.length))}</p>
          <FormError>{importError}</FormError>
          {issues.length > 0 ? (
            <Banner tone="warning" title={l.issues(rows.length - valid.length)}>
              {valid.length > 0 ? l.issuesNote : l.nothing}
            </Banner>
          ) : rows.length === 0 ? (
            <Banner tone="warning">{l.nothing}</Banner>
          ) : null}
          <IssueTable label={l.issues(rows.length - valid.length)} issues={issues} withField />
          {valid.length > 0 ? (
            <div className="g-import-preview">
              <h3 className="g-import-subheading">{phrase(l.preview(Math.min(PREVIEW_ROWS, valid.length)))}</h3>
              <DataTable
                label={l.preview(Math.min(PREVIEW_ROWS, valid.length))}
                density="compact"
                columns={columns}
                rows={valid.slice(0, PREVIEW_ROWS)}
                getRowId={(row) => String(row.row)}
              />
            </div>
          ) : null}
          <div className="g-import-actions">
            <Button onClick={() => setStep(1)}>{gassan.back}</Button>
            {valid.length > 0 ? (
              <Button variant="primary" onAction={run}>
                {l.import(valid.length)}
              </Button>
            ) : null}
          </div>
        </>
      );
    }

    const failures = outcome?.failures ?? [];
    return (
      <>
        {heading(l.done(outcome?.imported ?? 0))}
        {failures.length > 0 ? <Banner tone="warning">{l.failures(failures.length)}</Banner> : null}
        <IssueTable label={l.failures(failures.length)} issues={failures} />
        <div className="g-import-actions">
          <Button onClick={reset}>{l.again}</Button>
          {doneActions}
        </div>
      </>
    );
  })();

  const stepNames = [l.stepFile, l.stepMap, l.stepReview, l.stepDone];

  return (
    <div {...domPassthrough(rest, 'ImportPage')} className={cx('g-import', className)}>
      <PageHeader title={title} description={description} breadcrumbs={breadcrumbs} />
      {/* 完了の段に着いたら、4 つとも済んだ印にする */}
      <Steps label={l.steps} items={stepNames.map((label) => ({ label }))} current={step === 3 ? stepNames.length : step} />
      <section className="g-import-step" data-step={step}>
        {content}
      </section>
    </div>
  );
}

/**
 * 直す所の表（何行目の、どの項目が、なぜ）。多いときは、はじめの ISSUE_ROWS 件と「ほか N 件」を出す。
 */
function IssueTable({ label, issues, withField = false }: { label: string; issues: readonly Issue[]; withField?: boolean }): ReactNode {
  const { dataImport: l } = useTemplateLabels(IMPORT_LABELS);
  const phrase = usePhrase();
  if (issues.length === 0) return null;
  const shown = issues.slice(0, ISSUE_ROWS).map((issue, index) => ({ ...issue, id: String(index) }));
  const columns: DataTableColumn<(typeof shown)[number]>[] = [
    { key: 'row', header: l.row, cell: (issue) => l.rowNumber(issue.row) },
    ...(withField ? [{ key: 'field', header: l.field, cell: (issue: (typeof shown)[number]) => issue.field }] : []),
    { key: 'issue', header: l.issue, wrap: true, cell: (issue) => issue.message },
  ];
  return (
    <div className="g-import-issues">
      <DataTable label={label} density="compact" columns={columns} rows={shown} getRowId={(issue) => issue.id} />
      {issues.length > shown.length ? <p className="g-import-more">{phrase(l.more(issues.length - shown.length))}</p> : null}
    </div>
  );
}
