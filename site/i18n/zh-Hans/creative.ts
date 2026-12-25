import type ja from '../ja/creative';

export default {
  lead: '创作工具的页面。照片编辑是把裁剪、颜色调整、滤镜应用到 1 张照片上，然后保存。它用标签页和历史记录，把组件（`ImageCropper`、`ImageAdjustPanel`、`ImageFilterPicker`、`ImagePreview`、`ImageHistogram`）组合在一起。放在应用外框（`AppShell`）里。',
  editor: {
    title: '照片编辑',
    intro:
      '`PhotoEditorPage` 把编辑保存为值（`PhotoEdits`：裁剪、调整、滤镜的 id），像素只在按下保存时才生成。看到的图片和保存的图片使用相同的算式。保存时，会把导出的图片（`Blob`）和编辑的值传给 `onSave`，所以是发送图片，还是只保留值、以后接着编辑，由使用方决定。在示例中，可以切换工具来编辑，并试试撤销和重做（即使保存，也不会发送到任何地方）。',
    code: `import { PhotoEditorPage } from '@genelab/gassan';

<PhotoEditorPage
  title="编辑照片"
  breadcrumbs={[{ label: '照片', href: '/photos' }, { label: '编辑' }]}
  src={photo.url} // 如果是其他源，要能通过 CORS 读取
  alt={photo.alt}
  defaultValue={photo.edits} // 从上次保存的编辑接着做
  output={{ type: 'image/jpeg', quality: 0.9, maxSize: 2048 }}
  onSave={async (image, edits) => {
    await api.upload(photo.id, image); // 应用了编辑的图片
    await api.saveEdits(photo.id, edits); // 编辑的值（不改变原图）
  }}
  actions={<ButtonLink href="/photos">放弃</ButtonLink>}
/>`,
  },
  behavior: {
    title: '设计思路',
    body: [
      '工具是 3 个标签页（裁剪、调整、滤镜）。标签页放在标题栏里，图片和工具的面板排在它的下方。容器较宽时，调整和滤镜的面板会排到图片的旁边。DOM 的顺序在任何宽度下都相同。',
      '在裁剪的标签页中，图片会变成 `ImageCropper`（框、旋转、翻转、数值输入框）。比例从自由、1:1、4:3、16:9 中选择。可以用 `aspects` 更换选项，只传入 1 个时，会固定为该比例，不显示选项（头像的话只要 1:1）。',
      '在调整和滤镜的标签页中，图片会变成 `ImagePreview`。因为不重新生成像素，所以拖动滑块的过程中，图片也会当场变化。',
      '“查看原来的颜色”是每按一次就切换的按钮（`aria-pressed`）。按下期间，显示没有应用调整和滤镜的图片。裁剪会保留，所以图片的位置不会移动。值不会改变。更改值、撤销、重做或切换工具后，会回到未按下的状态。',
      '撤销和重做是标题旁边的按钮。连续移动同一个滑块的部分、连续移动框的部分，1 次就能撤销。旋转、翻转、滤镜、重置、选择比例，每次撤销 1 步（选择比例会和因此改变的框一起撤销）。没有可撤销的内容期间，会设为 `aria-disabled`，并保留焦点。撤销了、重做了，都会读出。',
      '直方图只在打开调整的标签页期间，从应用了编辑的图片来统计。对于无法读取像素的图片（其他源，且没有 CORS），图会保持为空。',
      '保存时，在按下按钮期间会显示为处理中，使其不能重复按下。`onSave` 返回 `error`，或者图片无法导出时，会把原因显示在页面上方，编辑则原样保留。',
      '保存之后跳转到哪里、是否显示通知，由使用方决定（页面不会跳转）。',
      '图层（`LayerPanel`）和蒙版（`MaskPainter`）没有放进这个页面。处理叠加图片的画面，以及涂抹要重绘的范围的画面，要组合组件来制作。',
    ],
  },
  a11yCaption: '照片编辑页面的规范',
  samples: {
    nav: '照片编辑',
    title: '编辑照片',
    description: '裁剪，调整颜色，然后保存。',
    crumb: '照片',
    alt: '正在编辑的图。旋涡状的花纹',
    saved: '已保存（在这个示例中，不会发送到任何地方）',
  },
} satisfies typeof ja;
