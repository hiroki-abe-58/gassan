/**
 * ツアー（U-75 Tour）。
 *
 * jsdom はレイアウトも top layer も持たない（穴の見た目・パネルが的の下に出ること・ページが止まること・
 * フォーカスがツアーの中を巡ることは測れない）。ここでは、役割・名前・説明・手順の送り・閉じる理由・読み上げと、
 * 的の位置（getBoundingClientRect を差し替える）から窓に書く値を見る。
 * 見た目と本物のキー操作は、ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, Tour, englishLabels, type TourStep } from '../src';
import { resetWarnings } from '../src/internal/dom';
import { pressEscape } from './utils';

const css = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const STEPS: TourStep[] = [
  { id: 'welcome', title: 'ようこそ', content: '主な機能を 3 つ紹介します。' },
  { id: 'create', target: '#create', title: 'プロジェクトを作る', content: 'ここから新しいプロジェクトを作れます。' },
  { id: 'search', target: '#search', title: '検索する', content: '名前の一部で探せます。', side: 'above' },
];

/** jsdom の画面は 1024 × 768 とする（clientWidth は 0 を返すので、差し替える）。 */
beforeEach(() => {
  resetWarnings();
  Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1024 });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  Reflect.deleteProperty(document.documentElement, 'clientWidth');
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  vi.useRealTimers();
});

function place(element: Element, box: { top: number; left: number; width: number; height: number }): void {
  element.getBoundingClientRect = () => new DOMRect(box.left, box.top, box.width, box.height);
}

/** 的になるボタンを 2 つ置いたページ。的の位置は、描く前に決めておく。 */
function Page({ children }: { children: ReactNode }): ReactNode {
  return (
    <>
      <button
        type="button"
        id="create"
        ref={(node) => {
          if (node) place(node, { top: 100, left: 200, width: 120, height: 40 });
        }}
      >
        作成
      </button>
      <input
        id="search"
        aria-label="検索"
        ref={(node) => {
          if (node) place(node, { top: 600, left: 40, width: 300, height: 40 });
        }}
      />
      {children}
    </>
  );
}

const tour = (): HTMLDialogElement => {
  const dialog = document.querySelector<HTMLDialogElement>('dialog.g-tour');
  if (!dialog) throw new Error('ツアーが無い');
  return dialog;
};
const panel = (): HTMLElement => {
  const element = tour().querySelector<HTMLElement>('.g-panel');
  if (!element) throw new Error('パネルが無い');
  return element;
};
const button = (name: string): HTMLElement => within(tour()).getByRole('button', { name });
const position = (): string => tour().querySelector('.g-footer-note [aria-hidden="true"]')?.textContent ?? '';
const hole = (): (string | null)[] => ['--g-tour-x', '--g-tour-y', '--g-tour-w', '--g-tour-h'].map((name) => tour().style.getPropertyValue(name) || null);

describe('ツアー / U-75', () => {
  it('U-75 モーダル（flow）の窓で、名前は手順の見出し、説明は手順の本文。位置を「1 / 3」と読み上げの文で出す', () => {
    render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={STEPS} data-testid="tour" className="mine" />
      </Page>,
    );
    const dialog = screen.getByRole('dialog', { name: 'ようこそ' });
    expect(dialog).toBe(tour());
    expect(dialog).toHaveAttribute('data-testid', 'tour');
    expect(dialog).toHaveClass('g-dialog', 'g-tour', 'mine');
    expect(dialog).toHaveAttribute('data-kind', 'flow');
    expect(dialog).toHaveAttribute('data-size', 'sm');
    expect(dialog).toHaveAttribute('data-placement', 'center');
    expect(dialog).toHaveAccessibleDescription('主な機能を 3 つ紹介します。');
    expect(within(dialog).getByRole('heading', { level: 2, name: 'ようこそ' })).toBeInTheDocument();

    expect(position()).toBe('1 / 3');
    expect(dialog.querySelector('.g-footer-note .g-sr-only')).toHaveTextContent('3ステップ中1ステップ目');
    // 最初の手順に「戻る」は無い。並びは、閉じる → 次へ
    expect(within(dialog).getAllByRole('button').map((item) => item.textContent)).toEqual(['', '次へ']);
    expect(button('閉じる')).toBeInTheDocument();
  });

  it('U-75 開いたときのフォーカスは「次へ」に置く（Enter で進める）', () => {
    function Harness(): ReactNode {
      const [open, setOpen] = useState(false);
      return (
        <Page>
          <button type="button" onClick={() => setOpen(true)}>
            使い方を見る
          </button>
          <Tour open={open} onOpenChange={setOpen} steps={STEPS} />
        </Page>
      );
    }
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: '使い方を見る' }));
    expect(button('次へ')).toHaveFocus();
  });

  it('U-75 「次へ」「戻る」で手順を送り、onStepChange に届く（開いたときは呼ばない）。最後の手順のボタンは「完了」', async () => {
    const user = userEvent.setup();
    const onStepChange = vi.fn();
    render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={STEPS} onStepChange={onStepChange} />
      </Page>,
    );
    expect(onStepChange).not.toHaveBeenCalled();

    await user.click(button('次へ'));
    expect(onStepChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('dialog', { name: 'プロジェクトを作る' })).toHaveAccessibleDescription('ここから新しいプロジェクトを作れます。');
    expect(position()).toBe('2 / 3');
    expect(within(tour()).getAllByRole('button').map((item) => item.textContent)).toEqual(['', '戻る', '次へ']);

    await user.click(button('次へ'));
    expect(position()).toBe('3 / 3');
    expect(within(tour()).queryByRole('button', { name: '次へ' })).toBeNull();
    expect(button('完了')).toHaveAttribute('data-variant', 'primary');

    await user.click(button('戻る'));
    expect(onStepChange).toHaveBeenLastCalledWith(1);
    expect(position()).toBe('2 / 3');
    expect(onStepChange).toHaveBeenCalledTimes(3);
  });

  it('U-75 最後の手順の「完了」は submit、Esc は esc、閉じるボタンは close-button で閉じる要求を出す。スクリムを押しても閉じない', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Page>
        <Tour open onOpenChange={onOpenChange} steps={STEPS} defaultStep={2} />
      </Page>,
    );
    const scrim = tour().querySelector<HTMLElement>('.g-scrim');
    if (!scrim) throw new Error('スクリムが無い');
    await user.click(scrim);
    expect(onOpenChange).not.toHaveBeenCalled();

    await user.click(button('完了'));
    expect(onOpenChange).toHaveBeenLastCalledWith(false, 'submit');
    act(() => {
      pressEscape(tour());
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(false, 'esc');
    await user.click(button('閉じる'));
    expect(onOpenChange).toHaveBeenLastCalledWith(false, 'close-button');
    expect(onOpenChange).toHaveBeenCalledTimes(3);
  });

  it('U-75 手順が変わったら、位置・見出し・本文を、この順に 1 つの文で読み上げる（開いたときは読み上げない）', () => {
    vi.useFakeTimers();
    render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={STEPS} />
      </Page>,
    );
    const status = within(tour()).getByRole('status');
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(status).toHaveTextContent('');

    fireEvent.click(button('次へ'));
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(status.textContent).toBe('3ステップ中2ステップ目、プロジェクトを作る、ここから新しいプロジェクトを作れます。');
  });

  it('U-75 的を測って、穴の位置と大きさ（的より 4px ずつ広い）を窓に書き、パネルを的の下（side="above" なら上）に、中央をそろえて置く', () => {
    render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={STEPS} defaultStep={1} />
      </Page>,
    );
    expect(tour()).toHaveClass('g-tour-spot');
    expect(hole()).toEqual(['196px', '96px', '128px', '48px']);
    // 的の下の端（140）から、枠の 4px と隙間の 8px を空ける
    expect(panel().style.top).toBe('152px');
    expect(panel()).toHaveAttribute('data-side', 'below');
    // jsdom ではパネルの幅が 0 なので、左の端は的の中央（260）
    expect(panel().style.left).toBe('260px');

    fireEvent.click(button('次へ'));
    expect(hole()).toEqual(['36px', '596px', '308px', '48px']);
    // 的の上の端（600）から 12px 上が、パネルの下の端（jsdom ではパネルの高さが 0）
    expect(panel().style.top).toBe('588px');
    expect(panel()).toHaveAttribute('data-side', 'above');
  });

  it('U-75 的の無い手順と、的が見つからない手順は、穴を作らず、パネルの位置も書かない（画面の中央に出る）。見つからないときは開発時に知らせる', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const steps: TourStep[] = [STEPS[1] as TourStep, { id: 'gone', target: '#gone', title: '消えた的', content: '的が無い。' }, STEPS[0] as TourStep];
    render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={steps} />
      </Page>,
    );
    expect(panel().style.top).toBe('152px');
    expect(warn).not.toHaveBeenCalled();

    fireEvent.click(button('次へ'));
    expect(tour()).not.toHaveClass('g-tour-spot');
    expect(hole()).toEqual([null, null, null, null]);
    expect([panel().style.top, panel().style.left, panel().style.transformOrigin, panel().style.getPropertyValue('--g-popup-room')]).toEqual(['', '', '', '']);
    expect(panel()).not.toHaveAttribute('data-side');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('Tour: 手順 "gone" の target が見つからない');

    fireEvent.click(button('次へ'));
    expect(tour()).not.toHaveClass('g-tour-spot');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('U-75 的が見えていない（display: none で大きさが無い・文書から外れた）ときも、見つからないのと同じに扱う（画面の左上の隅に穴を開けない）', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const loose = { current: document.createElement('button') };
    const steps: TourStep[] = [
      { id: 'hidden', target: '#folded', title: '畳んだ中の的', content: '畳んだメニューの中にある。' },
      { id: 'loose', target: loose, title: '外れた的', content: '文書から外れている。' },
    ];
    render(
      <Page>
        <button
          type="button"
          id="folded"
          ref={(node) => {
            if (node) place(node, { top: 0, left: 0, width: 0, height: 0 });
          }}
        >
          畳んだ中
        </button>
        <Tour open onOpenChange={() => {}} steps={steps} />
      </Page>,
    );
    expect(tour()).not.toHaveClass('g-tour-spot');
    expect(hole()).toEqual([null, null, null, null]);
    expect([panel().style.top, panel().style.left]).toEqual(['', '']);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('Tour: 手順 "hidden" の target が見つからない');
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();

    fireEvent.click(button('次へ'));
    expect(tour()).not.toHaveClass('g-tour-spot');
    expect(hole()).toEqual([null, null, null, null]);
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('U-75 的は ref でも渡せる。的が画面の外にあれば、測る前に画面の中へ送り、中にあれば送らない', () => {
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function scrollIntoView(this: Element): void {
      scrolled.push(this.id);
      // 送った後は、画面の中にある
      place(this, { top: 300, left: 40, width: 200, height: 40 });
    };
    function Harness(): ReactNode {
      const farRef = useRef<HTMLDivElement>(null);
      return (
        <Page>
          <div
            id="far"
            ref={(node) => {
              farRef.current = node;
              if (node && scrolled.length === 0) place(node, { top: 2000, left: 40, width: 200, height: 40 });
            }}
          />
          <Tour
            open
            onOpenChange={() => {}}
            steps={[
              { id: 'near', target: '#create', title: '近い的', content: '画面の中。' },
              { id: 'far', target: farRef, title: '遠い的', content: '画面の外。' },
            ]}
          />
        </Page>
      );
    }
    render(<Harness />);
    expect(scrolled).toEqual([]);

    fireEvent.click(button('次へ'));
    expect(scrolled).toEqual(['far']);
    expect(hole()).toEqual(['36px', '296px', '208px', '48px']);
  });

  it('U-75 的が画面の高さをほとんど使っていて、上下のどちらにもパネルが入らなければ、穴はそのままに、パネルを画面の中央に出す', () => {
    function Harness(): ReactNode {
      return (
        <>
          <aside
            id="side"
            ref={(node) => {
              if (node) place(node, { top: 0, left: 0, width: 240, height: 768 });
            }}
          />
          <Tour open onOpenChange={() => {}} steps={[{ id: 'side', target: '#side', title: 'メニュー', content: 'ここから画面を切り替えます。' }]} />
        </>
      );
    }
    render(<Harness />);
    expect(tour()).toHaveClass('g-tour-spot');
    expect(hole()).toEqual(['-4px', '-4px', '248px', '776px']);
    expect([panel().style.top, panel().style.left]).toEqual(['', '']);
    expect(panel()).not.toHaveAttribute('data-side');
  });

  it('U-75 窓の大きさが変わったら、的を測り直して、穴とパネルを付いていかせる', () => {
    vi.useFakeTimers();
    render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={STEPS} defaultStep={1} />
      </Page>,
    );
    expect(hole()).toEqual(['196px', '96px', '128px', '48px']);

    const target = document.getElementById('create');
    if (!target) throw new Error('的が無い');
    place(target, { top: 300, left: 500, width: 120, height: 40 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(50);
    });
    expect(hole()).toEqual(['496px', '296px', '128px', '48px']);
    expect(panel().style.top).toBe('352px');
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();

    // 窓が変わって的が画面の外へ出たら（端末の向きを変えたときなど）、画面の中へ送り直す
    place(target, { top: 900, left: 500, width: 120, height: 40 });
    act(() => {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(50);
    });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('U-75 「戻る」にフォーカスがあるまま最初の手順へ戻ると、消えたボタンの代わりに「次へ」へフォーカスを送る', async () => {
    const user = userEvent.setup();
    render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={STEPS} defaultStep={1} />
      </Page>,
    );
    await user.click(button('戻る'));
    expect(position()).toBe('1 / 3');
    expect(button('次へ')).toHaveFocus();

    // 「次へ」は残るので、押してもフォーカスはそのまま
    await user.click(button('次へ'));
    expect(button('次へ')).toHaveFocus();
  });

  it('U-75 部品が手順を持つときは、閉じ切ると最初の手順へ戻る。step を渡したときは、渡した手順のまま', async () => {
    function Harness({ controlled }: { controlled: boolean }): ReactNode {
      const [open, setOpen] = useState(true);
      const [step, setStep] = useState(0);
      return (
        <Page>
          <button type="button" onClick={() => setOpen(true)}>
            もう一度見る
          </button>
          <Tour open={open} onOpenChange={setOpen} steps={STEPS} step={controlled ? step : undefined} onStepChange={setStep} />
        </Page>
      );
    }
    const close = async (): Promise<void> => {
      act(() => {
        pressEscape(tour());
      });
      await act(async () => {
        await new Promise((done) => setTimeout(done, 250));
      });
    };

    const first = render(<Harness controlled={false} />);
    fireEvent.click(button('次へ'));
    expect(position()).toBe('2 / 3');
    await close();
    fireEvent.click(screen.getByRole('button', { name: 'もう一度見る', hidden: true }));
    expect(position()).toBe('1 / 3');
    first.unmount();

    render(<Harness controlled />);
    fireEvent.click(button('次へ'));
    await close();
    fireEvent.click(screen.getByRole('button', { name: 'もう一度見る', hidden: true }));
    expect(position()).toBe('2 / 3');
  });

  it('U-75 手順が空なら開かない。step が範囲の外なら、端の手順に収める。id の重複は開発時に知らせる', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const empty = render(<Tour open onOpenChange={() => {}} steps={[]} />);
    expect(tour().open).toBe(false);
    expect(tour().querySelector('.g-header')).toBeNull();
    empty.unmount();

    const over = render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={STEPS} step={9} />
      </Page>,
    );
    expect(position()).toBe('3 / 3');
    over.unmount();
    expect(warn).not.toHaveBeenCalled();

    render(
      <Page>
        <Tour open onOpenChange={() => {}} steps={[STEPS[0] as TourStep, { ...(STEPS[1] as TourStep), id: 'welcome' }]} />
      </Page>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('Tour');
    warn.mockRestore();
  });

  it('U-75 英語の文言でも、ボタンと位置の読み上げがそろう', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Page>
          <Tour open onOpenChange={() => {}} steps={STEPS} defaultStep={2} />
        </Page>
      </GassanProvider>,
    );
    expect(within(tour()).getAllByRole('button').map((item) => item.getAttribute('aria-label') ?? item.textContent)).toEqual(['Close', 'Back', 'Done']);
    expect(tour().querySelector('.g-footer-note .g-sr-only')).toHaveTextContent('Step 3 of 3');
  });

  it('U-75 穴は、スクリムの中の箱の影で描く（箱の外だけが暗くなる）。強制カラーでは影が消えるので、線だけを残し、幕は外す', () => {
    const spot = /\.g-tour-spot \.g-scrim::before\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(spot).toMatch(/top:\s*var\(--g-tour-y\)/);
    expect(spot).toMatch(/left:\s*var\(--g-tour-x\)/);
    expect(spot).toMatch(/width:\s*var\(--g-tour-w\)/);
    expect(spot).toMatch(/height:\s*var\(--g-tour-h\)/);
    expect(spot).toMatch(/box-shadow:\s*0 0 0 100vmax rgb\(var\(--g-scrim-rgb\) \/ var\(--g-scrim-a, var\(--g-scrim-a-default\)\)\)/);
    expect(spot).toMatch(/outline:\s*2px solid var\(--g-accent\)/);
    expect(css).toMatch(/\.g-tour-spot \.g-scrim\s*\{[^}]*background:\s*transparent/);
    // パネルは窓に対して絶対配置（位置を書かなければ、窓の中央寄せが効く）で、高さは的の上下に入るぶんまで
    const panelRule = /\.g-tour \.g-panel\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(panelRule).toMatch(/position:\s*absolute/);
    expect(panelRule).toMatch(/max-block-size:\s*min\(calc\(100% - 2 \* var\(--g-viewport-pad\)\), var\(--g-popup-room, 100%\)\)/);

    const forced = css.slice(css.lastIndexOf('.g-tour-spot .g-scrim { background: transparent; opacity: 1; }'));
    expect(forced.startsWith('.g-tour-spot .g-scrim { background: transparent; opacity: 1; }')).toBe(true);
    expect(forced).toMatch(/^[^@]*\.g-tour-spot \.g-scrim::before\s*\{\s*outline-color:\s*Highlight;\s*\}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.g-tour-spot \.g-scrim::before\s*\{\s*transition:\s*none;\s*\}/);
  });
});
