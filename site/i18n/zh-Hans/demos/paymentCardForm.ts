import type ja from '../../ja/demos/paymentCardForm';

export default {
  label: '银行卡信息',
  help: '这是示例，不会发送到任何地方。可以用 4242 4242 4242 4242 这样的测试卡号试试。',
  submit: '支付',
  numberError: '请检查卡号',
  expiryError: '请检查有效期',
  codeError: '请检查安全码',
  nameError: '请输入持卡人姓名',
  done: '格式正确。在实际的应用中，会在这里交给支付服务商，换成令牌。',
  comments: {
    validate: '校验由使用方进行。位数和校验位可以用 isCardNumber 检查，有效期可以用 isCardExpiry 检查',
    tokenize: '卡号不发送到自己的服务器，而是换成支付服务商的令牌',
    fields: '卡号只接收数字，有效期以 MM/YY 的形式接收',
  },
} satisfies typeof ja;
