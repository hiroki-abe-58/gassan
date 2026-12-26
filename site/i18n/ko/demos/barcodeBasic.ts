import type ja from '../../ja/demos/barcodeBasic';

export default {
  format: '바코드 종류',
  ean13: 'EAN-13',
  ean8: 'EAN-8',
  code128: 'Code 128',
  value: '바코드로 만들 값',
  valueHelp: '입력할 때마다 이미지가 바뀝니다. EAN은 숫자만 쓰고, 마지막 한 자리는 체크 디지트입니다.',
  label: '상품 바코드',
  invalid: '이 값은 이 종류의 바코드로 만들 수 없습니다(자릿수나 체크 디지트가 맞지 않습니다).',
  comments: {
    label: '무엇의 바코드인지를 이름으로 붙인다(스크린 리더가 읽어 준다)',
    invalid: '바코드로 만들 수 없는 값일 때는 아무것도 그려지지 않는다. 먼저 확인해서 알린다',
  },
} satisfies typeof ja;
