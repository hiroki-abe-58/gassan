import type ja from '../../ja/demos/imageHistogramBasic';

export default {
  alt: 'ภาพสำหรับดูการกระจายของความสว่าง ลวดลายคล้ายคลื่น',
  channels: 'การกระจายที่แสดง',
  luma: 'ความส่องสว่าง',
  rgb: 'แดง เขียว น้ำเงิน',
  histogram: 'ฮิสโทแกรม',
  adjust: 'ความสว่างและคอนทราสต์',
  comments: {
    read: 'นับจากภาพหลังใช้การแก้ไขแล้ว',
    data: 'จนกว่าจะนับเสร็จจะเป็น null (แสดงกล่องว่าง)',
    controls: 'จำกัดแถบเลื่อนที่จะแสดง',
  },
} satisfies typeof ja;
