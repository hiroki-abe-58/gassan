import type ja from '../../ja/demos/tableOfContentsBasic';

export default {
  bodyLabel: '內文',
  install: '安裝',
  npm: '以套件安裝',
  cdn: '從 CDN 載入',
  usage: '用法',
  faq: '常見問題',
  installText: '有以套件安裝，以及從 CDN 載入兩種方法。如果有建置的機制，就以套件安裝。',
  npmText: '以套件管理工具安裝，並在應用程式的入口只載入一次樣式。會被打包進去的，只有用到的元件。',
  cdnText: '在不經過建置的頁面中，從 CDN 載入樣式與指令碼。版本號務必固定。',
  usageText: '匯入元件，放到畫面上。介面文字的語言與顏色，在最外層統一決定，不必逐一重新傳給每個元件。',
  faqText: '在舊版瀏覽器上能不能運作、能不能在伺服器上繪製，這類問題的回答都整理在這裡。',
  comments: {
    items: '把標題的 id 與文字，依內文中出現的順序傳入',
    level: 'level: 3 的項目會放在前一個項目底下',
    scroller: '內文在容器中捲動時，也會追蹤目前閱讀的章節',
  },
} satisfies typeof ja;
