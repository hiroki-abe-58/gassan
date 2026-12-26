import type ja from '../ja/support';

export default {
  lead: 'The help center is the entrance where people who are stuck look for the answer themselves. The support request list and detail are the pages where people who looked and did not find it talk with the support team. Place the help center in the public page shell (`SiteLayout`) and the support requests inside the app shell (`AppShell`).',
  help: {
    title: 'Help center',
    intro:
      '`HelpCenterPage` lines up the heading, the search, the categories, the popular articles and the contact section, in that order. The search only tells you the words when it is submitted, so moving to the results page (`SearchPage`) is up to your app. Build the article pages with `DocsPage` or `ArticlePage`, and put `ArticleFeedback` at the end.',
    code: `import { HelpCenterPage } from '@genelab/gassan';

<HelpCenterPage
  onSearch={(text) => navigate(\`/help/search?q=\${encodeURIComponent(text)}\`)}
  categories={[
    { icon: <RocketIcon />, title: 'Getting started', description: 'Creating an account and the first settings.', href: '/help/start', count: 12 },
    { icon: <CardIcon />, title: 'Billing and payments', description: 'Invoices, payment methods and plan changes.', href: '/help/billing', count: 8 },
  ]}
  popular={[
    { title: 'If you forgot your password', href: '/help/articles/password' },
    { title: 'Get an invoice', href: '/help/articles/invoice' },
  ]}
  contactHref="/tickets/new"
/>`,
  },
  tickets: {
    title: 'Support request list and detail',
    intro:
      '`TicketListPage` is the list of your own support requests. `TicketDetailPage` is the conversation of one request and the reply box. The status (`open`, `pending`, `solved`, `closed`) and the list are held by your app; the pages tell you “sent” and “marked as solved”. In the sample, you can try sending a reply, marking the request as solved and reopening it.',
    listLabel: 'List',
    detailLabel: 'Detail',
    code: `import { TicketDetailPage, TicketListPage } from '@genelab/gassan';

<TicketListPage
  tickets={tickets} // { id, subject, href, status, updatedAt, number, excerpt, unread }
  newHref="/tickets/new"
  views={[
    { value: 'all', label: 'All' },
    { value: 'active', label: 'Active' },
    { value: 'solved', label: 'Solved' },
  ]}
  view={view}
  onViewChange={setView}
/>

<TicketDetailPage
  backHref="/tickets"
  subject={ticket.subject}
  status={ticket.status}
  number={ticket.number}
  details={[{ term: 'Type', details: 'Billing' }]}
  messages={messages} // { id, author: { name, staff }, at, body, attachments }
  currentUser={me}
  onReply={async (text) => { await api.reply(ticket.id, text); }}
  onSolve={() => api.solve(ticket.id)}
  onReopen={() => api.reopen(ticket.id)}
/>`,
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'The help center lines up the ways to solve it yourself (the search, the categories, the popular articles) before contacting support. There is only one contact section, at the end of the page.',
      'The search is a `role="search"` landmark, and it tells you when it is submitted, not on every keystroke. The results do not move in the middle of IME composition, and with a screen reader, it is clear when the results appeared.',
      'The categories are a list, and the title (`h3`) is the link. The whole card cannot be pressed. The icon is decorative, and the number of articles is given in words.',
      'A support request has 4 statuses. `open` means support is working on it. `pending` means waiting for a reply from the person who asked. `solved` means solved, and it can be reopened. `closed` means it has ended and can no longer be written to.',
      'The status is written in words, not shown by color alone. A reply that has not been read is not shown by bold text alone either, but with a “New reply” badge.',
      'In a row of the list, the subject is the link. The whole row cannot be pressed. The date is written like “5 minutes ago”, and the absolute date and time is kept in `title`.',
      'The conversation is a list, oldest first. Each message is an `article`, and its name is the author and the date. A member of the support team is shown not by color, but with a “Support” badge.',
      'The reply box also sends with ⌘ / Ctrl + Enter. On success, the box is cleared and the sending is announced. On failure, the text that was written is kept and the reason is shown.',
      '“Mark as solved” and “Reopen request” are one button in the same place that switches between the two. Focus stays there after it is pressed. To use both, pass both `onSolve` and `onReopen`.',
      'While the request is solved, a note is shown in place of the reply box. A closed request shows neither the button nor the box.',
      'Build the page for writing a new request with `ContactPage` (a public page) or `ResourceFormPage` (inside the app).',
    ],
  },
  a11yCaption: 'How the help center and the support requests behave',
  samples: {
    nav: 'Support requests',
    categories: {
      start: { title: 'Getting started', description: 'Creating an account and the first settings.' },
      billing: { title: 'Billing and payments', description: 'Invoices, payment methods and plan changes.' },
      team: { title: 'Managing your team', description: 'Inviting members and setting permissions.' },
      booking: { title: 'Bookings', description: 'Creating open slots, and changing or canceling a booking.' },
      security: { title: 'Security', description: 'Passwords, two-step verification and sign-in history.' },
      api: { title: 'API and integrations', description: 'Issuing API keys and connecting external services.' },
    },
    popular: {
      password: 'If you forgot your password',
      invoice: 'Get an invoice',
      invite: 'Invite a member',
      csv: 'Import customers from a CSV file',
    },
    views: { all: 'All', active: 'Active', solved: 'Solved' },
    staff: 'Haruto Mori',
    tickets: {
      invoice: { subject: 'I want to change the name on my invoices', excerpt: 'You can change the name under “Billing” in Settings. Invoices issued after the change will carry the new name.' },
      csv: { subject: 'Characters are garbled when importing a CSV file', excerpt: 'We are checking the character encoding of the file. Please wait a little.' },
      invite: { subject: 'I cannot invite a member', excerpt: 'The invitation email had gone to the spam folder. It is solved now.' },
      slots: { subject: 'I want booking slots every 30 minutes', excerpt: 'You can change the length of a slot in the booking settings.' },
      plan: { subject: 'I want to switch my plan to annual billing', excerpt: 'The switch to annual billing takes effect from the next billing date.' },
    },
    details: { type: 'Type', typeValue: 'Billing', created: 'Created', plan: 'Plan', planValue: 'Team' },
    messages: {
      ask: 'I would like to change the name on my invoices from my own name to my company’s name.\nWhere can I change it? I have attached last month’s invoice.',
      answer: 'Thank you for contacting us.\nYou can change the name under “Billing” in Settings. Invoices issued after the change will carry the new name.',
      followUp: 'Can last month’s invoice be reissued with the new name, too?',
      reissue: 'Yes, it can. Open last month’s invoice from the history under “Billing” and press “Reissue”.',
    },
    attachment: 'invoice-2026-11.pdf',
    attachmentSize: '120 KB',
    failed: 'Replies that start with “fail” cannot be sent in this sample.',
  },
} satisfies typeof ja;
