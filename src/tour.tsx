import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

import { ModalBody } from './body';
import { useModalContext } from './context';
import { ModalButton, ModalFooter } from './footer';
import { ModalClose, ModalHeader, ModalTitle } from './header';
import { listSeparator } from './internal/dates';
import { hasResizeObserver, warnDuplicateKeys, warnOnce } from './internal/dom';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { placePopup } from './internal/popup';
import { useEvent } from './internal/use-event';
import { useLabels } from './labels';
import { ModalRoot } from './root';
import type { CloseReason } from './types';

const cx = (base: string, extra?: string | false): string => (extra ? `${base} ${extra}` : base);

/** ツアーの 1 つの手順。 */
export interface TourStep {
  id: string;
  /** 指す要素。CSS のセレクタか ref。省くと（見つからないときも）、画面の中央に出す。 */
  target?: string | RefObject<HTMLElement | null>;
  /** 手順の見出し。窓の名前にもなる。 */
  title: string;
  /** 手順の説明。 */
  content: ReactNode;
  /** 的の上下の、先に試す側。既定 'below'（入らなければ反対の側）。 */
  side?: 'below' | 'above';
}

export interface TourProps extends DataAttributes {
  /** 開いているか。常時マウントし、この prop で開閉する。 */
  open: boolean;
  /**
   * 閉じる要求。理由つきで届く: 最後の手順の「完了」は 'submit'、閉じるボタンは 'close-button'、Esc は 'esc'。
   * 最後まで見たかどうかは、理由で分かる。
   */
  onOpenChange: (open: boolean, reason: CloseReason) => void;
  steps: readonly TourStep[];
  /** いまの手順（0 から）。渡さなければ部品が持ち、閉じ切るたびに最初（defaultStep）へ戻す。 */
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  className?: string;
}

/** 的を囲む枠の、的からのはみ出し（px）。 */
const RING = 4;
/** 枠とパネルの隙間（px）。 */
const GAP = 8;
/** 画面の端に残す余白（px。placePopup と同じ）。 */
const MARGIN = 8;
/** 的の上下に残る高さが、これ（か、パネルの高さ）に満たなければ、パネルは画面の中央に出す（px）。 */
const MIN_ROOM = 200;

interface Spot {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 的を探す。見えていない的（文書から外れた・display: none で箱が無い）は、無いものとして扱う（測ると、画面の左上の隅になる）。 */
function findTarget(target: TourStep['target']): HTMLElement | null {
  const element = target === undefined ? null : typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target.current;
  if (!element?.isConnected) return null;
  const rect = element.getBoundingClientRect();
  return rect.width === 0 && rect.height === 0 ? null : element;
}

function inView(rect: DOMRect): boolean {
  return rect.top >= 0 && rect.left >= 0 && rect.bottom <= window.innerHeight && rect.right <= document.documentElement.clientWidth;
}

/** パネルの位置の指定を外す（窓の中央寄せが効いて、画面の中央に戻る）。 */
function centre(panel: HTMLElement): void {
  panel.style.removeProperty('top');
  panel.style.removeProperty('left');
  panel.style.removeProperty('transform-origin');
  panel.style.removeProperty('--g-popup-room');
  delete panel.dataset.side;
}

interface TourPanelProps {
  active: TourStep;
  index: number;
  total: number;
  bodyId: string;
  onGo: (step: number) => void;
}

/** パネルの中身。ModalRoot の中に置くのは、読み上げ（announce）とパネルの要素を、モーダルの文脈から受け取るため。 */
function TourPanel({ active, index, total, bodyId, onGo }: TourPanelProps): ReactNode {
  const labels = useLabels();
  const { open, panelRef, announce } = useModalContext('Tour');
  const last = index === total - 1;

  const shown = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!open) {
      shown.current = null;
      return;
    }
    const panel = panelRef.current;
    if (panel && shown.current !== null && shown.current !== index) {
      // 「戻る」は最初の手順で消える。フォーカスが行き場を失ったら、「次へ」へ送る
      if (!panel.contains(panel.ownerDocument.activeElement)) panel.querySelector<HTMLElement>('.g-tour-next')?.focus();
      // 名前と説明は、開いたときにしか読まれない。変わった手順を、位置・見出し・説明の順に読み上げる
      const text = panel.ownerDocument.getElementById(bodyId)?.textContent ?? '';
      announce([labels.step(index + 1, total), active.title, text].filter(Boolean).join(listSeparator(labels.locale)));
    }
    shown.current = index;
  }, [open, index, total, active.title, bodyId, panelRef, announce, labels]);

  return (
    <>
      {/* パネルが狭いので、見出しと閉じるボタンを 1 行に置く（モーダルの、操作の行は使わない） */}
      <ModalHeader>
        <ModalTitle>{active.title}</ModalTitle>
        <ModalClose />
      </ModalHeader>
      <ModalBody>
        <div id={bodyId} className="g-tour-content">
          {active.content}
        </div>
      </ModalBody>
      <ModalFooter
        note={
          <>
            <span aria-hidden="true">
              {index + 1} / {total}
            </span>
            <span className="g-sr-only">{labels.step(index + 1, total)}</span>
          </>
        }
      >
        {index > 0 ? (
          <ModalButton variant="tertiary" onClick={() => onGo(index - 1)}>
            {labels.back}
          </ModalButton>
        ) : null}
        <ModalButton variant="primary" className="g-tour-next" closeOnClick={last ? 'submit' : false} onClick={last ? undefined : () => onGo(index + 1)}>
          {last ? labels.tourDone : labels.next}
        </ModalButton>
      </ModalFooter>
    </>
  );
}

/**
 * ツアー。U-75。画面の上の部品を 1 つずつ指して、使い方を順に見せる。
 *
 * モーダルの上に組んである（kind="flow"）。開いている間、ページは止まり（inert）、フォーカスはツアーの中を巡る。
 * スクリムに穴を開けて、いまの手順の的（`target`）を見せ、パネルを的の下（入らなければ上）に置く。
 * 的が画面の外にあれば、先に画面の中へ送る。的が無い手順と、的が見つからない手順は、画面の中央に出す。
 * 窓の名前は手順の見出し、説明は手順の本文。手順が変わったら、位置（「5ステップ中2ステップ目」）・見出し・本文を読み上げる。
 * 開いたときのフォーカスは「次へ」に置く（Enter で進める）。Esc と閉じるボタンで、いつでも抜けられる。
 * スクリムを押しても閉じない（押し間違いで、ツアーを失わせない）。
 */
export function Tour({ open, onOpenChange, steps, step, defaultStep = 0, onStepChange, className, ...rest }: TourProps): ReactNode {
  const bodyId = `${useId()}-tour`;
  const rootRef = useRef<HTMLDialogElement | null>(null);
  const nextRef = useRef<HTMLElement | null>(null);
  const [inner, setInner] = useState(defaultStep);
  const index = Math.min(steps.length - 1, Math.max(0, step ?? inner));
  const active = steps[index];
  const shown = open && active !== undefined;
  const go = (next: number): void => {
    if (step === undefined) setInner(next);
    onStepChange?.(next);
  };

  warnDuplicateKeys(
    'Tour',
    'steps[].id',
    steps.map((item) => item.id),
  );

  const [spot, setSpot] = useState<Spot | null>(null);

  /** 的を測り、穴の位置を決め、パネルを的のそばに置く。的が無ければ、どちらも外す。 */
  const place = useEvent(() => {
    const dialog = rootRef.current;
    const panel = dialog?.querySelector<HTMLElement>('.g-panel');
    // 開く前（display: none）は、パネルの大きさを測れない
    if (!shown || !dialog?.open || !panel) return;
    const target = findTarget(active.target);
    if (active.target !== undefined && !target) {
      warnOnce(`tour-target-missing-${active.id}`, `Tour: 手順 "${active.id}" の target が見つからないか、見えていない。画面の中央に出した。`);
    }
    if (!target) {
      centre(panel);
      setSpot(null);
      return;
    }
    const rect = target.getBoundingClientRect();
    const next = { x: rect.left - RING, y: rect.top - RING, width: rect.width + RING * 2, height: rect.height + RING * 2 };
    setSpot((previous) => (previous && previous.x === next.x && previous.y === next.y && previous.width === next.width && previous.height === next.height ? previous : next));
    // 的が画面の高さをほとんど使っていると、上下のどちらにも入らない。押し潰さずに、中央へ出す
    panel.style.removeProperty('--g-popup-room');
    const room = Math.max(rect.top, window.innerHeight - rect.bottom) - RING - GAP - MARGIN;
    if (room < Math.min(panel.offsetHeight, MIN_ROOM)) centre(panel);
    else placePopup(target, panel, { side: active.side, align: 'center', matchWidth: false, gap: RING + GAP });
  });

  /** 的が画面の外にあれば（一部でも）、画面の中へ送る。 */
  const targetKey = active?.target;
  const reveal = useEvent(() => {
    const target = findTarget(targetKey);
    if (target && !inView(target.getBoundingClientRect())) target.scrollIntoView?.({ block: 'center', inline: 'nearest' });
  });

  // 手順が変わったら（開いたときも）、測る前に、的を画面の中へ送る
  useLayoutEffect(() => {
    if (shown) reveal();
  }, [shown, index, targetKey, reveal]);

  // 描くたびに置き直す（説明の長さでパネルの高さが変わる。的が後から現れることもある）。
  // 開いたときのフォーカスの先（「次へ」）も、ここで掴む（ボタンは ModalRoot の中で描かれる）
  useLayoutEffect(() => {
    nextRef.current = rootRef.current?.querySelector<HTMLElement>('.g-tour-next') ?? null;
    place();
  });

  // 開いた直後に置く。モーダルが showModal() するのは effect の中で、子の effect は親より先に走るので、ここでは開いている
  useEffect(() => {
    if (shown) place();
  }, [shown, place]);

  // 開いている間、窓の大きさ・スクロール・的とパネルの大きさ・ほかの動き（下のモーダルが縮む動きなど）に付いていく
  useEffect(() => {
    if (!shown) return undefined;
    let frame = 0;
    const follow = (): void => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        place();
      });
    };
    // 窓の大きさが変わると（端末の向きを変えたときなど）、的が画面の外へ出ることがある。送り直してから測る
    const resize = (): void => {
      reveal();
      follow();
    };
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', follow, true);
    document.addEventListener('transitionend', follow, true);
    const observer = hasResizeObserver() ? new ResizeObserver(follow) : null;
    const target = findTarget(targetKey);
    if (target) observer?.observe(target);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', follow, true);
      document.removeEventListener('transitionend', follow, true);
      observer?.disconnect();
    };
  }, [shown, targetKey, place, reveal]);

  const style = spot
    ? ({
        '--g-tour-x': `${String(spot.x)}px`,
        '--g-tour-y': `${String(spot.y)}px`,
        '--g-tour-w': `${String(spot.width)}px`,
        '--g-tour-h': `${String(spot.height)}px`,
      } as CSSProperties)
    : undefined;

  return (
    <ModalRoot
      {...domPassthrough(rest, 'Tour')}
      ref={rootRef}
      kind="flow"
      size="sm"
      scrim="strong"
      placement="center"
      open={shown}
      onOpenChange={onOpenChange}
      // 部品が手順を持つときは、閉じ切ってから最初へ戻す（閉じる動きの間に、中身を変えない）
      onExited={() => setInner(defaultStep)}
      initialFocus={nextRef}
      aria-describedby={bodyId}
      className={cx(cx('g-tour', spot !== null && 'g-tour-spot'), className)}
      style={style}
    >
      {active ? <TourPanel active={active} index={index} total={steps.length} bodyId={bodyId} onGo={go} /> : null}
    </ModalRoot>
  );
}
