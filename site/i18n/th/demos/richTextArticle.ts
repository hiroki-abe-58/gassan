import type ja from '../../ja/demos/richTextArticle';

export default {
  body: 'เนื้อหา',
  help: 'ใช้หัวข้อ รายการสัญลักษณ์แสดงหัวข้อย่อย ข้อความอ้างอิง โค้ด และลิงก์ได้',
  placeholder: 'เขียนเนื้อหาของประกาศ',
  initial:
    '<h2>วันทำการช่วงสิ้นปีและปีใหม่</h2><p>ตั้งแต่วันที่ 29 ธันวาคม ถึง 3 มกราคม <strong>เคาน์เตอร์บริการจะหยุดทำการ</strong></p><ul><li>คำสั่งซื้อออนไลน์ยังรับตามปกติในช่วงวันหยุด</li><li>จะทยอยจัดส่งตั้งแต่วันที่ 4 มกราคมเป็นต้นไป</li></ul><p>ดูรายละเอียดได้ที่<a href="https://example.com/news">รายการประกาศ</a></p>',
  preview: 'การแสดงผล',
  html: 'ค่า (HTML)',
  comments: {
    value: 'ค่าเป็น HTML บันทึกสิ่งที่ได้รับตามนั้นได้เลย (บนเซิร์ฟเวอร์ให้ผ่าน sanitizeRichText)',
    content: 'การแสดงผลให้ส่งให้ RichTextContent ไม่ใช้ dangerouslySetInnerHTML',
  },
} satisfies typeof ja;
