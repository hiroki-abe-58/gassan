import type ja from '../../ja/demos/toolbarEditor';

export default {
  label: 'การจัดรูปแบบ',
  history: 'ประวัติ',
  undo: 'เลิกทำ',
  redo: 'ทำซ้ำ',
  text: 'ตัวอักษร',
  bold: 'ตัวหนา',
  italic: 'ตัวเอียง',
  underline: 'ขีดเส้นใต้',
  align: 'การจัดแนว',
  alignLeft: 'ชิดซ้าย',
  alignCenter: 'กึ่งกลาง',
  alignRight: 'ชิดขวา',
  share: 'แชร์',
  sample: 'Tab จะหยุดที่แถบเครื่องมือเพียงครั้งเดียว ส่วนการย้ายระหว่างตัวควบคุมข้างในใช้ปุ่มลูกศร',
  comments: {
    disabled: 'ตัวควบคุมที่ใช้ไม่ได้ (disabled) จะถูกข้ามเมื่อย้ายด้วยปุ่มลูกศร',
    pressed: 'บอกสถานะกดอยู่ด้วย aria-pressed (Toolbar เป็นผู้ใส่สีพื้นให้)',
    end: 'ตั้งแต่กลุ่มที่มี align="end" เป็นต้นไป จะชิดไปทางด้านท้าย',
  },
} satisfies typeof ja;
