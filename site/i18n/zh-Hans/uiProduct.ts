import type ja from '../ja/uiProduct';

export default {
  lead: 'Price、RatingStars、ProductCard、ProductGrid 和 RadioCards 是用于销售界面的组件。适合商品列表、商品页面、选择套餐或配送方式的栏目这类需要展示价格和选项的界面。',
  price: {
    title: '价格与评分',
    intro:
      '`Price` 显示金额，`RatingStars` 显示评分的平均值。两者都只用于展示，不能按下。需要让用户输入评分的栏目，请使用 `Modal.Rating`。',
    exampleTitle: '价格与星星',
    exampleDescription: '降价前的金额，加上删除线附在旁边。读屏会用“现价”和“原价”把两者区分开。',
  },
  card: {
    title: '商品卡片与网格',
    intro:
      '`ProductCard` 把图片、徽标、名称、评分和价格归拢在一张卡片里。放进 `ProductGrid` 后，会根据容器的宽度排成 2〜4 列。徽标传入 `Badge`，评分传入 `RatingStars`，价格传入 `Price`。',
    exampleTitle: '商品网格',
    exampleDescription: '按下卡片的任意位置，都会跳转到商品页面。最后一张卡片上的“加入购物车”，可以作为卡片内的操作单独按下。',
  },
  tiles: {
    title: '卡片式选项',
    intro:
      '`RadioCards` 把只能选一个的选项，以卡片的形式排列。像配送方式、套餐这样，除名称外还想展示补充说明或价格时，适合用卡片的形式；颜色、尺码这类简短的词，适合用 `variant="chip"`。选项组的名称用 `Modal.Fieldset` 来加。',
    exampleTitle: '配送方式、颜色与尺码',
    exampleDescription: '按下卡片的任意位置都可以选中。用键盘时，按 Tab 进入选项组，用方向键在选项之间移动。',
  },
  seats: {
    title: '选座',
    intro: '`SeatMap` 把电影院、剧场、交通工具的座位，按实际的排列展示出来供用户选择。',
    exampleTitle: '在电影院的座位中，最多选 4 个',
    exampleDescription: '颜色的不同表示票价的分区。带斜线的座位是已售的座位。选满 4 个之后再按其他座位，会提示可选数量的上限。',
    notes: [
      '按排（`rows`）传入，每排的座位从起始一侧依次排列。`null` 是过道，只占位置。座位里显示的是编号（`label`），播报时与排的名称合在一起，读作“A 排 3 号”。',
      '选中的座位是 id 的数组（`value`）。合计金额和已选座位的列表，由使用方根据这个数组来做。',
      '已售的座位（`taken`）不会去掉，而是保留下来。因为哪里还空着，要结合周围的售出情况一起看。用键盘也能移到上面，并且会播报为不可选。',
      '`max` 是可选数量的上限。达到上限时再按其他座位，不会选中，而是给出提示。`max` 为 1 时，会改选为按下的座位。',
      '分区（`zones`）表示票价或等级的不同，体现在座位的颜色和图例上。为了不只靠颜色，当前指向的座位的分区会用文字显示在下方，也会包含在播报里。',
      '用键盘时，按方向键移到相邻的座位（跳过过道），按 Home 和 End 移到这一排的两端，按 Ctrl + Home 和 Ctrl + End 移到整张表的两端，按 Space 或 Enter 选中或取消。Tab 键只在 1 个座位上停留。',
      '较宽的座位表，在容器里横向滚动。把座位缩小就按不到了，所以不缩小。座位的大小可以用 `--g-seat-size`（默认 2rem）更改。',
      '选座期间，座位可能被其他人订走。重新获取座位的空余情况并重新传入 `taken`，在已选的座位变为已售时把它从 `value` 中去掉并通知用户，这是使用方的责任。如果保留的时间有限，就与 `Countdown` 搭配使用。',
    ],
    code: "import { SeatMap } from '@genelab/gassan';\n\n<SeatMap\n  label=\"座位\"\n  front=\"银幕\"\n  rows={[\n    { label: 'A', seats: [{ id: 'A-1', label: '1' }, { id: 'A-2', label: '2', taken: true }, null, { id: 'A-3', label: '3' }] },\n  ]}\n  max={4}\n  value={seats}\n  onValueChange={setSeats}\n/>",
  },
  behavior: {
    title: '设计思路',
    body: [
      '金额的写法由文字的语言和货币决定。千位分隔符、货币符号和小数位数，都不需要自己拼接。',
      '降价不靠颜色，而是用字重和删除线来表示。删除线不会被读屏读出，所以用看不见的文字说明哪一个是现在的价格。',
      '星星整体作为一张图片被读出。像“5 分中的 4.2 分（128 个评分）”这样，用一句话说明满分、评分和评分数量。',
      '星星的填充，由评分所占比例的宽度决定。4.2 分时，5 颗星中有 84% 被填充，不会取整到半颗或四分之一颗。',
      '商品卡片的链接只放在名称上。可点击区域铺满了整张卡片，所以按下图片或价格也能跳转。每张卡片只有 1 个 Tab 键的停留点。',
      '图片在接近可视区域时才加载。位置会按比例（`ratio`）预先留出，所以加载时排列不会跳动。',
      '卡片式选项的内部是浏览器的单选按钮。用方向键移动、随表单提交、必填校验，都由浏览器照常完成。',
      '选中的卡片，用边框的粗细和勾选标记来表示。标记的位置从一开始就留好了，所以选中后里面的文字不会移动。',
      '色块只是装饰，不会被读屏读出。颜色的名称一定要写在 `label` 里。',
      '用路由的链接（Next.js 的 `Link` 等）跳转页面时，通过 `ProductCard` 的 `renderLink` 传入渲染方式。',
    ],
  },
  codeCaption: '用法',
  code: "import { Badge, Modal, Price, ProductCard, ProductGrid, RadioCards, RatingStars } from '@genelab/gassan';\n\n<ProductGrid aria-label=\"新上架的商品\">\n  {products.map((product) => (\n    <ProductCard\n      key={product.id}\n      name={product.name}\n      href={`/products/${product.id}`}\n      image={{ src: product.image, alt: '' }}\n      badges={product.isNew ? <Badge tone=\"accent\">新品</Badge> : undefined}\n      rating={<RatingStars value={product.rating} count={product.reviews} size=\"sm\" />}\n      price={<Price amount={product.price} compareAt={product.listPrice} note=\"含税\" size=\"sm\" />}\n    />\n  ))}\n</ProductGrid>\n\n<Modal.Fieldset label=\"配送方式\" required>\n  <RadioCards\n    name=\"shipping\"\n    value={shipping}\n    onValueChange={setShipping}\n    options={[\n      { value: 'standard', label: '标准配送', description: '3〜5 天送达', end: '¥500' },\n      { value: 'express', label: '加急配送', description: '明天上午送达', end: '¥900' },\n    ]}\n  />\n</Modal.Fieldset>",
  a11yCaption: '商品展示组件的行为',
} satisfies typeof ja;
