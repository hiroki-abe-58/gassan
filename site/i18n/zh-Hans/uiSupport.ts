import type ja from '../ja/uiSupport';

export default {
  lead: 'ArticleFeedback 和 NpsSurvey 是向使用者征求回答的组件。一个是文章末尾的“有帮助吗”，一个是用 0〜10 询问推荐产品的可能性的问卷。两者在回答之后，同一位置都会换成感谢。帮助中心和咨询的页面，在模板的“帮助中心与咨询”中。',
  helpful: {
    title: '“有帮助吗”的提问',
    intro:
      '`ArticleFeedback` 放在帮助文章或文档的末尾。按下“有”或“没有”，会通过 `onVote` 通知，并换成感谢。传入 `onComment` 后，感谢的下方会出现意见的输入框（选填）。`children` 只在“没有”之后出现，所以可以放通往咨询的链接。',
    exampleTitle: '文章末尾的提问',
    exampleDescription: '按下“没有”，会出现意见的输入框和通往咨询的链接。',
  },
  nps: {
    title: '推荐可能性的问卷',
    intro:
      '`NpsSurvey` 询问分数（0〜10）和理由（选填）。分数一开始哪个都没选中。不选就提交时，会显示原因，并把焦点移到第一个分数上。什么时候问、问谁，以及关闭、稍后再说，都由使用方决定（放在卡片或模态框里）。',
    exampleTitle: '卡片里的问卷',
    exampleDescription: '选好分数再提交，就会换成感谢。不选就提交，会显示原因。',
  },
  behavior: {
    title: '设计思路',
    body: [
      '“有”“没有”是以提问为名称的分组（`role="group"`）中的按钮。按下的按钮会变成处理中，另一个则不能再按。',
      '回答之后，同一个容器会换成感谢，并获得焦点。因为按下的按钮会从页面上消失，不这样做的话，焦点就无处可去。',
      '意见输入框的名称随回答而变。“有”的话，问做得好的地方。“没有”的话，问不够的地方。空着就提交时，把焦点移回输入框。',
      '回答只有 1 次。不提供重新回答的按钮。也不计数（值由使用方保存）。',
      '分数是 11 个单选按钮。用方向键移动，按 Tab 时只在这一组上停 1 次。提问是 `legend`，两端的文字（“0 完全不会推荐”“10 非常愿意推荐”）作为这一组的说明读出。',
      '分数一开始哪个都不选，也不上色。默认值，或从红到绿的色带，都会让回答产生偏向。',
      '在宽的容器里，把 11 个排成 1 行。在窄的容器里，保持可点击区域的大小（44px）并折行。',
      '发送失败时，会保留选中的分数和已写的文字，并显示原因。',
    ],
  },
  codeCaption: '用法',
  code: `import { ArticleFeedback, NpsSurvey } from '@genelab/gassan';

<ArticleFeedback
  onVote={(helpful) => api.vote(articleId, helpful)}
  onComment={({ helpful, comment }) => api.comment(articleId, helpful, comment)}
>
  <a href="/tickets/new">没有解决时，提交咨询</a>
</ArticleFeedback>

<NpsSurvey
  onSubmit={async ({ score, comment }) => {
    await api.nps({ score, comment });
  }}
/>`,
  a11yCaption: '征求回答的组件的规范',
} satisfies typeof ja;
