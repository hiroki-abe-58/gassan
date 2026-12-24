export default {
  label: 'レイヤー',
  flatAlt: 'レイヤーを重ねた絵',
  names: {
    waves: '波の模様',
    swirl: '渦の模様',
    base: '背景',
  },
  comments: {
    layers: '先頭が手前。自分の値（ここでは、重ねる絵 source）を足した型でもよい',
    flatten: '見えているレイヤーを、奥から順に重ねて、1 枚の絵にする',
    change: '変えた後の並びを受け取る（2 つ目の引数で、何が変わったかが分かる）',
  },
};
