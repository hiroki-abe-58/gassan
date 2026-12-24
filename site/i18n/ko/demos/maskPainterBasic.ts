import type ja from '../../ja/demos/maskPainterBasic';

export default {
  label: '다시 그릴 영역',
  alt: '마스크를 칠할 그림. 원과 선의 무늬',
  render: '마스크 내보내기',
  resultAlt: '내보낸 마스크. 칠한 곳이 흰색, 나머지가 검은색',
  comments: {
    value: '선은 이미지에 대한 비율(0~1)로 가진다. 굵기도 이미지의 너비에 대한 비율',
    render: '이미지의 픽셀 수에 맞춰 내보낸다(칠한 곳이 흰색, 나머지가 검은색)',
  },
} satisfies typeof ja;
