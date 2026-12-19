import type ja from '../../ja/demos/paymentCardForm';

export default {
  label: '카드 정보',
  help: '견본이므로 어디에도 보내지 않습니다. 4242 4242 4242 4242 같은 테스트용 번호로 써 볼 수 있습니다.',
  submit: '결제하기',
  numberError: '카드 번호를 확인하세요',
  expiryError: '유효 기간을 확인하세요',
  codeError: '보안 코드를 확인하세요',
  nameError: '카드 명의를 입력하세요',
  done: '형식은 맞다. 실제 앱에서는 여기서 결제 대행사에 넘겨 토큰으로 바꾼다.',
  comments: {
    validate: '확인은 사용하는 쪽에서 한다. 자릿수와 검사 숫자는 isCardNumber, 유효 기간은 isCardExpiry로 볼 수 있다',
    tokenize: '카드 번호는 자기 서버로 보내지 않고, 결제 대행사의 토큰으로 바꾼다',
    fields: '번호는 숫자만, 유효 기간은 MM/YY로 받는다',
  },
} satisfies typeof ja;
