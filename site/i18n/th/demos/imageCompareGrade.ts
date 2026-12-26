import type ja from '../../ja/demos/imageCompareGrade';

export default {
  label: 'ก่อนและหลังการปรับสี',
  beforeAlt: 'ภาพก่อนปรับสี สีหม่นทั้งภาพ',
  afterAlt: 'ภาพหลังปรับสี สีสดขึ้น',
  beforeTag: 'ก่อนปรับสี',
  afterTag: 'หลังปรับสี',
  comments: {
    tags: 'ข้อความบนป้ายเปลี่ยนได้ด้วย label (ค่าเริ่มต้นคือ “ก่อน” และ “หลัง”)',
    start: 'ตำแหน่งเริ่มต้นของเส้นแบ่ง (สัดส่วนที่เห็นภาพก่อน)',
  },
} satisfies typeof ja;
