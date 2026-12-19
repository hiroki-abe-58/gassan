import type ja from '../ja/uiImage';

export default {
  lead: 'ImageZoom、ImageViewer 和 ImageCompare 是用来放大查看图片、翻看多张图片、对比两张图片的组件。适合商品照片、图纸、检测图像、处理前后的对比这类需要展示图片细节的界面。',
  zoom: {
    title: '可放大的图片',
    intro: '`ImageZoom` 把图片放在可滚动的区域里。可以用按钮、按键、双击、Ctrl 加滚轮、双指来放大。放大后的图片靠滚动来移动（手指、滚轮、按键、滚动条都照常可用）。',
    exampleTitle: '查看细节',
    exampleDescription: '双击图片，会以双击的位置为中心放大到 2 倍。再双击一次，回到显示全图。',
  },
  viewer: {
    title: '图片查看器',
    intro: '`ImageViewer` 在铺满窗口的模态框里，一次显示一张图片。用 `index` 决定显示哪一张。有多张时，可以用“上一个”“下一个”、方向键或手指来切换。每张图片都可以像 `ImageZoom` 那样放大。',
    exampleTitle: '从缩略图打开',
    exampleDescription: '从按下的缩略图对应的图片开始。关闭后，焦点回到按下的缩略图。',
  },
  compare: {
    title: '前后对比',
    intro: '`ImageCompare` 把两张图片叠在一起，在分隔线的两侧分别显示。适合照片修图、修复、设计改动这类需要对比前后的界面。',
    exampleTitle: '调色前后',
    exampleDescription: '按下图片的任意位置，分隔线都会移到那里。标签的文字可以按图片分别更改。',
  },
  keys: {
    title: '键盘操作',
    intro: '按键只在焦点位于组件内时有效。在页面的其他地方按键，图片不会动。',
    tableCaption: '图片组件的键盘操作',
    head: { part: '组件', key: '按键', action: '动作' },
    rows: [
      { part: 'ImageZoom', key: '+ / -', action: '放大、缩小（每次 1.5 倍）' },
      { part: 'ImageZoom', key: '0', action: '显示全图' },
      { part: 'ImageZoom', key: '方向键 / Space', action: '滚动放大后的图片' },
      { part: 'ImageViewer', key: '← / →', action: '上一张、下一张图片' },
      { part: 'ImageViewer', key: 'Home / End', action: '第一张、最后一张图片' },
      { part: 'ImageViewer', key: 'Esc', action: '关闭' },
      { part: 'ImageCompare', key: '← / →', action: '每次把分隔线移动 1%' },
      { part: 'ImageCompare', key: 'Home / End', action: '把分隔线移到两端' },
    ],
  },
  behavior: {
    title: '设计思路',
    body: [
      '放大只是改变图片的大小。移动靠的是浏览器的滚动，所以手指、滚轮、触控板、按键、滚动条和惯性，全都照常可用。',
      '无论用哪种操作放大，指针下方的图片都不会移动。用双指时是两指的中点，用按钮和按键时是显示区域的中心，会留在原处。',
      '普通的滚轮操作不用于放大，以免想在图片上滚动页面的人被放大拦住。要用滚轮放大时，按住 Ctrl（Mac 上是 ⌘）。触控板的捏合手势也可以放大。',
      '捏合和拖动的手势，都有按钮和滚动可以代替。无法使用两根手指的人，也能做到同样的事。',
      '查看器只加载当前的一张和它两侧相邻的图片。打开之前，不加载任何图片。看不见的图片，用 Tab 和读屏都进不去。',
      '打开查看器后，焦点进入图片列表。一打开就能用方向键切换。图片放大期间，在它的显示区域上按方向键是滚动该区域，而不是切换图片。',
      '前后对比的分隔线，是叠在整张图片上的滑块。读屏会像“前 40%，后 60%”这样，用文字说明两边各显示了多少。',
      '在从右向左书写的语言中，前后对比里“前”的图片位于右侧。',
      '图片一定要传入替代文本（alt）。同时传入宽度和高度（width、height）的话，加载前就会预留位置，加载时画面不会跳动。',
    ],
  },
  codeCaption: '用法',
  code: "import { ImageCompare, ImageViewer, ImageZoom } from '@genelab/gassan';\n\n<ImageZoom src=\"/media/floor-plan.png\" alt=\"一楼的平面图\" width={1600} height={1200} />\n\nconst [open, setOpen] = useState(false);\nconst [index, setIndex] = useState(0);\n\n<ImageViewer\n  open={open}\n  onOpenChange={setOpen}\n  label=\"商品照片\"\n  images={[\n    { src: '/media/front.jpg', alt: '正面', caption: '从正面看', width: 1600, height: 1200 },\n    { src: '/media/side.jpg', alt: '侧面', width: 1600, height: 1200 },\n  ]}\n  index={index}\n  onIndexChange={setIndex}\n/>\n\n<ImageCompare\n  label=\"调色\"\n  before={{ src: '/media/raw.jpg', alt: '调色前的照片' }}\n  after={{ src: '/media/graded.jpg', alt: '调色后的照片' }}\n/>",
  a11yCaption: '图片组件的行为',
} satisfies typeof ja;
