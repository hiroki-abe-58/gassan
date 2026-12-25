/**
 * 2 段階認証の登録（P-73 TwoFactorSetupPage）。
 *
 * QR コードの中身・読み取れない人のための鍵とリンク・コードを確かめる流れ・確かめた後の画面（見出しへのフォーカスと
 * バックアップコード）を見る。QR コードの絵そのもの（符号）は tests/qr-code.test.tsx、形は templates.css。
 */
import { readFileSync } from 'node:fs';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GassanProvider, SiteProvider, TwoFactorSetupPage, englishLabels, qrMatrix } from '../src';
import { qrPath } from '../src/internal/qr';

afterEach(() => {
  vi.restoreAllMocks();
});

const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const URI = `otpauth://totp/Atlas:sato%40example.com?secret=${SECRET}&issuer=Atlas`;
const CODES = ['7k2m-9qxd', 'p4vn-c8ht', 'w3rj-5ygb', 'h6zt-2fla'];

const renderInSite = (node: ReactNode) =>
  render(
    <SiteProvider name="Atlas" links={{ home: '/' }}>
      {node}
    </SiteProvider>,
  );

describe('2 段階認証の登録 / P-73', () => {
  it('P-73 手順は番号つきの 2 つ。QR コードは渡した設定を描き、名前を持つ（鍵の文字列は読み上げない）', () => {
    renderInSite(<TwoFactorSetupPage uri={URI} secret={SECRET} onSubmit={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 1, name: '2 段階認証を設定する' })).toBeInTheDocument();
    const steps = within(document.querySelector('ol.g-auth-steps') as HTMLElement).getAllByRole('listitem');
    expect(steps).toHaveLength(2);
    expect(steps[0]).toHaveTextContent('認証アプリで、QR コードを読み取ります。');
    expect(steps[1]).toHaveTextContent('認証アプリに表示された 6 桁の確認コードを入力します。');
    const qr = screen.getByRole('img', { name: '認証アプリに登録する QR コード' });
    expect(qr).toHaveClass('g-qr', 'g-auth-qr');
    // 描いたセルは、渡した URI の QR コードそのもの
    expect(qr.querySelector('path[fill="#000"]')).toHaveAttribute('d', qrPath(qrMatrix(URI) ?? []));
    expect(qr).not.toHaveTextContent(SECRET);
    // 器（カード）に収まる大きさ
    expect(qr.style.getPropertyValue('--g-qr-size')).toBe('176px');
  });

  it('P-73 読み取れない人のために、同じ端末のアプリで開くリンクと、4 文字ずつ区切った鍵を出す。コピーは区切らない', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderInSite(<TwoFactorSetupPage uri={URI} secret={SECRET} onSubmit={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'この端末の認証アプリで開く' })).toHaveAttribute('href', URI);
    expect(document.querySelector('.g-auth-secret code')).toHaveTextContent('JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP');
    await user.click(screen.getByRole('button', { name: '鍵をコピー' }));
    expect(writeText).toHaveBeenCalledWith(SECRET);
  });

  it('P-73 コードは 1 つの欄（one-time-code）で、桁がそろうと送り、違えば消して欄へ戻す', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValueOnce({ error: true }).mockResolvedValueOnce(undefined);
    renderInSite(<TwoFactorSetupPage uri={URI} secret={SECRET} onSubmit={onSubmit} />);
    const code = screen.getByLabelText('確認コード');
    expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    expect(screen.getByRole('button', { name: '有効にする' })).toBeInTheDocument();
    await user.type(code, '000000');
    expect(onSubmit).toHaveBeenCalledWith({ code: '000000' });
    expect(await screen.findByRole('alert')).toHaveTextContent('コードが違います。');
    expect(code).toHaveValue('');
    expect(code).toHaveFocus();
    // QR コードと鍵は、そのまま残る（やり直せる）
    expect(screen.getByRole('img', { name: '認証アプリに登録する QR コード' })).toBeInTheDocument();
  });

  it('P-73 確かめたら、見出しへフォーカスを移して、有効にしたことを伝える。QR コードと鍵は消える', async () => {
    const user = userEvent.setup();
    renderInSite(<TwoFactorSetupPage uri={URI} secret={SECRET} onSubmit={() => undefined} doneHref="/settings" />);
    await user.type(screen.getByLabelText('確認コード'), '123456');
    const heading = await screen.findByRole('heading', { level: 1, name: '2 段階認証を有効にしました' });
    expect(heading).toHaveFocus();
    expect(document.querySelector('.g-auth-description')).toHaveTextContent('次のログインから、認証アプリの確認コードが必要になります。');
    expect(screen.queryByRole('img')).toBeNull();
    expect(document.body).not.toHaveTextContent('JBSW');
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('link', { name: '完了' })).toHaveAttribute('href', '/settings');
  });

  it('P-73 バックアップコードは、確かめた後にだけ見せる。onSubmit の中で受け取って渡せばよい', async () => {
    const user = userEvent.setup();
    function Page(): ReactNode {
      const [codes, setCodes] = useState<readonly string[]>([]);
      return (
        <TwoFactorSetupPage
          uri={URI}
          secret={SECRET}
          backupCodes={codes}
          doneHref="/settings"
          onSubmit={async () => {
            await Promise.resolve();
            setCodes(CODES);
          }}
        />
      );
    }
    renderInSite(<Page />);
    expect(screen.queryByText('7k2m-9qxd')).toBeNull();
    await user.type(screen.getByLabelText('確認コード'), '123456');
    const heading = await screen.findByRole('heading', { level: 1, name: 'バックアップコードを控えてください' });
    expect(heading).toHaveFocus();
    expect(document.querySelector('.g-auth-description')).toHaveTextContent('2 段階認証を有効にしました。');
    expect(document.querySelector('.g-auth-description')).toHaveTextContent('この画面を離れると、もう表示できません。');
    const list = screen.getByRole('list', { name: 'バックアップコード' });
    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual(CODES);
    expect(screen.getByRole('link', { name: '完了' })).toHaveAttribute('href', '/settings');
  });

  it('P-73 バックアップコードは、まとめてコピーでき、ファイルにも保存できる（1 行に 1 つ）', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderInSite(<TwoFactorSetupPage uri={URI} secret={SECRET} backupCodes={CODES} onSubmit={() => undefined} />);
    await user.type(screen.getByLabelText('確認コード'), '123456');
    await user.click(await screen.findByRole('button', { name: 'すべてコピー' }));
    expect(writeText).toHaveBeenCalledWith(CODES.join('\n'));
    const save = screen.getByRole('link', { name: 'ファイルに保存' });
    expect(save).toHaveAttribute('download', 'backup-codes.txt');
    expect(decodeURIComponent((save.getAttribute('href') ?? '').replace('data:text/plain;charset=utf-8,', ''))).toBe(CODES.join('\n'));
    // 行き先を渡していなければ、「完了」は出さない
    expect(screen.queryByRole('link', { name: '完了' })).toBeNull();
  });

  it('P-73 やめる道は、行き先を渡したときだけ出す。見出しと説明は差し替えられ、桁数は説明と欄に効く', () => {
    const { unmount } = renderInSite(<TwoFactorSetupPage uri={URI} secret={SECRET} onSubmit={vi.fn()} />);
    expect(screen.queryByRole('link', { name: 'キャンセル' })).toBeNull();
    unmount();
    renderInSite(
      <TwoFactorSetupPage uri={URI} secret={SECRET} onSubmit={vi.fn()} cancelHref="/settings" length={8} title="認証アプリを登録する" description="管理者は必須です。" />,
    );
    expect(screen.getByRole('link', { name: 'キャンセル' })).toHaveAttribute('href', '/settings');
    expect(screen.getByRole('heading', { level: 1, name: '認証アプリを登録する' })).toBeInTheDocument();
    expect(document.querySelector('.g-auth-description')).toHaveTextContent('管理者は必須です。');
    expect(document.querySelector('.g-auth-steps > li:last-child > p')).toHaveTextContent('認証アプリに表示された 8 桁の確認コードを入力します。');
    expect(screen.getByLabelText('確認コード')).toHaveAttribute('maxlength', '8');
  });

  it('P-73 文言は、言語の設定に従う（英語）', async () => {
    const user = userEvent.setup();
    render(
      <GassanProvider labels={englishLabels}>
        <SiteProvider name="Atlas" links={{ home: '/' }}>
          <TwoFactorSetupPage uri={URI} secret={SECRET} backupCodes={CODES} onSubmit={() => undefined} cancelHref="/settings" />
        </SiteProvider>
      </GassanProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Set up two-step verification' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'QR code to add to your authenticator app' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open in an authenticator app on this device' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy key' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Turn on' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cancel' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Verification code'), '123456');
    expect(await screen.findByRole('heading', { level: 1, name: 'Save your backup codes' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Backup codes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy all' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Save as a file' })).toBeInTheDocument();
  });

  it('P-73 手順の番号は一覧の印のまま出し（項目を grid や flex にしない）、鍵とコードは等幅で、狭い器では折り返す', () => {
    const css = readFileSync('src/templates.css', 'utf8');
    expect(css).toMatch(/\.g-auth-steps \{ margin: 0; padding-inline-start: 1\.5em; \}/);
    expect(css).not.toMatch(/\.g-auth-steps > li \{[^}]*display:/);
    expect(css).toMatch(/\.g-auth-qr \{ margin-inline: auto; \}/);
    expect(css).toMatch(/:is\(\.g-auth-secret, \.g-auth-codes\) code \{[^}]*font-family: ui-monospace[^}]*overflow-wrap: anywhere;/);
    expect(css).toMatch(/\.g-auth-codes \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);[^}]*list-style: none;/);
    // 鍵が折り返しても、コピーのボタンは鍵の右に残る
    expect(css).toMatch(/\.g-auth-secret \{ display: grid; grid-template-columns: minmax\(0, 1fr\) auto;/);
  });
});
