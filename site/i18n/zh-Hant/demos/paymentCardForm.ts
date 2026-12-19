import type ja from '../../ja/demos/paymentCardForm';

export default {
  label: '付款卡資訊',
  help: '這是範例，不會傳送到任何地方。可以用 4242 4242 4242 4242 這類測試用的卡號試試看。',
  submit: '付款',
  numberError: '請確認卡號',
  expiryError: '請確認有效期限',
  codeError: '請確認安全碼',
  nameError: '請輸入持卡人姓名',
  done: '格式正確。在實際的應用程式中，會在這裡交給金流服務商，換成 token。',
  comments: {
    validate: '驗證由使用端負責。位數與檢查碼可用 isCardNumber 確認，期限可用 isCardExpiry 確認',
    tokenize: '卡號不送到自己的伺服器，而是換成金流服務商的 token',
    fields: '卡號以純數字、有效期限以 MM/YY 的形式接收',
  },
} satisfies typeof ja;
