import type ja from '../ja/uiGeneration';

export default {
  lead: '用于生成式 AI 创作界面的组件。提交的生成任务的队列，以及排列生成好的图片的缩略图列表。两者的内容都由使用方持有。组件不做生成，只负责绘制，以及按下、消失之后的善后处理。',
  queue: {
    title: '生成队列',
    intro: '`GenerationQueue` 把提交的生成任务逐行排列，并把剩余和失败的数量写进实时播报区域。行的结构和 `UploadList` 相同，传入的是阶段（`status`）和进度（`progress`，0〜1）。',
    exampleTitle: '提交 3 个任务',
    exampleDescription: '任务逐个依次进行，第 2 个会中途失败。失败的行可以用“重新生成”重试。“×”对等待中和生成中的行是取消生成，对已结束的行则是移除。',
    notes: [
      '行的名称（`name`）也会进入按钮的名称（“取消生成 夜晚的港口”）。不要把提示词原样放进去，要像开头几个字或标题那样写得简短。',
      '进度未知期间，不传入 `progress`。进度条会变成“不知道进行了多少”的动画，阶段则用文字写出。',
      '摘要会像“剩余 2 个，1 个失败”这样，说出还没有结束的数量。是保留已结束的行，还是把它移到结果列表并删掉这一行，由使用方决定。',
      '即使列表为空，实时播报区域也要一直保留。在队列时有时无的界面中，不要卸下组件，而是传入空的 `items`（后来才添加的区域，有时不会被读出）。',
    ],
  },
  thumbnails: {
    title: '缩略图列表',
    intro: '`ThumbnailGrid` 把图片排列成与容器宽度相适应的网格。除了生成的图片，也可以用于照片库和素材列表。传入 `onOpen` 后，图片会变成按钮，并传出按下的图片的序号。',
    exampleTitle: '打开和删除图片',
    exampleDescription: '按下图片，查看器就会从这张图片开始打开。按下“删除”，格子就会消失，焦点会移到来到同一位置的图片上。',
    notes: [
      '图片按钮的名称是 `alt`。要写成能看出是什么图片的句子（不要写成“图片 1”）。',
      '说明（`caption`）和操作（`actions`）放在图片的下方。没有做成叠在图片上、只在指针悬停时才显示的结构（用手指或键盘时很难发现）。',
      '操作的按钮，要在名称里写明是哪一张图片。即使看到的文字同样是“删除”，也要用 `aria-label` 像“删除“集合的全貌””这样区分开。',
      '按下操作的那张图片从列表中消失后，把焦点移到来到同一位置的图片上（如果已经没有格子，则移到列表本身）。中间要插入确认对话框时，由对话框一侧决定关闭之后的去处。',
      '格子的比例是 `ratio`（默认是正方形）。比例不同的图片，默认会填满格子并裁掉边缘（`fit="cover"`）。想展示整张图片时（对比生成的图片），用 `fit="contain"`。',
      '画面之外的图片，在靠近之前不会加载（`loading="lazy"`）。',
    ],
  },
  choose: {
    title: '如何选择',
    tableCaption: '如何选择显示进度的组件和排列图片的组件',
    head: { part: '组件', when: '使用场景' },
    rows: [
      { part: 'GenerationQueue', when: '逐个显示提交的生成任务（耗时较长的处理）的进度的地方' },
      { part: 'UploadList', when: '上传所选文件期间，显示进度的地方' },
      { part: 'ThumbnailGrid', when: '把图片排列成网格，用来打开、对每张图片进行操作的地方（生成的结果、照片库）' },
      { part: 'ImageViewer', when: '把 1 张图片放大查看、缩放，并前后切换的地方（按下缩略图之后）' },
      { part: 'ProductGrid', when: '像商品那样，图片带有名称、价格和链接的地方' },
    ],
  },
  codeCaption: '用法',
  code: `import { Button, GenerationQueue, ImageViewer, ThumbnailGrid } from '@genelab/gassan';

<GenerationQueue
  items={jobs} // [{ id, name: '夜晚的港口', detail: '4 张', status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>

<ThumbnailGrid
  label="生成的图片"
  items={images} // [{ id, src, alt, caption: '种子 1201' }, ...]
  fit="contain"
  onOpen={setViewing} // 按下的图片的序号
  actions={(image) => (
    <Button size="sm" aria-label={\`删除“\${image.alt}”\`} onClick={() => remove(image.id)}>
      删除
    </Button>
  )}
/>
<ImageViewer open={viewing !== null} onOpenChange={() => setViewing(null)} label="生成的图片" images={images} index={viewing ?? 0} onIndexChange={setViewing} />`,
  a11yCaption: '生成队列与缩略图列表的行为',
} satisfies typeof ja;
