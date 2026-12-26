export default {
  aspect: '比率',
  free: '自由',
  label: '写真の切り抜き',
  alt: '切り抜く前の図。渦を巻く模様',
  render: '切り抜いて書き出す',
  resultAlt: '切り抜いた図',
  comments: {
    aspect: '幅 ÷ 高さ。渡すと、枠の比率を固定する',
    value: '値は、回して反転した後の絵に対する割合（0〜1）と、回転・反転',
    render: 'Canvas 2D で切り抜いて、Blob を返す。長い辺は 640 画素まで',
  },
};
