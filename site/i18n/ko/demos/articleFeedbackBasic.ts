import type ja from '../../ja/demos/articleFeedbackBasic';

export default {
  contact: '해결되지 않으면 문의하기',
  voted: '답을 받았습니다',
  commented: '한마디를 받았습니다',
  comments: {
    vote: '답은 true(예) 또는 false(아니요)',
    comment: 'onComment를 넘기면 답한 뒤에 한마디 입력란이 나타난다',
    children: '“아니요”를 누른 뒤에만 나타난다',
  },
} satisfies typeof ja;
