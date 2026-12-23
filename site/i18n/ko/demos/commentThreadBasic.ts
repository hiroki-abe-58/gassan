import type ja from '../../ja/demos/commentThreadBasic';

export default {
  label: '댓글',
  author: '작성자',
  names: { mori: '모리 하루토', sato: '사토 아오이', hayashi: '하야시 미오', you: '나' },
  texts: {
    question: '취소선을 긋는 것은 색에만 기대지 않기 위해서인가요?',
    answer: '맞습니다. 옅은 색만으로는 구별하기 어려운 사람이 있습니다.',
    kept: '삭제된 댓글에 달린 답글은 그대로 남습니다.',
    more1: '읽어 줄 때 “선택할 수 없음”으로 읽히는 것도 좋네요.',
    more2: '예약 가능한 시간의 수를 슬롯 위의 한 줄로 알 수 있는 것도 도움이 됩니다.',
  },
  comments: {
    replyCount: '답글의 총수. replies보다 많으면 나머지를 보여 주는 버튼이 나타난다',
    deleted: '삭제된 댓글은 문장을 바꿔 넣고, 답글만 남긴다',
    reply: '답글 버튼을 누르면 그 댓글 아래에 입력란이 열린다. 보내졌으면 값을 바꿔서 다시 넘긴다',
    load: '나머지 답글을 불러와서 replies에 더한다',
  },
} satisfies typeof ja;
