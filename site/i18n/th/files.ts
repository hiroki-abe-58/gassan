import type ja from '../ja/files';

export default {
  lead: 'การจัดการไฟล์ และการนำเข้า CSV งานที่มากับแอปธุรกิจเสมออย่าง “วาง ค้นหา และจัดระเบียบไฟล์” กับ “นำข้อมูลจากสเปรดชีตเข้ามาทีเดียวจำนวนมาก” เตรียมไว้เป็นเนื้อหาสำหรับวางในโครงแอป (P-12) การจัดเก็บไฟล์และการบันทึกข้อมูลยังเป็นหน้าที่ของแอป ส่วนหน้าเหล่านี้รับผิดชอบเพียงการส่งต่อตำแหน่งและการกระทำ การรักษาลำดับขั้นตอน และการอ่านออกเสียงสถานะ',
  manager: {
    title: 'การจัดการไฟล์',
    intro: 'หน้าที่วางเส้นทางของโฟลเดอร์ ช่องค้นหากับตัวสลับมุมมอง รายการไฟล์ (U-44) ความคืบหน้าของการอัปโหลด (U-45) และพื้นที่ที่ใช้ไป ซ้อนต่อกันลงมา โฟลเดอร์ปัจจุบันรับผ่าน `path` (โฟลเดอร์เรียงจากบนสุดลงมา) และเนื้อหาข้างในรับผ่าน `items` เมื่อกดโฟลเดอร์จะเรียก `onNavigate` จึงต้องรับแล้วเปลี่ยน `path` กับ `items` การกระทำจะแสดงเฉพาะที่ส่งให้เท่านั้น `onUpload` ให้ปุ่ม “อัปโหลด” กับพื้นที่รับไฟล์ที่ลากมาวาง `onCreateFolder` ให้ “โฟลเดอร์ใหม่” ส่วน `onRename` กับ `onDelete` ให้ “เปลี่ยนชื่อ” กับ “ลบ” ในเมนูของแต่ละรายการ ทุกตัวถ้าคืนค่าข้อความแจ้งว่าล้มเหลว (`{ error }`) จะแสดงข้อความนั้นในหน้าต่างและไม่ปิดหน้าต่าง เมื่อย้ายไปโฟลเดอร์อื่น รายการที่เลือกไว้จะถูกยกเลิกการเลือก และโฟกัสจะย้ายไปที่โฟลเดอร์ปัจจุบันในเส้นทาง',
    code: `import { useState } from 'react';
import { FileManagerPage, type FileFolder } from '@genelab/gassan';

import { createFolder, deleteItems, renameItem, useFolder, useUploads } from './api'; // อ่านและแก้ไขเนื้อหาของโฟลเดอร์

export function Files() {
  const [path, setPath] = useState<FileFolder[]>([]); // โฟลเดอร์เรียงจากบนสุดลงมา ถ้าว่างคือชั้นบนสุด
  const [search, setSearch] = useState('');
  const folderId = path.at(-1)?.id ?? null;
  const { items, isLoading, usage } = useFolder(folderId, search);
  const uploads = useUploads(folderId);
  return (
    <FileManagerPage
      path={path}
      onNavigate={(id) => {
        // ถ้าเป็นโฟลเดอร์ในเส้นทางจะย้อนกลับไปถึงโฟลเดอร์นั้น ถ้าเป็นโฟลเดอร์ในรายการจะเข้าไปอีก 1 ชั้น
        const index = path.findIndex((folder) => folder.id === id);
        const opened = items.find((item) => item.id === id);
        setPath(id === null ? [] : index >= 0 ? path.slice(0, index + 1) : opened ? [...path, { id, name: opened.name }] : path);
        setSearch('');
      }}
      items={items}
      loading={isLoading}
      search={search}
      onSearch={setSearch}
      onOpenFile={(item) => window.open(\`/files/\${item.id}\`)}
      onUpload={uploads.start}
      uploads={uploads.items}
      onUploadCancel={uploads.cancel}
      onUploadRetry={uploads.retry}
      onUploadRemove={uploads.remove}
      // ถ้าคืนค่าข้อความแจ้งว่าล้มเหลว จะแสดงในหน้าต่างและไม่ปิดหน้าต่าง
      onCreateFolder={async (name) => ((await createFolder(folderId, name)).ok ? undefined : { error: 'มีโฟลเดอร์ชื่อเดียวกันอยู่แล้ว' })}
      onRename={(item, name) => renameItem(item.id, name)}
      onDelete={(targets) => deleteItems(targets.map((item) => item.id))}
      usage={usage} // { used, total } (ไบต์)
    />
  );
}`,
  },
  import: {
    title: 'การนำเข้า CSV',
    intro: 'หน้าที่ดำเนินไปตาม 4 ขั้นตอน คือ เลือกไฟล์ → จับคู่คอลัมน์ → ตรวจสอบข้อมูล → เสร็จสิ้น เมื่อส่งรายการปลายทางที่จะนำเข้าผ่าน `fields` หน้านี้จะจับคู่คอลัมน์จากหัวคอลัมน์ของไฟล์ (เขียนชื่ออื่นไว้ใน `aliases` ได้) แล้วตรวจสอบทีละแถวด้วยค่าที่จำเป็นและ `validate` แถวที่ต้องแก้ไขจะแสดงพร้อมหมายเลขแถวในไฟล์ก่อนนำเข้า `onImport` จะได้รับเฉพาะแถวที่ไม่มีจุดต้องแก้ ในรูปออบเจกต์ที่ใช้ `key` ของรายการเป็นคีย์ แถวที่เซิร์ฟเวอร์ปฏิเสธ ถ้าคืนค่าผ่าน `failures` (ตำแหน่งในแถวที่ส่งไปและเหตุผล) จะแสดงในขั้นตอนเสร็จสิ้น ไฟล์จะถูกอ่านภายในเบราว์เซอร์ และแยกแยะการเข้ารหัสอักขระ (UTF-8, Shift_JIS, UTF-16) กับตัวคั่น (จุลภาค แท็บ อัฒภาค) ให้เอง',
    code: `import { ButtonLink, ImportPage, type ImportField } from '@genelab/gassan';

const FIELDS: ImportField[] = [
  { key: 'company', label: 'ชื่อบริษัท', required: true, aliases: ['บริษัท', 'ชื่อกิจการ'] },
  {
    key: 'email',
    label: 'อีเมล',
    aliases: ['ที่อยู่อีเมล', 'email'],
    validate: (value) => (value === '' || /^\\S+@\\S+\\.\\S+$/.test(value) ? null : 'กรุณาตรวจสอบรูปแบบของอีเมล'),
  },
  { key: 'seats', label: 'จำนวนที่นั่ง', validate: (value) => (value === '' || /^[1-9]\\d*$/.test(value) ? null : 'กรุณากรอกตัวเลขตั้งแต่ 1 ขึ้นไป') },
];

export function ImportCustomers() {
  return (
    <ImportPage
      title="นำเข้าลูกค้า"
      fields={FIELDS}
      templateHref="/customers/template.csv"
      maxRows={5000}
      // rows คือ [{ company: 'สมชัยพาณิชย์', email: '…', seats: '12' }, ...] ค่าจะส่งมาเป็นสตริงตามเดิม
      onImport={async (rows) => {
        const result = await api.importCustomers(rows);
        if (!result.ok) return { error: 'นำเข้าไม่สำเร็จ กรุณารอสักครู่แล้วลองอีกครั้ง' };
        // แถวที่เซิร์ฟเวอร์ปฏิเสธ ให้คืนค่าเป็นตำแหน่งใน rows กับเหตุผล
        return { imported: result.created, failures: result.rejected.map((row) => ({ index: row.index, message: row.reason })) };
      }}
      doneActions={<ButtonLink href="/customers" variant="primary">ไปที่รายชื่อลูกค้า</ButtonLink>}
    />
  );
}`,
  },
  csv: {
    title: 'การอ่านและเขียน CSV',
    intro: 'ฟังก์ชันอ่านและเขียนที่หน้านำเข้าใช้อยู่ นำไปใช้แยกต่างหากได้ `readCsvFile` แปลงไฟล์ และ `parseCsv` แปลงสตริง ให้เป็นอาร์เรย์ของแถว ส่วน `toCsv` แปลงอาร์เรย์ของแถวเป็นสตริง CSV โดยใส่ BOM และ CRLF เพื่อให้เปิดในโปรแกรมสเปรดชีตได้ทันที และช่องที่ขึ้นต้นด้วยอักขระที่ดูเหมือนสูตร (`=` `+` `-` `@`) จะเติมเครื่องหมายอัญประกาศเดี่ยว 1 ตัวไว้ข้างหน้า เพื่อไม่ให้ถูกเรียกทำงานเป็นสูตร',
    code: `import { parseCsv, readCsvFile, toCsv } from '@genelab/gassan';

// อ่าน: อ่านจุลภาคและการขึ้นบรรทัดใหม่ที่อยู่ในเครื่องหมายคำพูดได้ และดูตัวคั่นจากบรรทัดแรก
parseCsv('ชื่อบริษัท,หมายเหตุ\\n"ทองดี, อุตสาหกรรม","บรรทัดที่ 1\\nบรรทัดที่ 2"');
// → [['ชื่อบริษัท', 'หมายเหตุ'], ['ทองดี, อุตสาหกรรม', 'บรรทัดที่ 1\\nบรรทัดที่ 2']]

// อ่านจากไฟล์: ถ้าอ่านเป็น UTF-8 ไม่ได้ จะอ่านเป็น Shift_JIS (เปลี่ยนได้ด้วย encoding)
const rows = await readCsvFile(file);

// เขียนออก: ใส่ BOM และ CRLF และไม่ให้ช่องที่ดูเหมือนสูตรถูกเรียกทำงานเป็นสูตร
const csv = toCsv([
  ['ชื่อบริษัท', 'จำนวนที่นั่ง'],
  ['สมชัยพาณิชย์', 12],
]);
const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));`,
  },
  samples: {
    nav: { files: 'ไฟล์' },
    files: {
      description: 'ไฟล์ที่ใช้ร่วมกันในทีม',
      names: {
        contracts: 'สัญญา',
        design: 'ดีไซน์',
        estimate: 'ใบเสนอราคา_2569.pdf',
        minutes: 'บันทึกประชุมทีม.docx',
        storefront: 'หน้าร้าน.jpg',
        sales: 'ยอดขาย_ตุลาคม.xlsx',
        memo: 'โน้ต.txt',
        nda: 'สัญญารักษาความลับ.pdf',
        master: 'สัญญาหลัก.pdf',
        logo: 'โลโก้.png',
        banner: 'แบนเนอร์_ปลายปี.png',
      },
      types: { folder: 'โฟลเดอร์', pdf: 'PDF', doc: 'เอกสาร', image: 'รูปภาพ', sheet: 'สเปรดชีต', text: 'ข้อความ', other: 'ไฟล์' },
      download: 'ดาวน์โหลด',
      downloaded: 'เริ่มดาวน์โหลด “{0}” แล้ว (ตัวอย่าง)',
      opened: 'เปิด “{0}” แล้ว (ตัวอย่าง)',
      duplicate: 'มีรายการชื่อเดียวกันอยู่แล้ว',
      tooLarge: 'ขนาดเกิน 20 MB',
    },
    import: {
      entry: 'นำเข้า CSV',
      title: 'นำเข้าลูกค้า',
      description: 'เพิ่มลูกค้าหลายรายพร้อมกันจากไฟล์ CSV',
      fields: { company: 'ชื่อบริษัท', email: 'อีเมล', plan: 'แพ็กเกจ', seats: 'จำนวนที่นั่ง' },
      aliases: { company: ['บริษัท', 'ชื่อกิจการ', 'company'], email: ['ที่อยู่อีเมล', 'email', 'e-mail'], seats: ['ที่นั่ง', 'seats'] },
      emailInvalid: 'กรุณาตรวจสอบรูปแบบของอีเมล',
      planInvalid: 'กรุณากรอก Free, Pro หรือ Business อย่างใดอย่างหนึ่ง',
      seatsInvalid: 'กรุณากรอกตัวเลขตั้งแต่ 1 ขึ้นไป',
      duplicate: 'มีบริษัทชื่อเดียวกันอยู่ในระบบแล้ว',
      newCompanies: ['ต้นกล้าเทรดดิ้ง', 'แสงทองสตูดิโอ'],
      back: 'ไปที่รายชื่อลูกค้า',
    },
  },
  a11yCaption: 'การทำงานของเทมเพลตการจัดการไฟล์และการนำเข้า CSV',
} satisfies typeof ja;
