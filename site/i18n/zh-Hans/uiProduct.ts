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
