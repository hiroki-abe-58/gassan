import type ja from '../../ja/demos/inlineEditProject';

export default {
  title: 'ชื่อโปรเจกต์',
  titleValue: 'หน้าพิเศษสำหรับสินค้าใหม่ฤดูใบไม้ผลิ',
  titleEmpty: 'กรุณากรอกชื่อโปรเจกต์',
  summary: 'ภาพรวม',
  summaryPlaceholder: 'เขียนภาพรวม',
  owner: 'ผู้รับผิดชอบ',
  ownerValue: 'ณัฐวุฒิ ศรีสุข',
  comments: {
    save: 'การบันทึกเป็นหน้าที่ของฝั่งที่ใช้งาน ถ้าคืนค่าข้อความแจ้งว่าล้มเหลว ({ error }) จะแสดงใต้ช่อง แล้วแก้ไขต่อได้',
    multiline: 'ช่องที่เขียนได้หลายบรรทัด Enter คือขึ้นบรรทัดใหม่ ส่วนการบันทึกใช้ Ctrl / ⌘ + Enter หรือปุ่ม “บันทึก”',
    readOnly: 'คนที่ไม่มีสิทธิ์จะเห็นแค่ค่า ในหน้าตาเดียวกัน',
  },
} satisfies typeof ja;
