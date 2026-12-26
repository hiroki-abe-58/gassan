export default {
  label: '紹介の動画',
  tracks: { video: '映像', voice: 'ナレーション' },
  clips: { opening: 'オープニング', interview: 'インタビュー', ending: 'まとめ', voice1: '語り 1', voice2: '語り 2' },
  names: { main: '本編', retake: '撮り直し', ending: 'まとめ' },
  fresh: 'マーカー',
  name: '名前',
  time: '時間',
  unit: '秒',
  remove: 'このマーカーを消す',
  pick: 'マーカーを押すと、再生位置がそこへ移り、名前と時間を直せます。',
  comments: {
    select: '押したマーカーが届く。ここでは、再生位置をそこへ移して、下の欄を開く',
    move: '部品は markers を書き換えない。知らせを受けて、時間を置き直す',
    add: '再生位置の秒が届く。名前を付けて足し、すぐ直せるように欄を開く',
    fields: '同じ変更を、数値でもできるようにする（引く操作ができない人のための道。WCAG 2.5.7）',
    remove: '消すと、押したボタンも消える。フォーカスを、下の案内の文へ移す',
  },
};
