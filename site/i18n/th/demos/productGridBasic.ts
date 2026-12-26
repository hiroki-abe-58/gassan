import type ja from '../../ja/demos/productGridBasic';

export default {
  label: 'สินค้ามาใหม่',
  brand: 'Atlas Wear',
  names: { tee: 'เสื้อยืดคอตตอน', tote: 'กระเป๋าโท้ตผ้าแคนวาส', cap: 'หมวกแก๊ปผ้าทวิล', mug: 'แก้วมัคพอร์ซเลน' },
  badgeNew: 'มาใหม่',
  badgeSale: 'ลดราคา',
  taxIncluded: 'รวมภาษีแล้ว',
  addToCart: 'ใส่ตะกร้า',
  added: 'ใส่ลงตะกร้าแล้ว',
  comments: {
    grid: 'ProductGrid คือรายการที่มีชื่อ การ์ดแต่ละใบเป็น 1 รายการ',
    link: 'ลิงก์อยู่ที่ชื่อเท่านั้น พื้นที่กดขยายเต็มทั้งการ์ด',
    actions: 'การกระทำใน actions อยู่เหนือพื้นที่กดของลิงก์ จึงกดได้',
  },
} satisfies typeof ja;
