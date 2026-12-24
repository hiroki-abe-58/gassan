import type ja from '../../ja/demos/imageAdjustBasic';

export default {
  alt: '색을 조정하는 그림. 소용돌이치는 무늬',
  label: '색 조정',
  render: '조정해서 내보내기',
  resultAlt: '색을 조정한 그림',
  comments: {
    preview: '픽셀을 다시 만들지 않고 그 자리에서 보여 준다',
    value: '어느 항목이든 0이 “바꾸지 않음”',
    render: '같은 값을 넘기면 보이는 그대로 내보내진다',
  },
} satisfies typeof ja;
