import type ja from '../../ja/demos/signatureBasic';

export default {
  label: 'ลายเซ็นรับพัสดุ',
  save: 'บันทึกลายเซ็น',
  saved: 'ภาพที่บันทึก (SVG):',
  savedAlt: 'ลายเซ็นที่บันทึก',
  comments: {
    label: 'ตั้งชื่อให้รู้ว่าเป็นลายเซ็นของอะไร (ชื่อนี้จะถูกอ่านออกเสียง)',
    save: 'ค่าคืออาร์เรย์ของเส้น ตอนบันทึกให้แปลงเป็นสตริง SVG (ใช้ฟังก์ชันเดียวกันบนเซิร์ฟเวอร์ได้ด้วย)',
  },
} satisfies typeof ja;
