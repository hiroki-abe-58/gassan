import type ja from '../../ja/demos/priceAndRating';

export default {
  plain: 'ราคาทั่วไป',
  sale: 'เมื่อลดราคา',
  monthly: 'สกุลเงินอื่น และคำที่ต่อท้าย',
  rating: 'คะแนนรีวิว และจำนวนคะแนนรีวิว',
  small: 'ดาวขนาดเล็ก (สำหรับการ์ดในรายการ)',
  taxIncluded: 'รวมภาษีแล้ว',
  perMonth: '/ เดือน',
  comments: {
    compare: 'compareAt คือราคาก่อนลด จะแสดงเฉพาะเมื่อมากกว่า amount',
    locale: 'ตัวคั่นหลักและสัญลักษณ์สกุลเงิน กำหนดจากภาษาของข้อความและ currency',
    stars: 'ดาวกับตัวเลขเป็นภาพ 1 ภาพ อ่านออกเสียงว่า “4.2 จาก 5 (128 คะแนนรีวิว)”',
  },
} satisfies typeof ja;
