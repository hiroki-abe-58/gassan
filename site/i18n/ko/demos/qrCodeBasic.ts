import type ja from '../../ja/demos/qrCodeBasic';

export default {
  value: 'QR 코드로 만들 문자열',
  valueHelp: '입력할 때마다 이미지가 바뀝니다. 길어질수록 셀이 촘촘해집니다.',
  level: '오류 정정 강도',
  label: '승차권 QR 코드',
  copy: '승차권 URL 복사',
  comments: {
    level: '강할수록 오염이나 손상에 강해지지만 셀은 촘촘해진다',
    label: '무엇의 QR 코드인지를 이름으로 붙인다(스크린 리더가 읽어 준다)',
    text: '읽을 수 없는 사람을 위해 같은 내용을 글자로도 표시한다',
  },
} satisfies typeof ja;
