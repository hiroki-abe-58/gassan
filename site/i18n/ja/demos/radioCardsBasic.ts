export default {
  shipping: '配送の方法',
  standard: { label: '通常の配送', description: '3〜5 日でお届け', price: '¥500' },
  express: { label: 'お急ぎの配送', description: '明日の午前にお届け', price: '¥900' },
  pickup: { label: '店舗で受け取る', description: 'この地域では受け取れません', price: '無料' },
  color: '色',
  colors: { white: 'ホワイト', navy: 'ネイビー', beige: 'ベージュ' },
  size: 'サイズ',
  comments: {
    card: 'radio の名前は label だけ。description と end は説明として読まれる',
    disabled: '選べない選択肢は disabled',
    chip: 'chip は短い語を横に並べる。色の見本は飾りで、色の名前は label に書く',
    soldOut: '在庫の無いサイズは選べず、取り消し線が付く',
  },
};
