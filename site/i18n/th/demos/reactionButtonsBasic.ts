import type ja from '../../ja/demos/reactionButtonsBasic';

export default {
  like: 'ถูกใจ',
  repost: 'รีโพสต์',
  bookmark: 'บุ๊กมาร์ก',
  comments: {
    count: 'จำนวนจะถูกอ่านต่อจากชื่อ (“ถูกใจ 1.2K”) สถานะที่กดแล้วบอกด้วย aria-pressed',
    noCount: 'ถ้าไม่ส่ง count จะไม่แสดงจำนวน',
  },
} satisfies typeof ja;
