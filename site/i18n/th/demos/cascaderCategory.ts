import type ja from '../../ja/demos/cascaderCategory';

export default {
  label: 'หมวดหมู่',
  help: 'เลือกให้ถึงหมวดหมู่ปลายสุด หมวดหมู่ที่รอของเข้าเลือกไม่ได้',
  placeholder: 'เลือกหมวดหมู่',
  names: {
    appliance: 'เครื่องใช้ไฟฟ้า',
    kitchen: 'เครื่องครัวไฟฟ้า',
    riceCooker: 'หม้อหุงข้าว',
    microwave: 'ไมโครเวฟ',
    kettle: 'กาต้มน้ำไฟฟ้า',
    cleaning: 'ทำความสะอาด/ซักผ้า',
    vacuum: 'เครื่องดูดฝุ่น',
    washer: 'เครื่องซักผ้า',
    air: 'ปรับอากาศ',
    aircon: 'แอร์',
    purifier: 'เครื่องฟอกอากาศ (รอของเข้า)',
    furniture: 'เฟอร์นิเจอร์',
    desk: 'โต๊ะทำงาน',
    chair: 'เก้าอี้',
    shelf: 'ชั้นวางหนังสือ',
    gift: 'บัตรของขวัญ',
  },
  none: 'ยังไม่ได้เลือกหมวดหมู่',
  chosen: 'ค่าที่ส่ง: {0}',
  comments: {
    options: 'ระดับย่อยใส่ไว้ใน children ตัวเลือกที่ไม่มี children คือตัวเลือกปลายสุดที่เลือกได้',
    value: 'ค่าเป็นอาร์เรย์ของ value ตั้งแต่ระดับบนสุดจนถึงตัวเลือกปลายสุด ถ้าส่ง name จะวาง input แบบ hidden ชื่อเดียวกันไว้หนึ่งตัวต่อระดับ',
  },
} satisfies typeof ja;
