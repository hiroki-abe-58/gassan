export default {
  label: 'カード情報',
  help: '見本なので、どこにも送らない。4242 4242 4242 4242 のようなテスト用の番号で試せる。',
  submit: '支払う',
  numberError: 'カード番号を確かめてください',
  expiryError: '有効期限を確かめてください',
  codeError: 'セキュリティコードを確かめてください',
  nameError: 'カードの名義を入れてください',
  done: '形は合っている。実際のアプリでは、ここで決済の事業者に渡してトークンに替える。',
  comments: {
    validate: '確かめるのは利用側。桁数とチェックの数字は isCardNumber、期限は isCardExpiry で見られる',
    tokenize: 'カードの番号は自分のサーバーへ送らず、決済の事業者のトークンに替える',
    fields: '番号は数字だけ、有効期限は MM/YY で受け取る',
  },
};
