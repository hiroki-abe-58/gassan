import type ja from '../ja/business';

export default {
  lead: 'Record lists, details, creating and editing, and a dashboard. The “list → detail → edit” flow and the landing screen that business apps keep rebuilding, ready to place inside the app shell (P-12). Fetching, filtering and validating the data stay with your app; the pages only hand over the filters, keep the flow going and announce the state.',
  list: {
    title: 'Record list',
    intro: 'A list of records such as customers, orders or products. Filtering, sorting and paging happen on the server. The page holds no filters of its own: it reads them from `query` and passes every change to `onQueryChange`. The search text applies when it is sent (Enter or “Search”), the view, filters and sort order apply as soon as they are picked, and any change returns to page 1. Selected rows are cleared when the filters or the page change (an action never applies to rows you can’t see). When there are no records at all yet, it shows the first step you passed to `empty`; when nothing matches the filters, it shows a message inside the table.',
    code: `import { useState } from 'react';
import { Badge, Button, ButtonLink, EmptyState, ResourceListPage, type DataTableColumn, type ResourceQuery } from '@genelab/gassan';

import { useCustomers, type Customer } from './api'; // Reads one page from the server for the given filters

const COLUMNS: DataTableColumn<Customer>[] = [
  { key: 'name', header: 'Company', cell: (row) => row.name, sortable: true },
  { key: 'plan', header: 'Plan', cell: (row) => row.plan },
  { key: 'status', header: 'Status', cell: (row) => <Badge tone={row.active ? 'success' : 'neutral'}>{row.active ? 'Active' : 'Paused'}</Badge> },
  { key: 'seats', header: 'Seats', align: 'end', cell: (row) => row.seats, sortable: true },
];

export function Customers() {
  const [query, setQuery] = useState<ResourceQuery>({ text: '', view: 'all', filters: {}, sort: null, page: 1 });
  const { data, isLoading } = useCustomers(query);
  return (
    <ResourceListPage
      title="Customers"
      label="Customer list"
      actions={<ButtonLink href="/customers/new" variant="primary">Add customer</ButtonLink>}
      query={query}
      onQueryChange={setQuery}
      rows={data?.rows ?? []}
      total={data?.total ?? 0}
      pageCount={data?.pageCount ?? 1}
      loading={isLoading}
      columns={COLUMNS}
      getRowId={(row) => row.id}
      views={[
        { value: 'all', label: 'All', count: data?.counts.all },
        { value: 'active', label: 'Active', count: data?.counts.active },
      ]}
      searchLabel="Search by company name"
      filters={[
        { key: 'plan', label: 'Plan', options: [{ value: 'pro', label: 'Pro' }, { value: 'free', label: 'Free' }] },
        { key: 'created', label: 'Date added', kind: 'dateRange' },
      ]}
      selectable
      bulkActions={(ids) => <Button size="sm" onAction={() => exportCustomers(ids)}>Export</Button>}
      // Every row has a button with the same name, so the name says which row it belongs to
      rowActions={(row) => <ButtonLink size="sm" variant="tertiary" href={\`/customers/\${row.id}\`} aria-label={\`Open \${row.name}\`}>Open</ButtonLink>}
      empty={<EmptyState title="No customers yet" description="Add your first customer." actions={<ButtonLink href="/customers/new" variant="primary">Add customer</ButtonLink>} />}
    />
  );
}`,
  },
  detail: {
    title: 'Record detail',
    intro: 'The record’s name becomes the page heading, and sections (surfaces with a heading) stack below it. A section holds a list of names and values (`items`), or a table or text (`children`). Pass supporting details such as owners and tags to `aside`, and they sit in a column on the right in a wide container and move below the sections in a narrow one. “Delete” is shown less prominently than the main action, and `onDelete` is called only after a confirmation that includes the record’s name. If it returns an error message, the message is shown in the dialog and the dialog stays open. Pass `loading` while the record loads (the section headings stay, and only their content turns into a skeleton).',
    code: `import { Badge, ButtonLink, ResourceDetailPage } from '@genelab/gassan';

export function CustomerDetail({ customer, history }: { customer: Customer; history: HistoryItem[] }) {
  return (
    <ResourceDetailPage
      name={customer.name}
      breadcrumbs={[{ label: 'Customers', href: '/customers' }, { label: customer.name }]}
      status={<Badge tone="success">Active</Badge>}
      meta={\`Added \${customer.createdAt}\`}
      actions={<ButtonLink href={\`/customers/\${customer.id}/edit\`} variant="primary">Edit</ButtonLink>}
      sections={[
        { id: 'contract', title: 'Contract', items: [{ term: 'Plan', details: customer.plan }, { term: 'Seats', details: customer.seats }] },
        { id: 'notes', title: 'Notes', children: <p>{customer.notes}</p> },
      ]}
      aside={[{ id: 'owner', title: 'Account team', items: [{ term: 'Sales', details: customer.owner }] }]}
      activity={history.map((item) => ({ title: item.text, time: item.at }))}
      onDelete={async () => {
        const response = await fetch(\`/api/customers/\${customer.id}\`, { method: 'DELETE' });
        if (!response.ok) return { error: 'This customer still has unpaid invoices, so it can’t be deleted' };
      }}
      onDeleted={() => router.push('/customers')}
    />
  );
}`,
  },
  form: {
    title: 'Creating and editing records',
    intro: 'Your app holds the field values and the validation, and the page takes care of the flow. Pass whether anything has changed (`dirty`) and what needs fixing (`errors`), and the save bar says “You have unsaved changes”; if there is anything to fix after submitting, a summary appears and focus moves to it. The bar sticks to the bottom of the screen, so saving stays within reach even on a long form. While there are unsaved changes, the browser asks before the page is left (closed or reloaded). Navigation inside your app is blocked with your router’s own mechanism.',
    code: `import { useState } from 'react';
import { ButtonLink, ModalField, ModalInput, ResourceFormPage } from '@genelab/gassan';

export function CustomerEdit({ customer }: { customer: Customer }) {
  const [saved, setSaved] = useState(customer);
  const [values, setValues] = useState(customer);
  const [errors, setErrors] = useState<(readonly [string, string])[]>([]);
  return (
    <ResourceFormPage
      title="Edit customer"
      dirty={JSON.stringify(values) !== JSON.stringify(saved)}
      errors={errors}
      onSubmit={async () => {
        // Things to fix are [field id, message] pairs. If there are any, pass them back in and stop here
        const found = validate(values);
        setErrors(found);
        if (found.length > 0) return;
        const response = await fetch(\`/api/customers/\${customer.id}\`, { method: 'PUT', body: JSON.stringify(values) });
        if (!response.ok) return { error: true };
        setSaved(values);
      }}
      onDiscard={() => {
        setValues(saved);
        setErrors([]);
      }}
      actions={<ButtonLink href={\`/customers/\${customer.id}\`} variant="tertiary">Cancel</ButtonLink>}
      sections={[
        {
          id: 'basic',
          title: 'Basic information',
          description: 'The name and contact details that appear on invoices.',
          children: (
            <ModalField id="customer-name" label="Company name" required error={errors.find(([id]) => id === 'customer-name')?.[1]}>
              {(control) => <ModalInput {...control} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} />}
            </ModalField>
          ),
        },
      ]}
    />
  );
}`,
  },
  dashboard: {
    title: 'Dashboard',
    intro: 'Key numbers, and a grid of cards. Each card has a width (`size`: a third, a half or a full row), and in a narrow container the cards stack in a single column. Each card can be told that it is loading (`loading`), that it failed to load (`error` and `onRetry`) or that it has nothing to show (`empty`), so one failing card never holds up the whole page. Pass `layout` and `onLayoutChange` and “Customize” appears, letting people choose which cards to show and in what order. Your app saves the order (cards missing from it are added at the end in the order you passed them, so adding cards later doesn’t break a saved order).',
    code: `import { useState } from 'react';
import { DashboardPage, LineChart, Sparkline, type DashboardLayout } from '@genelab/gassan';

export function Dashboard() {
  const [range, setRange] = useState<DateRange | null>(null);
  // Save the order for each person
  const [layout, setLayout] = useStoredLayout();
  const sales = useSales(range);
  return (
    <DashboardPage
      range={range}
      onRangeChange={setRange}
      layout={layout}
      onLayoutChange={setLayout}
      updatedAt={sales.updatedAt}
      onRefresh={() => sales.refetch()}
      stats={[
        { id: 'revenue', label: 'Revenue this month', value: '¥1,240,000', delta: '+12%', trend: 'up', description: 'vs. last month', chart: <Sparkline label="Revenue over time" data={sales.trend} /> },
        { id: 'churn', label: 'Churn rate', value: '2.1%', delta: '−0.4pt', trend: 'down', goodWhen: 'down', description: 'vs. last month' },
      ]}
      widgets={[
        {
          id: 'sales',
          title: 'Revenue over time',
          size: 'full',
          loading: sales.isLoading,
          error: sales.isError,
          onRetry: () => sales.refetch(),
          children: <LineChart label="Monthly revenue" data={sales.data} x="month" series={[{ key: 'revenue', label: 'Revenue' }]} />,
        },
        { id: 'orders', title: 'New orders', empty: orders.length === 0, children: <OrderTable orders={orders} /> },
      ]}
    />
  );
}`,
  },
  samples: {
    nav: { customers: 'Customers', analytics: 'Analytics', sales: 'Sales' },
    customers: {
      title: 'Customers',
      description: 'Companies with an active contract.',
      label: 'Customer list',
      add: 'Add customer',
      search: 'Search by company or owner',
      company: 'Company',
      plan: 'Plan',
      owner: 'Owner',
      seats: 'Seats',
      status: 'Status',
      created: 'Date added',
      open: 'Open',
      openFor: 'Open {0}',
      export: 'Export {0} selected',
      exported: 'Export started',
      views: { all: 'All', active: 'Active', trial: 'Trial', paused: 'Paused' },
      emptyVariant: 'When there are none yet',
      emptyTitle: 'No customers yet',
      emptyDescription: 'Add your first customer and it will appear here.',
      names: ['Harlow Goods', 'Aspen Industrial', 'Northstar Freight', 'Blossom Pharmacy', 'Harborline Services', 'Greenfield Construction', 'Daybreak Design', 'Galaxy Software', 'Sprout Foods', 'Sunrise Electric', 'Birchwood Press', 'Evergreen Travel'],
    },
    customer: {
      meta: 'Added {0}',
      edit: 'Edit',
      contract: 'Contract',
      renewal: 'Next renewal',
      billing: 'Billing',
      billingValue: 'Invoice, due at the end of the following month',
      contact: 'Contact details',
      person: 'Contact person',
      personValue: 'James Harlow',
      email: 'Email',
      notes: 'Notes',
      notesValue: 'Send the invoices together at the end of the month. They have asked about adding seats next fiscal year.',
      team: 'Account team',
      sales: 'Sales',
      support: 'Support',
      tags: 'Tags',
      tagValues: ['Retail', 'Kanto', 'Annual contract'],
      deleted: 'Deleted {0} (example)',
      activity: {
        plan: 'Changed the plan to Pro',
        seats: 'Increased the seats to 12',
        invoice: 'Sent the October invoice',
        created: 'Added the customer',
      },
    },
    form: {
      title: 'Edit customer',
      description: 'Your changes don’t take effect until you save.',
      basic: 'Basic information',
      basicDescription: 'The name and contact details that appear on invoices.',
      contractDescription: 'Changes to the plan or the number of seats apply from the next invoice.',
      notesDescription: 'Notes for internal use only. The customer can’t see them.',
      cancel: 'Cancel',
      companyRequired: 'Enter the company name',
      emailInvalid: 'Check the format of the email address',
      seatsInvalid: 'Enter a number of 1 or more for seats',
    },
    analytics: {
      title: 'Analytics',
      description: 'Revenue and customer activity.',
      newCustomers: 'New customers',
      trend: 'Trend: {0}',
      plans: 'Customers by plan',
      recent: 'Recently added customers',
      recentEmpty: 'No customers were added in this period',
      viewAll: 'View all',
    },
  },
  a11yCaption: 'How the record list, detail, form and dashboard templates behave',
} satisfies typeof ja;
