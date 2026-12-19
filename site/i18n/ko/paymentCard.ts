import type ja from '../ja/paymentCard';

export default {
  lead: 'PaymentCardFields는 결제 카드의 번호·유효 기간·보안 코드·명의 입력란의 묶음. 번호를 4자리씩 끊고, 앞자리 숫자로 브랜드를 알아보며, 브라우저의 카드 자동 입력에 대응한다. 값은 어디에도 보내지 않는다.',
  form: {
    title: '견본',
    intro: '번호를 입력하면 입력란 아래에 브랜드 이름이 나온다. American Express 번호(37로 시작한다)에서는 끊는 방식과 보안 코드의 자릿수가 바뀐다.',
    exampleTitle: '카드로 결제하기',
    exampleDescription: '“결제하기”를 누르면 번호의 자릿수와 검사 숫자, 유효 기간, 보안 코드의 자릿수를 확인한다.',
  },
  functions: {
    title: '번호와 유효 기간의 함수',
    intro: '입력란이 쓰는 함수는 따로도 쓸 수 있다. 모두 화면을 갖지 않으므로, 서버 쪽 검증에도 같은 것을 쓸 수 있다.',
    tableCaption: '카드 번호와 유효 기간의 함수',
    head: { name: '함수', does: '하는 일' },
    rows: [
      { name: 'cardBrand(number)', does: '번호의 앞자리로 브랜드를 알아본다(Visa·Mastercard·American Express·JCB·Diners Club·Discover·UnionPay). 알 수 없으면 `null`' },
      { name: 'formatCardNumber(value)', does: '숫자만 남기고 4자리씩 끊는다. American Express는 4-6-5, Diners Club의 14자리는 4-6-4' },
      { name: 'isCardNumber(value)', does: '자릿수와 검사 숫자(Luhn)가 맞는지' },
      { name: 'formatCardExpiry(value)', does: '“월/년”(`08/29`)으로 맞춘다. `8`은 `08`로, `08/2029`는 `08/29`로 바꾼다' },
      { name: 'isCardExpiry(value, now?)', does: '형식이 맞고 아직 만료되지 않았는지. 적힌 달의 마지막 날까지 통과시킨다' },
      { name: 'cardCodeLength(brand)', does: '보안 코드의 자릿수(American Express는 4, 그 밖에는 3)' },
    ],
    body: [
      '`isCardNumber`가 찾아내는 것은 오타뿐이다. 그 카드를 쓸 수 있는지는 결제 대행사에 조회해 보기 전에는 알 수 없다.',
      '브랜드의 번호 범위는 늘어날 수 있다. 알아보지 못한 번호도 오류로 하지 않고, 자릿수(12~19자리)와 검사 숫자가 맞으면 통과시킨다.',
    ],
  },
  security: {
    title: '카드 번호를 다룰 때',
    callout:
      '카드 번호를 다루는 앱은 PCI DSS를 따른다. 많은 앱에서는 결제 대행사가 제공하는 입력란(iframe)에 번호를 입력하게 하고, 돌아온 토큰만 서버로 보낸다. 그러면 번호가 자기 페이지도 서버도 거치지 않아, 대책과 심사의 범위가 가장 작아진다. 이 컴포넌트로 입력란을 직접 그리는 것은 대행사의 입력란을 쓸 수 없는 사정이 있을 때와, 사내 업무 앱처럼 이미 그 범위에서 운영하고 있을 때다.',
    body: [
      '`name`을 넘기면 네이티브 form 전송에 값이 실린다. 번호를 토큰으로 바꾼 뒤에 보낸다면 `name`은 넘기지 않는다.',
      '보안 코드는 저장하지 않는다(PCI DSS는 승인 뒤에 계속 갖고 있는 것을 금지한다). 로그나 분석 도구에도 흘려보내지 않는다.',
      '입력란에는 `autocomplete="cc-number"` 등을 붙여 두었다. 브라우저나 기기가 갖고 있는 카드를 사용자가 골라서 넣을 수 있다.',
    ],
  },
  a11yCaption: '카드 입력란이 충족하는 명세',
} satisfies typeof ja;
