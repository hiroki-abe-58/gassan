import type ja from '../../ja/demos/inlineEditProject';

export default {
  title: '项目名称',
  titleValue: '春季新品专题页',
  titleEmpty: '请输入项目名称',
  summary: '概要',
  summaryPlaceholder: '填写概要',
  owner: '负责人',
  ownerValue: '王芳',
  comments: {
    save: '保存由使用方进行。返回失败的消息（{ error }）时，会显示在输入框下方，并继续编辑',
    multiline: '可以写多行的输入框。Enter 为换行，保存用 Ctrl / ⌘ + Enter 或“保存”按钮',
    readOnly: '对没有权限的人，以同样的外观只显示值',
  },
} satisfies typeof ja;
