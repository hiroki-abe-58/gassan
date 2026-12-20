import type ja from '../../ja/demos/radioCardsBasic';

export default {
  shipping: 'วิธีจัดส่ง',
  standard: { label: 'ส่งแบบปกติ', description: 'ได้รับภายใน 3–5 วัน', price: '¥500' },
  express: { label: 'ส่งด่วน', description: 'ได้รับพรุ่งนี้ช่วงเช้า', price: '¥900' },
  pickup: { label: 'รับที่ร้าน', description: 'พื้นที่นี้รับที่ร้านไม่ได้', price: 'ฟรี' },
  color: 'สี',
  colors: { white: 'ขาว', navy: 'กรมท่า', beige: 'เบจ' },
  size: 'ขนาด',
  comments: {
    card: 'ชื่อของ radio คือ label เท่านั้น ส่วน description กับ end ถูกอ่านเป็นคำอธิบาย',
    disabled: 'ตัวเลือกที่เลือกไม่ได้ใช้ disabled',
    chip: 'chip เรียงคำสั้น ๆ ในแนวนอน ตัวอย่างสีเป็นของตกแต่ง ชื่อสีเขียนไว้ใน label',
    soldOut: 'ขนาดที่สินค้าหมดจะเลือกไม่ได้ และมีเส้นขีดฆ่า',
  },
} satisfies typeof ja;
