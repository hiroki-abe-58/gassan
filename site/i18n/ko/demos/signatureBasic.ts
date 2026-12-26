import type ja from '../../ja/demos/signatureBasic';

export default {
  label: '수령 서명',
  save: '서명 저장',
  saved: '저장한 이미지(SVG):',
  savedAlt: '저장한 서명',
  comments: {
    label: '무엇의 서명인지를 이름으로 붙인다(스크린 리더가 읽어 준다)',
    save: '값은 선의 배열. 저장할 때 SVG 문자열로 만든다(서버에서도 같은 함수를 쓸 수 있다)',
  },
} satisfies typeof ja;
