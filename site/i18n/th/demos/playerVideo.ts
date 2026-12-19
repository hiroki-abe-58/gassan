import type ja from '../../ja/demos/playerVideo';

export default {
  label: 'วิดีโอตัวอย่างที่มีคำบรรยาย',
  comments: {
    sources: 'เรียงตัวเลือกที่มีรูปแบบไฟล์ต่างกันไว้ เบราว์เซอร์จะเลือกอันแรกที่เล่นได้',
    tracks: 'คำบรรยายเป็น WebVTT ถ้ามี 2 แทร็กขึ้นไป ปุ่มบนแถบควบคุมจะเป็นเมนูเลือกภาษา',
  },
} satisfies typeof ja;
