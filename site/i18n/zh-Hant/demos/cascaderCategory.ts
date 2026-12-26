import type ja from '../../ja/demos/cascaderCategory';

export default {
  label: '類別',
  help: '要選到末端的類別。補貨中的類別無法選擇。',
  placeholder: '選擇類別',
  names: {
    appliance: '家電',
    kitchen: '廚房家電',
    riceCooker: '電子鍋',
    microwave: '微波爐',
    kettle: '快煮壺',
    cleaning: '清潔、洗衣',
    vacuum: '吸塵器',
    washer: '洗衣機',
    air: '空調',
    aircon: '冷氣',
    purifier: '空氣清淨機（補貨中）',
    furniture: '家具',
    desk: '書桌',
    chair: '椅子',
    shelf: '書櫃',
    gift: '禮券',
  },
  none: '尚未選擇類別',
  chosen: '送出的值：{0}',
  comments: {
    options: '下一層放在 children 中。沒有 children 的選項，就是可以選取的末端',
    value: '值是從根到末端的 value 序列。傳入 name 時，會為每個層級放一個同名的 hidden input',
  },
} satisfies typeof ja;
