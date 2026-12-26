import { useState, type ReactNode } from 'react';

import { TicketDetailPage, TicketListPage, type TicketMessage, type TicketStatus } from '@genelab/gassan';

import { useT } from '../i18n';
import { minutesAgo, preview, wait } from './shared';

const HOUR = 60;
const DAY = 24 * HOUR;

/** 問い合わせの見本（最後に動いた順）。 */
const TICKETS = [
  { key: 'invoice', status: 'pending', minutes: 5, number: '#1042', unread: true },
  { key: 'csv', status: 'open', minutes: 3 * HOUR, number: '#1038' },
  { key: 'slots', status: 'open', minutes: 2 * DAY, number: '#1031' },
  { key: 'invite', status: 'solved', minutes: 6 * DAY, number: '#1017' },
  { key: 'plan', status: 'closed', minutes: 40 * DAY, number: '#0984' },
] as const satisfies readonly { key: string; status: TicketStatus; minutes: number; number: string; unread?: boolean }[];

type View = 'all' | 'active' | 'solved';
const IN_VIEW: Record<View, readonly TicketStatus[]> = {
  all: ['open', 'pending', 'solved', 'closed'],
  active: ['open', 'pending'],
  solved: ['solved', 'closed'],
};
const isView = (value: string): value is View => value in IN_VIEW;

/** 問い合わせの一覧。タブで、対応中と解決済みに絞れる。 */
export function TicketsContent(): ReactNode {
  const s = useT().support.samples;
  const [view, setView] = useState<View>('all');
  return (
    <TicketListPage
      newHref={preview('contact')}
      views={[
        { value: 'all', label: s.views.all },
        { value: 'active', label: s.views.active },
        { value: 'solved', label: s.views.solved },
      ]}
      view={view}
      onViewChange={(next) => {
        if (isView(next)) setView(next);
      }}
      tickets={TICKETS.filter((ticket) => IN_VIEW[view].includes(ticket.status)).map((ticket) => ({
        id: ticket.key,
        subject: s.tickets[ticket.key].subject,
        excerpt: s.tickets[ticket.key].excerpt,
        href: preview('app-ticket'),
        status: ticket.status,
        updatedAt: minutesAgo(ticket.minutes),
        number: ticket.number,
        unread: 'unread' in ticket,
      }))}
    />
  );
}

/** 問い合わせの詳細。返信を送る・解決済みにする・再開する、を試せる。「fail」で始まる返信は送れない。 */
export function TicketContent(): ReactNode {
  const { support, templateSamples } = useT();
  const s = support.samples;
  const me = { name: templateSamples.app.user };
  const staff = { name: s.staff, staff: true };
  const [status, setStatus] = useState<TicketStatus>('pending');
  const [messages, setMessages] = useState<TicketMessage[]>(() => [
    { id: 'm1', author: me, at: minutesAgo(3 * HOUR), body: s.messages.ask, attachments: [{ name: s.attachment, href: preview('app-ticket'), size: s.attachmentSize }] },
    { id: 'm2', author: staff, at: minutesAgo(2 * HOUR), body: s.messages.answer },
    { id: 'm3', author: me, at: minutesAgo(20), body: s.messages.followUp },
    { id: 'm4', author: staff, at: minutesAgo(5), body: s.messages.reissue },
  ]);
  return (
    <TicketDetailPage
      backHref={preview('app-tickets')}
      subject={s.tickets.invoice.subject}
      status={status}
      number="#1042"
      details={[
        { term: s.details.type, details: s.details.typeValue },
        { term: s.details.plan, details: s.details.planValue },
      ]}
      messages={messages}
      currentUser={me}
      maxLength={2000}
      onReply={async (text) => {
        await wait(600);
        if (text.startsWith('fail')) return { error: s.failed };
        setMessages((current) => [...current, { id: `mine-${String(Date.now())}`, author: me, at: new Date(), body: text }]);
        // 返信したので、サポートの番になる
        setStatus('open');
        return undefined;
      }}
      onSolve={async () => {
        await wait(400);
        setStatus('solved');
      }}
      onReopen={async () => {
        await wait(400);
        setStatus('open');
      }}
    />
  );
}
