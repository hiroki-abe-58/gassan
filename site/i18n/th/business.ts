import type ja from '../ja/business';

export default {
  lead: 'รายการระเบียน รายละเอียด การสร้างและแก้ไข และแดชบอร์ด เป็นลำดับหน้า “รายการ → รายละเอียด → แก้ไข” กับหน้าจอเริ่มต้นที่แอปธุรกิจมักถูกสร้างใหม่ซ้ำแล้วซ้ำเล่า จึงเตรียมไว้เป็นเนื้อหาสำหรับวางในโครงแอป (P-12) การดึงข้อมูล การกรอง และการตรวจสอบความถูกต้องยังเป็นหน้าที่ของแอป ส่วนหน้าเหล่านี้รับผิดชอบเพียงการส่งต่อเงื่อนไข การรักษาลำดับขั้นตอน และการอ่านออกเสียงสถานะ',
  list: {
    title: 'รายการระเบียน',
    intro: 'รายการของระเบียนอย่างลูกค้า คำสั่งซื้อ หรือสินค้า การกรอง การเรียงลำดับ และการแบ่งหน้าทำที่เซิร์ฟเวอร์ หน้านี้ไม่เก็บเงื่อนไขไว้เอง แต่รับผ่าน `query` และส่งต่อผ่าน `onQueryChange` ทุกครั้งที่เปลี่ยน คำค้นหาจะมีผลเมื่อส่ง (Enter หรือ “ค้นหา”) ส่วนมุมมอง ตัวกรอง และการเรียงลำดับจะมีผลเมื่อเลือก และเมื่อเปลี่ยนจะกลับไปที่หน้า 1 แถวที่เลือกไว้จะถูกยกเลิกการเลือกเมื่อเปลี่ยนเงื่อนไขหรือเปลี่ยนหน้า (จะไม่ดำเนินการกับแถวที่มองไม่เห็น) เมื่อยังไม่มีแม้แต่รายการเดียว จะแสดงก้าวแรกที่ส่งให้ `empty` แต่ถ้าเพียงไม่มีรายการที่ตรงกับเงื่อนไข จะแสดงข้อความไว้ในตาราง',
    code: `import { useState } from 'react';
import { Badge, Button, ButtonLink, EmptyState, ResourceListPage, type DataTableColumn, type ResourceQuery } from '@genelab/gassan';

import { useCustomers, type Customer } from './api'; // รับเงื่อนไข แล้วอ่านข้อมูล 1 หน้าจากเซิร์ฟเวอร์

const COLUMNS: DataTableColumn<Customer>[] = [
  { key: 'name', header: 'บริษัท', cell: (row) => row.name, sortable: true },
  { key: 'plan', header: 'แพ็กเกจ', cell: (row) => row.plan },
  { key: 'status', header: 'สถานะ', cell: (row) => <Badge tone={row.active ? 'success' : 'neutral'}>{row.active ? 'ใช้งานอยู่' : 'หยุดชั่วคราว'}</Badge> },
  { key: 'seats', header: 'ที่นั่ง', align: 'end', cell: (row) => row.seats, sortable: true },
];

export function Customers() {
  const [query, setQuery] = useState<ResourceQuery>({ text: '', view: 'all', filters: {}, sort: null, page: 1 });
  const { data, isLoading } = useCustomers(query);
  return (
    <ResourceListPage
      title="ลูกค้า"
      label="รายชื่อลูกค้า"
      actions={<ButtonLink href="/customers/new" variant="primary">เพิ่มลูกค้า</ButtonLink>}
      query={query}
      onQueryChange={setQuery}
      rows={data?.rows ?? []}
      total={data?.total ?? 0}
      pageCount={data?.pageCount ?? 1}
      loading={isLoading}
      columns={COLUMNS}
      getRowId={(row) => row.id}
      views={[
        { value: 'all', label: 'ทั้งหมด', count: data?.counts.all },
        { value: 'active', label: 'ใช้งานอยู่', count: data?.counts.active },
      ]}
      searchLabel="ค้นหาด้วยชื่อบริษัท"
      filters={[
        { key: 'plan', label: 'แพ็กเกจ', options: [{ value: 'pro', label: 'Pro' }, { value: 'free', label: 'Free' }] },
        { key: 'created', label: 'วันที่เพิ่ม', kind: 'dateRange' },
      ]}
      selectable
      bulkActions={(ids) => <Button size="sm" onAction={() => exportCustomers(ids)}>ส่งออก</Button>}
      // ทุกแถวมีปุ่มชื่อเดียวกัน จึงใส่ไว้ในชื่อด้วยว่าเป็นปุ่มของแถวไหน
      rowActions={(row) => <ButtonLink size="sm" variant="tertiary" href={\`/customers/\${row.id}\`} aria-label={\`เปิด \${row.name}\`}>เปิด</ButtonLink>}
      empty={<EmptyState title="ยังไม่มีลูกค้า" description="เริ่มจากเพิ่มลูกค้ารายแรกกัน" actions={<ButtonLink href="/customers/new" variant="primary">เพิ่มลูกค้า</ButtonLink>} />}
    />
  );
}`,
  },
  detail: {
    title: 'รายละเอียดระเบียน',
    intro: 'ใช้ชื่อของระเบียนเป็นหัวข้อของหน้า แล้ววางส่วน (พื้นที่ที่มีหัวข้อ) ซ้อนต่อกันลงมา แต่ละส่วนใส่รายการชื่อและค่า (`items`) หรือตารางและข้อความ (`children`) ได้ ข้อมูลเสริมอย่างผู้รับผิดชอบหรือแท็ก เมื่อส่งให้ `aside` จะอยู่ในคอลัมน์ด้านขวาเมื่อคอนเทนเนอร์กว้าง และย้ายไปอยู่ใต้ส่วนต่าง ๆ เมื่อคอนเทนเนอร์แคบ ปุ่ม “ลบ” แสดงให้เด่นน้อยกว่าการกระทำหลัก และจะเรียก `onDelete` ก็ต่อเมื่อยืนยันด้วยข้อความที่มีชื่อของระเบียนแล้ว ถ้าคืนค่าข้อความแจ้งว่าล้มเหลว จะแสดงข้อความนั้นในหน้าต่างและไม่ปิดหน้าต่าง ระหว่างโหลดให้ส่ง `loading` (หัวข้อของส่วนยังอยู่ มีเพียงเนื้อหาที่แสดงเป็น skeleton)',
    code: `import { Badge, ButtonLink, ResourceDetailPage } from '@genelab/gassan';

export function CustomerDetail({ customer, history }: { customer: Customer; history: HistoryItem[] }) {
  return (
    <ResourceDetailPage
      name={customer.name}
      breadcrumbs={[{ label: 'ลูกค้า', href: '/customers' }, { label: customer.name }]}
      status={<Badge tone="success">ใช้งานอยู่</Badge>}
      meta={\`เพิ่มเมื่อ \${customer.createdAt}\`}
      actions={<ButtonLink href={\`/customers/\${customer.id}/edit\`} variant="primary">แก้ไข</ButtonLink>}
      sections={[
        { id: 'contract', title: 'สัญญา', items: [{ term: 'แพ็กเกจ', details: customer.plan }, { term: 'ที่นั่ง', details: customer.seats }] },
        { id: 'notes', title: 'หมายเหตุ', children: <p>{customer.notes}</p> },
      ]}
      aside={[{ id: 'owner', title: 'ผู้รับผิดชอบ', items: [{ term: 'ฝ่ายขาย', details: customer.owner }] }]}
      activity={history.map((item) => ({ title: item.text, time: item.at }))}
      onDelete={async () => {
        const response = await fetch(\`/api/customers/\${customer.id}\`, { method: 'DELETE' });
        if (!response.ok) return { error: 'ลบไม่ได้เพราะยังมียอดค้างชำระ' };
      }}
      onDeleted={() => router.push('/customers')}
    />
  );
}`,
  },
  form: {
    title: 'การสร้างและแก้ไขระเบียน',
    intro: 'แอปเป็นผู้เก็บค่าที่กรอกและการตรวจสอบความถูกต้อง ส่วนหน้านี้ดูแลลำดับขั้นตอน เมื่อส่งว่ามีการเปลี่ยนแปลงหรือไม่ (`dirty`) และจุดที่ต้องแก้ (`errors`) แถบบันทึกจะแจ้งว่า “มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก” และหลังจากส่งฟอร์ม ถ้ามีจุดที่ต้องแก้ จะแสดงสรุปและย้ายโฟกัสไปที่สรุปนั้น แถบนี้ติดอยู่ที่ด้านล่างของหน้าจอ แม้ฟอร์มจะยาวก็กดบันทึกได้เสมอ ระหว่างที่ยังมีการเปลี่ยนแปลงค้างอยู่ เบราว์เซอร์จะถามยืนยันก่อนออกจากหน้า (ปิดหรือโหลดใหม่) ส่วนการย้ายหน้าภายในแอป ให้หยุดด้วยกลไกของเราเตอร์ที่ใช้อยู่',
    code: `import { useState } from 'react';
import { ButtonLink, ModalField, ModalInput, ResourceFormPage } from '@genelab/gassan';

export function CustomerEdit({ customer }: { customer: Customer }) {
  const [saved, setSaved] = useState(customer);
  const [values, setValues] = useState(customer);
  const [errors, setErrors] = useState<(readonly [string, string])[]>([]);
  return (
    <ResourceFormPage
      title="แก้ไขลูกค้า"
      dirty={JSON.stringify(values) !== JSON.stringify(saved)}
      errors={errors}
      onSubmit={async () => {
        // จุดที่ต้องแก้อยู่ในรูป [id ของช่องกรอก, ข้อความ] ถ้ามีให้ส่งกลับเข้าไปใหม่ แล้วจบตรงนี้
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
      actions={<ButtonLink href={\`/customers/\${customer.id}\`} variant="tertiary">ยกเลิก</ButtonLink>}
      sections={[
        {
          id: 'basic',
          title: 'ข้อมูลพื้นฐาน',
          description: 'ชื่อและข้อมูลติดต่อที่แสดงในใบแจ้งหนี้',
          children: (
            <ModalField id="customer-name" label="ชื่อบริษัท" required error={errors.find(([id]) => id === 'customer-name')?.[1]}>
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
    title: 'แดชบอร์ด',
    intro: 'ตัวเลขสำคัญ และกริดของการ์ด การ์ดแต่ละใบมีความกว้าง (`size` ได้แก่ หนึ่งในสาม ครึ่งหนึ่ง และเต็มแถว) และจะเรียงซ้อนเป็นคอลัมน์เดียวเมื่อคอนเทนเนอร์แคบ แต่ละการ์ดรับสถานะกำลังโหลด (`loading`) โหลดไม่สำเร็จ (`error` กับ `onRetry`) และไม่มีอะไรให้แสดง (`empty`) แยกกันได้ การ์ดใบเดียวที่ล้มเหลวจึงไม่ทำให้ทั้งหน้าหยุดชะงัก เมื่อส่ง `layout` กับ `onLayoutChange` จะมี “ปรับการแสดงผล” ให้ผู้ใช้เลือกเองได้ว่าจะแสดงการ์ดใดและเรียงลำดับอย่างไร แอปเป็นผู้บันทึกลำดับนี้ (การ์ดที่ไม่อยู่ในลำดับจะถูกต่อท้ายตามลำดับที่ส่งมา ดังนั้นแม้จะเพิ่มการ์ดทีหลัง ลำดับที่บันทึกไว้ก็ไม่เสียหาย)',
    code: `import { useState } from 'react';
import { DashboardPage, LineChart, Sparkline, type DashboardLayout } from '@genelab/gassan';

export function Dashboard() {
  const [range, setRange] = useState<DateRange | null>(null);
  // บันทึกลำดับแยกตามผู้ใช้แต่ละคน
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
        { id: 'revenue', label: 'ยอดขายเดือนนี้', value: '¥1,240,000', delta: '+12%', trend: 'up', description: 'เทียบกับเดือนก่อน', chart: <Sparkline label="แนวโน้มยอดขาย" data={sales.trend} /> },
        { id: 'churn', label: 'อัตราการยกเลิก', value: '2.1%', delta: '−0.4pt', trend: 'down', goodWhen: 'down', description: 'เทียบกับเดือนก่อน' },
      ]}
      widgets={[
        {
          id: 'sales',
          title: 'แนวโน้มยอดขาย',
          size: 'full',
          loading: sales.isLoading,
          error: sales.isError,
          onRetry: () => sales.refetch(),
          children: <LineChart label="ยอดขายรายเดือน" data={sales.data} x="month" series={[{ key: 'revenue', label: 'ยอดขาย' }]} />,
        },
        { id: 'orders', title: 'คำสั่งซื้อใหม่', empty: orders.length === 0, children: <OrderTable orders={orders} /> },
      ]}
    />
  );
}`,
  },
  samples: {
    nav: { customers: 'ลูกค้า', analytics: 'การวิเคราะห์', sales: 'การขาย' },
    customers: {
      title: 'ลูกค้า',
      description: 'รายชื่อบริษัทที่ทำสัญญาอยู่',
      label: 'รายชื่อลูกค้า',
      add: 'เพิ่มลูกค้า',
      search: 'ค้นหาด้วยชื่อบริษัทหรือผู้รับผิดชอบ',
      company: 'บริษัท',
      plan: 'แพ็กเกจ',
      owner: 'ผู้รับผิดชอบ',
      seats: 'ที่นั่ง',
      status: 'สถานะ',
      created: 'วันที่เพิ่ม',
      open: 'เปิด',
      openFor: 'เปิด {0}',
      export: 'ส่งออก {0} รายการ',
      exported: 'เริ่มส่งออกแล้ว',
      views: { all: 'ทั้งหมด', active: 'ใช้งานอยู่', trial: 'ทดลองใช้', paused: 'หยุดชั่วคราว' },
      emptyVariant: 'เมื่อยังไม่มีรายการ',
      emptyTitle: 'ยังไม่มีลูกค้า',
      emptyDescription: 'เมื่อเพิ่มลูกค้ารายแรกแล้ว จะแสดงที่นี่',
      names: ['สมชัยพาณิชย์', 'ใบเขียวอุตสาหกรรม', 'ดาวเหนือขนส่ง', 'ร้านยาลีลาวดี', 'ท่าเรือเซอร์วิส', 'เขียวขจีก่อสร้าง', 'รุ่งอรุณดีไซน์', 'กาแล็กซีซอฟต์', 'ใบอ่อนฟู้ดส์', 'ตะวันอิเล็กทริก', 'สำนักพิมพ์ต้นสน', 'ร่มเย็นท่องเที่ยว'],
    },
    customer: {
      meta: 'เพิ่มเมื่อ {0}',
      edit: 'แก้ไข',
      contract: 'สัญญา',
      renewal: 'วันต่ออายุครั้งถัดไป',
      billing: 'การเรียกเก็บเงิน',
      billingValue: 'ใบแจ้งหนี้ (ปิดยอดสิ้นเดือน ชำระภายในสิ้นเดือนถัดไป)',
      contact: 'ข้อมูลติดต่อ',
      person: 'ผู้ติดต่อ',
      personValue: 'สมชัย วัฒนกุล',
      email: 'อีเมล',
      notes: 'หมายเหตุ',
      notesValue: 'ส่งใบแจ้งหนี้รวมกันตอนสิ้นเดือน มีการปรึกษาเรื่องเพิ่มที่นั่งในรอบปีบัญชีหน้า',
      team: 'ผู้รับผิดชอบ',
      sales: 'ฝ่ายขาย',
      support: 'ฝ่ายสนับสนุน',
      tags: 'แท็ก',
      tagValues: ['ค้าปลีก', 'คันโต', 'สัญญารายปี'],
      deleted: 'ลบ {0} แล้ว (ตัวอย่าง)',
      activity: {
        plan: 'เปลี่ยนแพ็กเกจเป็น Pro',
        seats: 'เพิ่มที่นั่งเป็น 12',
        invoice: 'ส่งใบแจ้งหนี้ของเดือนตุลาคม',
        created: 'เพิ่มลูกค้า',
      },
    },
    form: {
      title: 'แก้ไขลูกค้า',
      description: 'สิ่งที่เปลี่ยนจะยังไม่มีผลจนกว่าจะบันทึก',
      basic: 'ข้อมูลพื้นฐาน',
      basicDescription: 'ชื่อและข้อมูลติดต่อที่แสดงในใบแจ้งหนี้',
      contractDescription: 'เมื่อเปลี่ยนแพ็กเกจหรือจำนวนที่นั่ง จะมีผลตั้งแต่การเรียกเก็บเงินครั้งถัดไป',
      notesDescription: 'หมายเหตุสำหรับดูภายในบริษัทเท่านั้น ลูกค้าจะไม่เห็น',
      cancel: 'ยกเลิก',
      companyRequired: 'กรุณากรอกชื่อบริษัท',
      emailInvalid: 'กรุณาตรวจสอบรูปแบบของอีเมล',
      seatsInvalid: 'กรุณากรอกจำนวนที่นั่งเป็นตัวเลขตั้งแต่ 1 ขึ้นไป',
    },
    analytics: {
      title: 'การวิเคราะห์',
      description: 'ความเคลื่อนไหวของยอดขายและลูกค้า',
      newCustomers: 'ลูกค้าใหม่',
      trend: 'แนวโน้ม{0}',
      plans: 'ลูกค้าแยกตามแพ็กเกจ',
      recent: 'ลูกค้าที่เพิ่มล่าสุด',
      recentEmpty: 'ไม่มีลูกค้าที่เพิ่มในช่วงเวลานี้',
      viewAll: 'ดูทั้งหมด',
    },
  },
  a11yCaption: 'การทำงานของเทมเพลตรายการระเบียน รายละเอียด การสร้างและแก้ไข และแดชบอร์ด',
} satisfies typeof ja;
