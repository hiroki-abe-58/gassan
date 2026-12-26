import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';

import { ModalBody } from '../body';
import { Button } from '../button';
import { Avatar } from '../display';
import { Banner } from '../feedback';
import { ModalButton, ModalFooter } from '../footer';
import { ModalGate } from '../gate';
import { ModalDescription, ModalHeader, ModalTitle } from '../header';
import { ModalSearchInput, ModalTextarea } from '../inputs';
import { submitOnModEnter } from '../internal/dom';
import { useLabels } from '../labels';
import { ModalRoot } from '../root';
import type { DismissPolicy } from '../types';
import { FormError, runAction, type SubmitResult } from './form';
import { commonLabels } from './labels';
import { useTemplateLabels } from './site';

/*
 * アプリの中のページ（メンバー・API キー・監査ログなど）が共有する部品。公開はしない。
 */

const COMMON_LABELS = { common: commonLabels } as const;

/**
 * 窓の中身にする値を、窓を閉じた後も持っておく。
 *
 * 「どれを消すか」のような値を null に戻して窓を閉じると、閉じる動きの間、題が空の値の文（「0 件を削除しますか」）に
 * 変わって見える。窓の中身は、この値（最後に開いていたときの値）で描く。開いているかは、元の値で決める。
 */
export function useLast<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}

/**
 * 選んだ id のうち、いまも一覧にあるものだけを残す。行が消えた（削除した・ほかの人が消した・取り直した）後に、
 * 見えていない行を数えたり、操作に渡したりしない。
 */
export function presentIds(selected: readonly string[], present: readonly string[]): string[] {
  const here = new Set(present);
  return selected.filter((id) => here.has(id));
}

/** turn は出した回数。同じ文を続けて出しても、帯の中身を作り直すための番号。 */
type NoticeState = { tone: 'success' | 'error'; text: ReactNode; turn: number };

/**
 * ページの上の知らせの帯。結果を読み上げる（失敗は role="alert"、成功は role="status"）。
 * report は失敗の文があればそれを、無ければ成功の文を出す。show は成功の文をそのまま出す。
 */
export function useNotice(): { notice: ReactNode; report: (failure: ReactNode, success: ReactNode) => void; show: (text: ReactNode) => void } {
  const [state, setState] = useState<NoticeState | null>(null);
  const tell = (tone: NoticeState['tone'], text: ReactNode): void => setState((previous) => ({ tone, text, turn: (previous?.turn ?? 0) + 1 }));
  return {
    notice: state ? (
      <Banner tone={state.tone} live onDismiss={() => setState(null)}>
        {/* 同じ文が続くと、文字が変わらないので読み上げは何も言わない。出すたびに中身を作り直して、変化として伝える（useLiveStatus と同じ考え方） */}
        <Fragment key={state.turn}>{state.text}</Fragment>
      </Banner>
    ) : null,
    report: (failure, success) => (failure ? tell('error', failure) : tell('success', success)),
    show: (text) => tell('success', text),
  };
}

/**
 * 開いている面（狭い器の案内・絞り込み）を、器（rootRef）が width 以上に広がったら閉じる。広い器では同じ中身を
 * ページの中に出すので、2 つ見せないため。width は CSS の @container の値と同じにする。
 */
export function useCloseWhenWide(rootRef: RefObject<HTMLElement | null>, open: boolean, setOpen: (open: boolean) => void, width: number): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!open || !root || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width >= width) setOpen(false);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [open, rootRef, setOpen, width]);
}

/** 返事を待っている間のゲートの名前（窓ごとに 1 つ）。 */
const PENDING_GATE = 'pending';

/**
 * 返事を待つ間は、Esc と外を押しても窓を閉じさせない。閉じられると、開き直して同じ操作をもう一度送れてしまい、
 * 遅れて届いた結果が、次に開いた窓に出る。ModalRoot の dismiss に渡し、待つ間の blockedMessage には labels.loading を渡す。
 */
export const pendingDismiss = (pending: boolean): DismissPolicy | undefined => (pending ? { esc: false, backdrop: false } : undefined);

/**
 * 窓の「キャンセル」。返事を待つ間は押せなくし（aria-disabled。ゲート）、押されたら「処理中」と読む。
 * ゲートを見るのは待っている間だけにする（いつも見ると、ゲートを登録する前の描画とサーバーの出力で、押せない形になる）。
 */
export function CancelButton({ pending, onClick }: { pending: boolean; onClick: () => void }): ReactNode {
  const gassan = useLabels();
  return (
    <>
      <ModalGate name={PENDING_GATE} satisfied={!pending} reason={gassan.loading} />
      <ModalButton variant="tertiary" gate={pending ? [PENDING_GATE] : undefined} onClick={onClick}>
        {gassan.cancel}
      </ModalButton>
    </>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  /** 閉じる（キャンセル・Esc・済んだ後）。 */
  onClose: () => void;
  title: ReactNode;
  description: ReactNode;
  /** 確かめるボタンの文。危険の色で出す。 */
  confirm: ReactNode;
  /** 確かめた操作。失敗の文を返すと窓の中に出し、閉じない。 */
  onConfirm: () => SubmitResult | Promise<SubmitResult>;
  /** 済んで閉じたとき（知らせを出すなど）。 */
  onDone: () => void;
  /** 済んだ後のフォーカス先。起点の行が消える操作（外す・無効にする）で渡す。キャンセルなら起点へ戻す。 */
  fallbackFocus?: RefObject<HTMLElement | null>;
}

/**
 * 取り消せない操作を確かめる窓（kind="confirm"）。失敗は窓の中に出し（role="alert"）、済んだら閉じて onDone を呼ぶ。
 */
export function ConfirmDialog({ open, onClose, title, description, confirm, onConfirm, onDone, fallbackFocus }: ConfirmDialogProps): ReactNode {
  const gassan = useLabels();
  const { common } = useTemplateLabels(COMMON_LABELS);
  const [error, setError] = useState<ReactNode>(null);
  const [done, setDone] = useState(false);
  /** 確かめた操作の返事を待っている間。閉じさせない（同じ取り消せない操作を、2 度送らせない）。 */
  const [pending, setPending] = useState(false);
  // 開き直したら、前の失敗と「済んだ」を持ち越さない
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setError(null);
      setDone(false);
    }
  }
  return (
    <ModalRoot
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      kind="confirm"
      finalFocus={done ? fallbackFocus : undefined}
      dismiss={pendingDismiss(pending)}
      blockedMessage={pending ? gassan.loading : undefined}
    >
      <ModalHeader>
        <ModalTitle>{title}</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <ModalDescription>{description}</ModalDescription>
        <FormError>{error}</FormError>
      </ModalBody>
      <ModalFooter>
        <CancelButton pending={pending} onClick={onClose} />
        <ModalButton
          variant="danger"
          onAction={async () => {
            setPending(true);
            const failure = await runAction(onConfirm, common.submitFailed);
            setPending(false);
            if (failure) {
              setError(failure);
              return;
            }
            setDone(true);
            onDone();
            onClose();
          }}
        >
          {confirm}
        </ModalButton>
      </ModalFooter>
    </ModalRoot>
  );
}

export interface SearchFormProps {
  /** いま絞り込んでいる言葉。外から変わったら（条件のクリアなど）欄も合わせる。 */
  value: string;
  /** 送ったとき（Enter か「検索」）。前後の空白は除いて渡す。 */
  onSubmit: (text: string) => void;
  /** 欄の名前（placeholder にも使う）。 */
  label: string;
  /** 渡すと form を role="search" の目印にする（名前はこの文）。ほかの絞り込みと一緒に目印の中へ置くなら渡さない。 */
  landmark?: string;
}

/**
 * 探す欄と「検索」のボタン。打つたびではなく、送ったときに絞り込む（サーバーで探す一覧・日本語の変換・読み上げのため）。
 */
export function SearchForm({ value, onSubmit, label, landmark }: SearchFormProps): ReactNode {
  const { common } = useTemplateLabels(COMMON_LABELS);
  const [draft, setDraft] = useState(value);
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    setDraft(value);
  }
  return (
    <form
      className="g-search-form"
      role={landmark ? 'search' : undefined}
      aria-label={landmark}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(draft.trim());
      }}
    >
      <ModalSearchInput aria-label={label} placeholder={label} value={draft} onChange={(event) => setDraft(event.target.value)} />
      <Button type="submit">{common.search}</Button>
    </form>
  );
}

/**
 * 投稿・コメント・返信を書く欄。アバター（飾り）・欄・送るボタン。空のまま送ったら、欄へフォーカスを戻す。
 * 送れたら欄を空にし、送れなかったら、書いた文を残して理由を出す。⌘ / Ctrl + Enter でも送れる。
 */
export function Composer({
  user,
  label,
  placeholder,
  submitLabel,
  rows = 2,
  maxLength,
  onSubmit,
  onDone,
}: {
  user?: { name: string; avatar?: string };
  label: string;
  placeholder?: string;
  submitLabel: string;
  rows?: number;
  maxLength?: number;
  onSubmit: (text: string) => SubmitResult | Promise<SubmitResult>;
  onDone: () => void;
}): ReactNode {
  const { common } = useTemplateLabels(COMMON_LABELS);
  const [text, setText] = useState('');
  const [failure, setFailure] = useState<ReactNode>(null);
  const [pending, setPending] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = text.trim();
    if (pending) return;
    if (value === '') {
      field.current?.focus();
      return;
    }
    setPending(true);
    setFailure(null);
    void runAction(() => onSubmit(value), common.submitFailed).then((error) => {
      setPending(false);
      setFailure(error);
      if (error) return;
      setText('');
      onDone();
    });
  };
  return (
    <form className="g-feed-composer" onSubmit={submit}>
      {user ? (
        <span className="g-feed-composer-avatar" aria-hidden="true">
          <Avatar name={user.name} src={user.avatar} />
        </span>
      ) : null}
      <div className="g-feed-composer-main">
        <ModalTextarea
          ref={field}
          aria-label={label}
          placeholder={placeholder}
          rows={rows}
          maxLength={maxLength}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={submitOnModEnter}
        />
        <FormError>{failure}</FormError>
        <div className="g-feed-composer-actions">
          <Button variant="primary" type="submit" loading={pending}>
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
