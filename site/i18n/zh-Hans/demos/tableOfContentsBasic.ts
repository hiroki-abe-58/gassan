import type ja from '../../ja/demos/tableOfContentsBasic';

export default {
  bodyLabel: '正文',
  install: '安装',
  npm: '用软件包安装',
  cdn: '从 CDN 加载',
  usage: '用法',
  faq: '常见问题',
  installText: '有用软件包安装和从 CDN 加载这两种方法。如果有构建流程，就用软件包安装。',
  npmText: '用包管理器安装，并在应用的入口处只加载一次样式。打进包里的，只有用到的组件。',
  cdnText: '在不做构建的页面中，从 CDN 加载样式和脚本。版本号一定要固定。',
  usageText: '导入组件，放到界面上。文字的语言和颜色，在最外层统一决定。不必给每个组件重新传一遍。',
  faqText: '能否在旧浏览器中运行、能否在服务器端渲染，这类问题的回答汇总在这里。',
  comments: {
    items: '标题的 id 和文字，按在正文中出现的顺序传入',
    level: 'level: 3 的项目会归到前一个项目的下面',
    scroller: '正文在容器内滚动时，也会跟踪当前正在阅读的章节',
  },
} satisfies typeof ja;
