export default {
  title: 'コミュニティのアンケート',
  question: '次の勉強会で取り上げてほしいテーマは？',
  options: ['アクセシビリティ', 'パフォーマンスの計測', 'テストの書き方'],
  remaining: 'あと 2 日',
  closedTitle: '締め切った投票',
  closedQuestion: '作業がはかどる時間帯は？（いくつでも）',
  closedOptions: ['朝', '昼', '夕方', '夜'],
  comments: {
    options: '票の数は利用側が持つ。結果は、渡した順のまま並ぶ',
    vote: '送れたら結果に替わる。票の数を足すのは利用側（ここでは、その場で 1 票足している）',
    closed: 'いくつでも選べる投票は、割合の分母に、投票した人の数（voters）を渡す',
  },
};
