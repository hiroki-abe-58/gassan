import type ja from '../../ja/demos/imageHistogramBasic';

export default {
  alt: '밝기의 분포를 보는 그림. 물결 같은 무늬',
  channels: '표시할 분포',
  luma: '휘도',
  rgb: '빨강·초록·파랑',
  histogram: '히스토그램',
  adjust: '밝기와 대비',
  comments: {
    read: '편집을 적용한 뒤의 이미지로 센다',
    data: '세기 전까지는 null(빈 상자가 표시된다)',
    controls: '표시할 슬라이더를 추린다',
  },
} satisfies typeof ja;
