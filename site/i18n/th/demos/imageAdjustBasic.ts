import type ja from '../../ja/demos/imageAdjustBasic';

export default {
  alt: 'ภาพที่จะปรับสี ลวดลายก้นหอย',
  label: 'การปรับสี',
  render: 'ปรับแล้วส่งออก',
  resultAlt: 'ภาพที่ปรับสีแล้ว',
  comments: {
    preview: 'แสดงผลทันทีโดยไม่ต้องสร้างพิกเซลใหม่',
    value: 'ทุกรายการ 0 หมายถึง “ไม่เปลี่ยน”',
    render: 'เมื่อส่งค่าเดียวกัน จะส่งออกตามที่เห็นอยู่',
  },
} satisfies typeof ja;
