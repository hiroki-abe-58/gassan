import type ja from '../ja/support';

export default {
  lead: '說明中心是遇到問題的人自己尋找答案的入口。詢問清單與詢問詳細頁，則是找過仍沒有解決的人，與支援人員往來的頁面。說明中心放在公開頁面的外框（`SiteLayout`）裡，詢問放在應用程式外框（`AppShell`）之中。',
  help: {
    title: '說明中心',
    intro:
      '`HelpCenterPage` 依標題、搜尋、分類、熱門文章、詢問的順序排列。搜尋只會在送出時通知輸入的文字，所以前往結果頁面（`SearchPage`）是使用端的工作。文章的頁面以 `DocsPage` 或 `ArticlePage` 製作，並在結尾放上 `ArticleFeedback`。',
    code: `import { HelpCenterPage } from '@genelab/gassan';

<HelpCenterPage
  onSearch={(text) => navigate(\`/help/search?q=\${encodeURIComponent(text)}\`)}
  categories={[
    { icon: <RocketIcon />, title: '開始使用', description: '建立帳號與最初的設定。', href: '/help/start', count: 12 },
    { icon: <CardIcon />, title: '帳單與付款', description: '帳單、付款方式與方案的變更。', href: '/help/billing', count: 8 },
  ]}
  popular={[
    { title: '忘記密碼時', href: '/help/articles/password' },
    { title: '取得帳單', href: '/help/articles/invoice' },
  ]}
  contactHref="/tickets/new"
/>`,
  },
  tickets: {
    title: '詢問清單與詳細頁',
    intro:
      '`TicketListPage` 是自己的詢問清單。`TicketDetailPage` 是 1 則詢問的往來紀錄與回覆欄位。狀態（`open`、`pending`、`solved`、`closed`）與清單由使用端持有，頁面只會通知「送出了」「標示為已解決了」。在範例中，可以試試送出回覆、標示為已解決與重新開啟。',
    listLabel: '清單',
    detailLabel: '詳細',
    code: `import { TicketDetailPage, TicketListPage } from '@genelab/gassan';

<TicketListPage
  tickets={tickets} // { id, subject, href, status, updatedAt, number, excerpt, unread }
  newHref="/tickets/new"
  views={[
    { value: 'all', label: '全部' },
    { value: 'active', label: '處理中' },
    { value: 'solved', label: '已解決' },
  ]}
  view={view}
  onViewChange={setView}
/>

<TicketDetailPage
  backHref="/tickets"
  subject={ticket.subject}
  status={ticket.status}
  number={ticket.number}
  details={[{ term: '類型', details: '帳單' }]}
  messages={messages} // { id, author: { name, staff }, at, body, attachments }
  currentUser={me}
  onReply={async (text) => { await api.reply(ticket.id, text); }}
  onSolve={() => api.solve(ticket.id)}
  onReopen={() => api.reopen(ticket.id)}
/>`,
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '說明中心把可以自己解決的途徑（搜尋、分類、熱門文章）排在詢問之前。詢問的區塊只在頁面的結尾放 1 個。',
      '搜尋做成 `role="search"` 的地標，不是每打一個字就通知，而是在送出時通知。輸入法組字的途中結果不會變動，朗讀時也能知道結果是什麼時候出現的。',
      '分類是清單，標題（`h3`）就是連結。卡片整體不能按。圖示是裝飾，文章的數量以文字附上。',
      '詢問的狀態有 4 種。`open` 是支援人員正在處理。`pending` 是正在等待提出詢問的人回覆。`solved` 是已解決，可以重新開啟。`closed` 是已結束，不能再寫入。',
      '狀態不只靠顏色，也用文字寫出。還沒讀的回覆也不只用粗體，而是以「有新回覆」的標記表示。',
      '清單的每一列，主旨是連結。整列不能按。日期時間寫成「5 分鐘前」這樣的形式，絕對的日期時間放在 `title` 中。',
      '往來紀錄是由舊到新排列的清單。每一則都是 `article`，名稱是撰寫的人與日期時間。支援人員不靠顏色，而是以「支援」的標記表示。',
      '回覆欄位也可以用 ⌘ / Ctrl + Enter 送出。送出成功後會清空欄位並通知，送出失敗時，會保留已寫的文字並顯示原因。',
      '「標示為已解決」與「重新開啟詢問」是同一個位置的 1 個按鈕在替換。按下之後，焦點也會留在那裡。兩者都要使用時，要同時傳入 `onSolve` 與 `onReopen`。',
      '在已解決的期間，會顯示說明來取代回覆欄位。已結束的詢問，按鈕與欄位都不顯示。',
      '撰寫新詢問的頁面，以 `ContactPage`（公開頁面）或 `ResourceFormPage`（應用程式之中）製作。',
    ],
  },
  a11yCaption: '說明中心與詢問的規格',
  samples: {
    nav: '詢問',
    categories: {
      start: { title: '開始使用', description: '建立帳號與最初的設定。' },
      billing: { title: '帳單與付款', description: '帳單、付款方式與方案的變更。' },
      team: { title: '團隊管理', description: '邀請成員與設定權限。' },
      booking: { title: '預約', description: '建立空檔時段的方法，以及預約的變更與取消。' },
      security: { title: '安全性', description: '密碼、兩步驟驗證與登入紀錄。' },
      api: { title: 'API 與整合', description: '核發 API 金鑰，以及與外部服務的整合。' },
    },
    popular: {
      password: '忘記密碼時',
      invoice: '取得帳單',
      invite: '邀請成員',
      csv: '從 CSV 匯入客戶',
    },
    views: { all: '全部', active: '處理中', solved: '已解決' },
    staff: '森陽斗',
    tickets: {
      invoice: { subject: '想更改帳單的抬頭', excerpt: '抬頭可以從設定的「帳單」更改。從更改之後的帳單開始，會使用新的抬頭。' },
      csv: { subject: '匯入 CSV 時，文字變成亂碼', excerpt: '我們正在確認檔案的字元編碼。請稍候。' },
      invite: { subject: '無法邀請成員', excerpt: '邀請的郵件被歸到垃圾郵件裡了。問題已經解決。' },
      slots: { subject: '想把預約時段改成每 30 分鐘一個', excerpt: '時段的長度可以從預約的設定更改。' },
      plan: { subject: '想把方案改成年繳', excerpt: '改為年繳的變更，會從下一個帳單日開始生效。' },
    },
    details: { type: '類型', typeValue: '帳單', created: '建立日期', plan: '方案', planValue: '團隊' },
    messages: {
      ask: '我想把帳單的抬頭，從個人的姓名改成公司的名稱。\n可以從哪裡更改呢？附上上個月的帳單。',
      answer: '感謝你的詢問。\n抬頭可以從設定的「帳單」更改。從更改之後的帳單開始，會使用新的抬頭。',
      followUp: '上個月的帳單，也可以用新的抬頭重新開立嗎？',
      reissue: '可以，能夠重新開立。請從「帳單」的紀錄開啟上個月的帳單，再按「重新開立」。',
    },
    attachment: 'invoice-2026-11.pdf',
    attachmentSize: '120 KB',
    failed: '在這個範例中，無法送出以「fail」開頭的回覆。',
  },
} satisfies typeof ja;
