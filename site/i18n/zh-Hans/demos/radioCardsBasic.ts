import type ja from '../../ja/demos/radioCardsBasic';

export default {
  shipping: '配送方式',
  standard: { label: '标准配送', description: '3〜5 天送达', price: '¥500' },
  express: { label: '加急配送', description: '明天上午送达', price: '¥900' },
  pickup: { label: '到店自取', description: '该地区无法自取', price: '免费' },
  color: '颜色',
  colors: { white: '白色', navy: '藏青色', beige: '米色' },
  size: '尺码',
  comments: {
    card: 'radio 的名称只有 label。description 和 end 作为说明被读出',
    disabled: '不能选的选项用 disabled',
    chip: 'chip 把简短的词横向排列。色块只是装饰，颜色的名称写在 label 里',
    soldOut: '没有库存的尺码不能选，并带有删除线',
  },
} satisfies typeof ja;
