import type ja from '../ja/uiSupport';

export default {
  lead: 'ArticleFeedback 與 NpsSurvey 是向使用過的人詢問答案的元件。一個是文章結尾的「有幫助嗎」，另一個是以 0〜10 詢問推薦產品可能性的問卷。兩者在回答之後，同一個位置都會換成感謝的話。說明中心與詢問的頁面，放在範本的「說明中心與詢問」中。',
  helpful: {
    title: '「有幫助嗎」的提問',
    intro:
      '`ArticleFeedback` 放在說明文章或文件的結尾。按下「有」「沒有」會以 `onVote` 通知，並換成感謝的話。傳入 `onComment` 後，感謝的話下方會出現留下意見的欄位（選填）。`children` 只會在按下「沒有」之後顯示，所以可以放上通往詢問的連結。',
    exampleTitle: '文章結尾的提問',
    exampleDescription: '按下「沒有」，會出現留下意見的欄位與通往詢問的連結。',
  },
  nps: {
    title: '推薦可能性的問卷',
    intro:
      '`NpsSurvey` 詢問分數（0〜10）與理由（選填）。分數一開始哪個都沒有選。沒有選就送出時，會顯示原因，並把焦點移到第一個分數。什麼時候問、向誰問，以及關閉與稍後再說，都由使用端決定（放在卡片或模態視窗裡）。',
    exampleTitle: '卡片裡的問卷',
    exampleDescription: '選擇分數後送出，會換成感謝的話。沒有選就送出，會顯示原因。',
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '「有」「沒有」是以提問為名稱的群組（`role="group"`）裡的按鈕。按下的按鈕會變成處理中，另一個則變成不能按。',
      '回答之後，同一個容器會換成感謝的話，並接收焦點。因為按下的按鈕會從頁面上消失，放著不管的話，焦點就會無處可去。',
      '意見欄位的名稱會依答案改變。答「有」時，問的是做得好的地方。答「沒有」時，問的是不足的地方。空著就送出時，會把焦點移回欄位。',
      '只能回答 1 次。不提供重新回答的按鈕。也不計算次數（值由使用端持有）。',
      '分數是 11 個單選按鈕。以方向鍵移動，按 Tab 時在群組上只停 1 次。提問是 `legend`，兩端的文字（「0 完全不會推薦」「10 非常願意推薦」）會當作群組的說明朗讀。',
      '分數一開始哪個都不選。也不上色。預設值或由紅到綠的色帶，都會讓答案產生偏向。',
      '在較寬的容器中，11 個會排成 1 列。在較窄的容器中，會保持可點按範圍的大小（44px）並換行。',
      '送出失敗時，會保留已選的分數與已寫的文字，並顯示原因。',
    ],
  },
  codeCaption: '用法',
  code: `import { ArticleFeedback, NpsSurvey } from '@genelab/gassan';

<ArticleFeedback
  onVote={(helpful) => api.vote(articleId, helpful)}
  onComment={({ helpful, comment }) => api.comment(articleId, helpful, comment)}
>
  <a href="/tickets/new">問題沒有解決時，請提出詢問</a>
</ArticleFeedback>

<NpsSurvey
  onSubmit={async ({ score, comment }) => {
    await api.nps({ score, comment });
  }}
/>`,
  a11yCaption: '詢問答案的元件的規格',
} satisfies typeof ja;
