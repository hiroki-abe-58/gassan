import type ja from '../../ja/demos/imageCropperBasic';

export default {
  aspect: '비율',
  free: '자유',
  label: '사진 자르기',
  alt: '자르기 전의 그림. 소용돌이치는 무늬',
  render: '잘라서 내보내기',
  resultAlt: '자른 그림',
  comments: {
    aspect: '너비 ÷ 높이. 넘기면 틀의 비율을 고정한다',
    value: '값은 회전·반전한 뒤의 이미지에 대한 비율(0~1)과 회전·반전',
    render: 'Canvas 2D로 잘라 Blob을 돌려준다. 긴 변은 640픽셀까지',
  },
} satisfies typeof ja;
