import type ja from '../../ja/demos/articleFeedbackBasic';

export default {
  contact: 'หากยังแก้ปัญหาไม่ได้ ติดต่อฝ่ายสนับสนุน',
  voted: 'ได้รับคำตอบแล้ว',
  commented: 'ได้รับความคิดเห็นแล้ว',
  comments: {
    vote: 'คำตอบคือ true (ใช่) หรือ false (ไม่)',
    comment: 'เมื่อส่ง onComment จะแสดงช่องความคิดเห็นสั้น ๆ หลังจากตอบแล้ว',
    children: 'แสดงเฉพาะหลังกด “ไม่”',
  },
} satisfies typeof ja;
