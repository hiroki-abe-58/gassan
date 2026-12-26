import type ja from '../../ja/demos/imageCropperBasic';

export default {
  aspect: 'อัตราส่วน',
  free: 'อิสระ',
  label: 'ครอบตัดภาพถ่าย',
  alt: 'ภาพก่อนครอบตัด ลวดลายก้นหอย',
  render: 'ครอบตัดแล้วส่งออก',
  resultAlt: 'ภาพที่ครอบตัดแล้ว',
  comments: {
    aspect: 'ความกว้าง ÷ ความสูง เมื่อส่งจะล็อกอัตราส่วนของกรอบ',
    value: 'ค่าคือสัดส่วน (0–1) เทียบกับภาพหลังหมุนและกลับด้านแล้ว พร้อมการหมุนและการกลับด้าน',
    render: 'ครอบตัดด้วย Canvas 2D แล้วคืน Blob ด้านยาวไม่เกิน 640 พิกเซล',
  },
} satisfies typeof ja;
