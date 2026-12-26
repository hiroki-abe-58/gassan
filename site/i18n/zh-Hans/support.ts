import type ja from '../ja/support';

export default {
  lead: '帮助中心是遇到问题的人自己寻找答案的入口。咨询的列表和详情，是找了也没能解决的人与支持人员往来的页面。帮助中心放在公开页面的外框（`SiteLayout`）里，咨询放在应用外框（`AppShell`）里。',
  help: {
    title: '帮助中心',
    intro:
      '`HelpCenterPage` 按标题、搜索、分类、热门文章、咨询的顺序排列。搜索只在提交时通知输入的词，所以跳转到结果页面（`SearchPage`）由使用方来做。文章的页面用 `DocsPage` 或 `ArticlePage` 制作，并在末尾放上 `ArticleFeedback`。',
    code: `import { HelpCenterPage } from '@genelab/gassan';

<HelpCenterPage
  onSearch={(text) => navigate(\`/help/search?q=\${encodeURIComponent(text)}\`)}
  categories={[
    { icon: <RocketIcon />, title: '入门', description: '创建账号，以及最初的设置。', href: '/help/start', count: 12 },
    { icon: <CardIcon />, title: '账单与付款', description: '发票、付款方式、更改套餐。', href: '/help/billing', count: 8 },
  ]}
  popular={[
    { title: '忘记密码时', href: '/help/articles/password' },
    { title: '获取发票', href: '/help/articles/invoice' },
  ]}
  contactHref="/tickets/new"
/>`,
  },
  tickets: {
    title: '咨询的列表和详情',
    intro:
      '`TicketListPage` 是自己的咨询列表。`TicketDetailPage` 是 1 条咨询的往来记录和回复的输入框。状态（`open`、`pending`、`solved`、`closed`）和列表由使用方保存，页面只通知“被发送了”“被标记为已解决了”。在示例中，可以试试发送回复、标记为已解决和重新打开。',
    listLabel: '列表',
    detailLabel: '详情',
    code: `import { TicketDetailPage, TicketListPage } from '@genelab/gassan';

<TicketListPage
  tickets={tickets} // { id, subject, href, status, updatedAt, number, excerpt, unread }
  newHref="/tickets/new"
  views={[
    { value: 'all', label: '全部' },
    { value: 'active', label: '处理中' },
    { value: 'solved', label: '已解决' },
  ]}
  view={view}
  onViewChange={setView}
/>

<TicketDetailPage
  backHref="/tickets"
  subject={ticket.subject}
  status={ticket.status}
  number={ticket.number}
  details={[{ term: '类型', details: '账单' }]}
  messages={messages} // { id, author: { name, staff }, at, body, attachments }
  currentUser={me}
  onReply={async (text) => { await api.reply(ticket.id, text); }}
  onSolve={() => api.solve(ticket.id)}
  onReopen={() => api.reopen(ticket.id)}
/>`,
  },
  behavior: {
    title: '设计思路',
    body: [
      '帮助中心把可以自己解决的途径（搜索、分类、热门文章）排在咨询之前。咨询的区块只在页面末尾放 1 个。',
      '搜索做成 `role="search"` 的地标，不是每输入一个字就通知，而是在提交时通知。用输入法组字的过程中结果不会变动，读屏时也能知道结果是什么时候出来的。',
      '分类是列表，标题（`h3`）是链接。卡片整体不能按。图标是装饰，文章的数量用文字附上。',
      '咨询的状态有 4 种。`open` 表示支持人员正在处理。`pending` 表示正在等待咨询者的回复。`solved` 表示已解决，可以重新打开。`closed` 表示已结束，不能再写入。',
      '状态不只靠颜色，还用文字写出。没读过的回复，也不只用粗体，而是用“有新回复”的标记来标示。',
      '列表的行里，主题是链接。行整体不能按。时间写成“5分钟前”这样，绝对的日期和时间放在 `title` 中。',
      '往来记录是从旧到新排列的列表。每一条都是 `article`，名称是作者和时间。支持人员不靠颜色，而是用“支持”的标记来标示。',
      '回复的输入框也可以用 ⌘ / Ctrl + Enter 发送。发送成功后会清空输入框并播报；发送失败时，会保留已写的文字并显示原因。',
      '“标记为已解决”和“重新打开咨询”，是同一位置的 1 个按钮在替换。按下之后，焦点也留在那里。两者都要用时，把 `onSolve` 和 `onReopen` 都传入。',
      '已解决期间，显示提示来代替回复的输入框。已结束的咨询，按钮和输入框都不显示。',
      '撰写新咨询的页面，用 `ContactPage`（公开页面）或 `ResourceFormPage`（应用内）制作。',
    ],
  },
  a11yCaption: '帮助中心与咨询的规范',
  samples: {
    nav: '咨询',
    categories: {
      start: { title: '入门', description: '创建账号，以及最初的设置。' },
      billing: { title: '账单与付款', description: '发票、付款方式、更改套餐。' },
      team: { title: '团队管理', description: '邀请成员，以及设置权限。' },
      booking: { title: '预约', description: '如何创建空闲时段，以及更改、取消预约。' },
      security: { title: '安全', description: '密码、两步验证、登录记录。' },
      api: { title: 'API 与集成', description: '签发 API 密钥，以及与外部服务的集成。' },
    },
    popular: {
      password: '忘记密码时',
      invoice: '获取发票',
      invite: '邀请成员',
      csv: '从 CSV 导入客户',
    },
    views: { all: '全部', active: '处理中', solved: '已解决' },
    staff: '森阳斗',
    tickets: {
      invoice: { subject: '想更改发票的抬头', excerpt: '抬头可以在设置的“账单”中更改。更改之后开出的发票，会使用新的抬头。' },
      csv: { subject: '导入 CSV 时出现乱码', excerpt: '我们正在确认文件的字符编码，请稍候。' },
      invite: { subject: '无法邀请成员', excerpt: '邀请邮件进了垃圾邮件。已经解决了。' },
      slots: { subject: '想把预约时段设为每 30 分钟一个', excerpt: '时段的长度可以在预约的设置中更改。' },
      plan: { subject: '想把套餐改为年付', excerpt: '改为年付后，会从下一个账单日起生效。' },
    },
    details: { type: '类型', typeValue: '账单', created: '创建日期', plan: '套餐', planValue: '团队' },
    messages: {
      ask: '我想把发票的抬头从个人姓名改成公司名称。\n在哪里可以更改？附上上个月的发票。',
      answer: '感谢你的咨询。\n抬头可以在设置的“账单”中更改。更改之后开出的发票，会使用新的抬头。',
      followUp: '上个月的发票，也能用新的抬头重新开具吗？',
      reissue: '可以，能重新开具。请在“账单”的历史记录中打开上个月的发票，然后按“重新开具”。',
    },
    attachment: 'invoice-2026-11.pdf',
    attachmentSize: '120 KB',
    failed: '在这个示例中，以“fail”开头的回复无法发送。',
  },
} satisfies typeof ja;
