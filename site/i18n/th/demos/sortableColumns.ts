import type ja from '../../ja/demos/sortableColumns';

export default {
  label: 'ลำดับคอลัมน์ของตาราง',
  columns: ['ชื่อ', 'สถานะ', 'ผู้รับผิดชอบ', 'กำหนดส่ง', 'จำนวนเงิน'],
  order: 'ลำดับปัจจุบัน: {0}',
  comments: {
    scroll: 'รายการแนวนอนจะไม่ขึ้นบรรทัดใหม่ ถ้าล้นพื้นที่ ให้เลื่อนด้วย ScrollArea',
  },
} satisfies typeof ja;
