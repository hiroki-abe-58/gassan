import type ja from '../../ja/demos/cascaderCategory';

export default {
  label: '分类',
  help: '一直选到末级分类。待到货的分类不能选择。',
  placeholder: '选择分类',
  names: {
    appliance: '家电',
    kitchen: '厨房电器',
    riceCooker: '电饭煲',
    microwave: '微波炉',
    kettle: '电热水壶',
    cleaning: '清洁洗衣',
    vacuum: '吸尘器',
    washer: '洗衣机',
    air: '环境电器',
    aircon: '空调',
    purifier: '空气净化器（待到货）',
    furniture: '家具',
    desk: '书桌',
    chair: '椅子',
    shelf: '书架',
    gift: '礼品卡',
  },
  none: '还没有选择分类',
  chosen: '提交的值：{0}',
  comments: {
    options: '下一层级放在 children 里。没有 children 的选项，就是可以选的末级选项',
    value: '值是从根到末级依次排列的 value。传入 name 时，为每个层级放一个同名的 hidden input',
  },
} satisfies typeof ja;
