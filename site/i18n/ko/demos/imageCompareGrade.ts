import type ja from '../../ja/demos/imageCompareGrade';

export default {
  label: '색 보정 전과 후',
  beforeAlt: '색을 보정하기 전의 그림. 전체적으로 칙칙하다',
  afterAlt: '색을 보정한 뒤의 그림. 색이 선명해졌다',
  beforeTag: '보정 전',
  afterTag: '보정 후',
  comments: {
    tags: '이름표의 문구는 label로 바꿀 수 있다(기본값은 “전”과 “후”)',
    start: '구분선의 처음 위치(“전” 이미지가 보이는 비율)',
  },
} satisfies typeof ja;
