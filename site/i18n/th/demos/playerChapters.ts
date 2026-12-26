import type ja from '../../ja/demos/playerChapters';

export default {
  label: 'วิดีโอตัวอย่างที่มีบท',
  chapters: 'บท',
  titles: ['บทนำ (0:00)', 'วิธีใช้ (0:05)', 'สรุป (0:10)'],
  comments: {
    starts: 'จุดเริ่มต้นของบท (วินาที)',
    state: 'รับตำแหน่งการเล่นจาก onTimeUpdate แล้วกำหนดบทปัจจุบัน',
    seek: 'สั่งองค์ประกอบ video โดยตรง แถบเลื่อนและเวลาบนแถบควบคุมจะตามไปด้วยตาม event ขององค์ประกอบ',
  },
} satisfies typeof ja;
