import type ja from '../ja/uiPhoto';

export default {
  lead: 'ImageCropper 是用图片上的框来决定裁剪范围的组件。还可以每次旋转 90 度，以及水平、垂直翻转。颜色用 ImageAdjustPanel 的滑块和 ImageFilterPicker 的滤镜来决定，ImagePreview 会当场显示出来。编辑后的图片用 renderImage 导出（Canvas 2D，没有增加依赖）。',
  cropper: {
    title: '裁剪、旋转与翻转',
    intro:
      '`ImageCropper` 可以抓住框来移动，用角和边上的手柄改变大小。传入 `aspect` 后，宽高比会固定。值（`ImageCrop`）是相对于旋转、翻转之后的图片的比例（0〜1），所以与图片的像素数、在画面上显示的大小都无关。',
    exampleTitle: '选择宽高比后裁剪',
    exampleDescription: '移动框后按下“裁剪并导出”，裁剪后的图片会显示在下方。',
  },
  avatar: {
    title: '圆形的框',
    intro:
      '`shape="round"` 把框固定为正方形，并显示成圆形（适合头像）。值仍然是矩形，所以裁成圆形要由显示的一方来做。把 `rotate`、`flip`、`fields` 设为 `false`，就不显示对应的按钮或输入框。',
    exampleTitle: '头像图片',
    exampleDescription: '去掉了翻转按钮和数值输入框的小型配置。',
  },
  adjust: {
    title: '颜色调整',
    intro:
      '`ImageAdjustPanel` 排列亮度、对比度、饱和度、色温、色调、褪色、怀旧的滑块。值（`ImageAdjustments`）都是 0 表示“不改变”。传给 `ImagePreview` 的 `adjustments` 后，不用重新生成像素，就能当场显示。用 `controls` 决定显示哪些滑块以及顺序。',
    exampleTitle: '用滑块调整后导出',
    exampleDescription: '移动滑块，上方的图片会立即变化。按下“调整并导出”，应用了相同调整的图片会显示在下方。',
  },
  filters: {
    title: '滤镜',
    intro:
      '`ImageFilterPicker` 把正在编辑的图片缩小排列，并分别应用滤镜来显示。滤镜（`ImageFilter`）是给一组调整起了名字的东西。可以在内置的 7 个（`IMAGE_FILTERS`）之外，加上自己的滤镜。',
    exampleTitle: '选择滤镜',
    exampleDescription: '在内置的 7 个之外，加上了“黄昏”。',
  },
  histogram: {
    title: '直方图',
    intro:
      '`ImageHistogram` 绘制亮度的分布。横向是从暗（左）到亮（右），纵向是该亮度的像素的多少。统计由 `readImageHistogram` 来做，统计的是应用编辑之后的图片。',
    exampleTitle: '一边看分布一边调整',
    exampleDescription: '提高亮度，峰会向右偏移；提高对比度，峰会向左右展开。',
  },
  render: {
    title: '导出',
    body: [
      '`renderImage(source, options)` 把裁剪、旋转、翻转、颜色调整、滤镜应用到像素上，并返回 `Blob`。`source` 可以传入 URL、`File`（`Blob`）、`img`、`canvas`、`ImageBitmap`。',
      '用 `type` 和 `quality` 决定格式，用 `maxSize` 决定长边的上限。JPEG 不支持透明，所以会用白色填充底色（可以用 `background` 更改）。',
      '颜色调整和滤镜，在画面（`ImagePreview`、`ImageCropper`）和导出时使用相同的算式。看到的是什么，导出的就是什么。',
      '其他源的图片，只有能通过 CORS 读取的才能导出。要在 `ImageCropper`、`ImagePreview` 中显示同一张图片时，传入 `crossOrigin`。',
      '要在服务器上编辑时，用 `cropPixels(crop, 宽, 高)` 取得像素范围（从旋转、翻转之后的图片的左上角算起），用 `imageColorMatrix(adjustments, filter)` 取得颜色矩阵（3 行 × 4 列，颜色为 0〜1），然后发送。',
    ],
  },
  keys: {
    title: '键盘操作',
    intro: '框和手柄都是按钮。用 Tab 切换，用方向键移动。调整的滑块和滤镜是原生的 range 和 radio。',
    tableCaption: '照片编辑的键盘操作',
    head: { part: '部位', key: '按键', action: '动作' },
    rows: [
      { part: '框', key: '方向键', action: '每次把框移动图片的 1%' },
      { part: '角和边上的手柄', key: '方向键', action: '每次把该角或边移动图片的 1%' },
      { part: '框和手柄', key: 'Shift + 方向键', action: '每次移动 10%' },
      { part: '数值输入框', key: '↑ / ↓', action: '每次改变 1 像素' },
      { part: '调整的滑块', key: '方向键', action: '每次改变 1' },
      { part: '调整的滑块', key: 'Home / End', action: '设为两端的值' },
      { part: '滤镜', key: '方向键', action: '移到相邻的滤镜并选中' },
    ],
  },
  behavior: {
    title: '设计思路',
    body: [
      '框和手柄可以抓住拖动。作为不拖动也能操作的手段，提供了位置和大小的数值输入框（WCAG 2.5.7）。要去掉输入框时（`fields={false}`），请准备替代的手段。',
      '框外会变暗，让人看出裁剪后保留的部分。拖动期间和有焦点期间，会显示三分线。',
      '手柄的可点击区域是 48px，中心位于角和边上。标记画在框的内侧，所以即使在图片的边缘，焦点环也不会被截断。',
      '传入 `aspect` 期间，手柄只剩 4 个角上的。更换宽高比时，会把按该宽高比能放进图片的最大的框放在中央。',
      '旋转时，框也会一起旋转，裁剪的仍是同一处。宽高比固定期间，会按旋转后的方向，调整为符合宽高比的最大的框（正方形则保持不变）。',
      '翻转是按看到的方向做水平、垂直翻转。',
      '用按键或按钮更改之后，会读出范围的位置和大小（像素）。',
      '值不符合宽高比或图片的范围时（初始值、更换 `aspect` 时），会修正为符合的值，并通过 `onValueChange` 通知。',
      '图片加载完成之前，框和数值输入框都不显示（不知道像素数，就无法计算宽高比）。',
      '颜色调整只保留了能用逐像素的一次式（颜色矩阵）表示的项目。画面上用 SVG 滤镜，导出时用像素计算，应用同一个矩阵。',
      '应用的顺序是滤镜 → 调整。调整内部是怀旧 → 饱和度 → 色温和色调 → 对比度 → 亮度 → 褪色。',
      '即使在两端（±100），强度也控制在图片仍然保留的程度（亮度和对比度是 0.5〜1.5 倍）。',
      '以 0 为中心的滑块，会填充从 0 到当前值的部分（`Modal.Slider` 的 `origin`）。',
      '选中的滤镜，除了颜色之外，还用标记和名称的粗细来表示。',
      '直方图作为一张图片来读出，并在说明中附上暗部、中间调、亮部的比例。压成纯黑、纯白的像素的峰（两端）不计入纵向的刻度。',
      '`ImageCropper` 也可以传入 `adjustments` 和 `filter`（可以在调整后的颜色下决定裁剪）。',
    ],
  },
  codeCaption: '用法',
  code: `import {
  ImageAdjustPanel,
  ImageCropper,
  ImageFilterPicker,
  renderImage,
  type ImageAdjustments,
  type ImageCrop,
  type ImageFilter,
} from '@genelab/gassan';

const [crop, setCrop] = useState<ImageCrop>();
const [adjustments, setAdjustments] = useState<ImageAdjustments>();
const [filter, setFilter] = useState<ImageFilter>();

<ImageCropper
  label="裁剪头像"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
  adjustments={adjustments}
  filter={filter}
/>
<ImageFilterPicker label="滤镜" src={url} onValueChange={(_id, next) => setFilter(next)} />
<ImageAdjustPanel label="颜色调整" onValueChange={setAdjustments} />

// 把编辑后的图片导出为 JPEG（长边最多 512 像素）
const blob = await renderImage(file, { crop, adjustments, filter, type: 'image/jpeg', quality: 0.9, maxSize: 512 });`,
  a11yCaption: '照片编辑组件的规范',
} satisfies typeof ja;
