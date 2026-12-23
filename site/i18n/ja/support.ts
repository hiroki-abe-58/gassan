export default {
  lead: 'ヘルプセンターは、困った人が自分で答えを探す入口。問い合わせの一覧と詳細は、探しても解決しなかった人が、サポートの担当者とやりとりするページ。ヘルプセンターは公開ページの外枠（`SiteLayout`）に、問い合わせはアプリの枠（`AppShell`）の中に置く。',
  help: {
    title: 'ヘルプセンター',
    intro:
      '`HelpCenterPage` は、見出し・検索・カテゴリー・よく読まれている記事・問い合わせの順に並べる。検索は、送ったときに言葉を知らせるだけなので、結果のページ（`SearchPage`）へ移るのは利用側。記事のページは `DocsPage` か `ArticlePage` で作り、終わりに `ArticleFeedback` を置く。',
    code: `import { HelpCenterPage } from '@genelab/gassan';

<HelpCenterPage
  onSearch={(text) => navigate(\`/help/search?q=\${encodeURIComponent(text)}\`)}
  categories={[
    { icon: <RocketIcon />, title: 'はじめに', description: 'アカウントの作成と、最初の設定。', href: '/help/start', count: 12 },
    { icon: <CardIcon />, title: '請求と支払い', description: '請求書・支払いの方法・プランの変更。', href: '/help/billing', count: 8 },
  ]}
  popular={[
    { title: 'パスワードを忘れたとき', href: '/help/articles/password' },
    { title: '請求書を受け取る', href: '/help/articles/invoice' },
  ]}
  contactHref="/tickets/new"
/>`,
  },
  tickets: {
    title: '問い合わせの一覧と詳細',
    intro:
      '`TicketListPage` は、自分の問い合わせの一覧。`TicketDetailPage` は、1 件のやりとりと、返信の欄。状態（`open`・`pending`・`solved`・`closed`）と一覧は利用側が持ち、ページは「送られた」「解決済みにされた」を知らせる。見本では、返信を送る・解決済みにする・再開する、を試せる。',
    listLabel: '一覧',
    detailLabel: '詳細',
    code: `import { TicketDetailPage, TicketListPage } from '@genelab/gassan';

<TicketListPage
  tickets={tickets} // { id, subject, href, status, updatedAt, number, excerpt, unread }
  newHref="/tickets/new"
  views={[
    { value: 'all', label: 'すべて' },
    { value: 'active', label: '対応中' },
    { value: 'solved', label: '解決済み' },
  ]}
  view={view}
  onViewChange={setView}
/>

<TicketDetailPage
  backHref="/tickets"
  subject={ticket.subject}
  status={ticket.status}
  number={ticket.number}
  details={[{ term: '種類', details: '請求' }]}
  messages={messages} // { id, author: { name, staff }, at, body, attachments }
  currentUser={me}
  onReply={async (text) => { await api.reply(ticket.id, text); }}
  onSolve={() => api.solve(ticket.id)}
  onReopen={() => api.reopen(ticket.id)}
/>`,
  },
  behavior: {
    title: '作りの考え方',
    body: [
      'ヘルプセンターは、自分で解決できる道（検索・カテゴリー・よく読まれている記事）を、問い合わせより先に並べる。問い合わせの節は、ページの終わりに 1 つだけ置く。',
      '検索は `role="search"` の目印にして、打つたびではなく、送ったときに知らせる。日本語の変換の途中で結果が動かず、読み上げでも、いつ結果が出たかが分かる。',
      'カテゴリーは一覧で、題（`h3`）がリンクになる。カードの全体は押せない。印は飾りで、記事の数は言葉で添える。',
      '問い合わせの状態は 4 つ。`open` は、サポートが対応している。`pending` は、問い合わせた人の返信を待っている。`solved` は解決済みで、再開できる。`closed` は終了で、もう書き込めない。',
      '状態は、色だけでなく言葉で書く。読んでいない返信も、太字だけにせず「新しい返信」の印で示す。',
      '一覧の行は、件名がリンク。行の全体は押せない。日時は「5 分前」のように書き、絶対の日時は `title` に持つ。',
      'やりとりは、古い順の一覧。1 通ずつが `article` で、名前は、書いた人と日時。サポートの担当者は、色ではなく「サポート」の印で示す。',
      '返信の欄は ⌘ / Ctrl + Enter でも送れる。送れたら欄を空にして知らせ、送れなかったら、書いた文を残して理由を出す。',
      '「解決済みにする」と「問い合わせを再開する」は、同じ場所の 1 つのボタンが替わる。押した後も、フォーカスがそこに残る。両方を使うなら、`onSolve` と `onReopen` の両方を渡す。',
      '解決済みの間は、返信の欄の代わりに案内を出す。終了した問い合わせには、ボタンも欄も出さない。',
      '新しい問い合わせを書くページは、`ContactPage`（公開ページ）か `ResourceFormPage`（アプリの中）で作る。',
    ],
  },
  a11yCaption: 'ヘルプセンターと問い合わせの仕様',
  samples: {
    nav: '問い合わせ',
    categories: {
      start: { title: 'はじめに', description: 'アカウントの作成と、最初の設定。' },
      billing: { title: '請求と支払い', description: '請求書・支払いの方法・プランの変更。' },
      team: { title: 'チームの管理', description: 'メンバーの招待と、権限の設定。' },
      booking: { title: '予約', description: '空きの枠の作り方と、予約の変更・取り消し。' },
      security: { title: 'セキュリティ', description: 'パスワード・2 段階認証・ログインの履歴。' },
      api: { title: 'API と連携', description: 'API キーの発行と、外部サービスとの連携。' },
    },
    popular: {
      password: 'パスワードを忘れたとき',
      invoice: '請求書を受け取る',
      invite: 'メンバーを招待する',
      csv: '顧客を CSV から取り込む',
    },
    views: { all: 'すべて', active: '対応中', solved: '解決済み' },
    staff: '森 はると',
    tickets: {
      invoice: { subject: '請求書の宛名を変えたい', excerpt: '宛名は、設定の「請求」から変えられます。変えた後の請求書から、新しい宛名になります。' },
      csv: { subject: 'CSV の取り込みで、文字が化ける', excerpt: 'ファイルの文字コードを確認しています。少しお待ちください。' },
      invite: { subject: 'メンバーを招待できない', excerpt: '招待のメールが、迷惑メールに入っていました。解決しました。' },
      slots: { subject: '予約の枠を、30 分ごとにしたい', excerpt: '枠の長さは、予約の設定から変えられます。' },
      plan: { subject: 'プランを年払いに変えたい', excerpt: '年払いへの変更は、次の請求日から反映されます。' },
    },
    details: { type: '種類', typeValue: '請求', created: '作成日', plan: 'プラン', planValue: 'チーム' },
    messages: {
      ask: '請求書の宛名を、個人の名前から会社の名前に変えたいです。\nどこから変えられますか？ 先月の請求書を添付します。',
      answer: 'お問い合わせありがとうございます。\n宛名は、設定の「請求」から変えられます。変えた後の請求書から、新しい宛名になります。',
      followUp: '先月の請求書も、新しい宛名で出し直せますか？',
      reissue: 'はい、出し直せます。「請求」の履歴から、先月の請求書を開いて「再発行」を押してください。',
    },
    attachment: 'invoice-2026-11.pdf',
    attachmentSize: '120 KB',
    failed: '「fail」で始まる返信は、この見本では送れません。',
  },
};
