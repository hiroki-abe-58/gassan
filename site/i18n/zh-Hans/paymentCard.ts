import type ja from '../ja/paymentCard';

export default {
  lead: 'PaymentCardFields 是一组输入框，用于填写支付用银行卡的卡号、有效期、安全码和持卡人姓名。卡号每 4 位分隔一次，根据开头的数字识别卡品牌，并支持浏览器的银行卡自动填充。值不会发送到任何地方。',
  form: {
    title: '示例',
    intro: '输入卡号后，输入框的下方会显示卡品牌的名称。输入 American Express 的卡号（以 37 开头）时，分隔方式和安全码的位数会改变。',
    exampleTitle: '用银行卡支付',
    exampleDescription: '按下“支付”后，会检查卡号的位数和校验位、有效期，以及安全码的位数。',
  },
  functions: {
    title: '卡号与有效期的函数',
    intro: '输入框所用的函数也可以单独使用。它们都不带界面，所以服务器端的校验也可以使用同样的函数。',
    tableCaption: '卡号与有效期的函数',
    head: { name: '函数', does: '作用' },
    rows: [
      { name: 'cardBrand(number)', does: '根据卡号的开头识别卡品牌（Visa、Mastercard、American Express、JCB、Diners Club、Discover、UnionPay）。无法识别时为 `null`' },
      { name: 'formatCardNumber(value)', does: '只保留数字，每 4 位分隔一次。American Express 为 4-6-5，Diners Club 的 14 位卡号为 4-6-4' },
      { name: 'isCardNumber(value)', does: '位数和校验位（Luhn）是否正确' },
      { name: 'formatCardExpiry(value)', does: '统一为“月/年”（`08/29`）。`8` 变为 `08`，`08/2029` 变为 `08/29`' },
      { name: 'isCardExpiry(value, now?)', does: '格式是否正确，且尚未过期。到所写月份的月底为止都算有效' },
      { name: 'cardCodeLength(brand)', does: '安全码的位数（American Express 为 4 位，其他为 3 位）' },
    ],
    body: [
      '`isCardNumber` 能发现的只有输入错误。这张卡能不能用，要向支付服务商查询之后才知道。',
      '各卡品牌的卡号范围可能会增加。无法识别的卡号也不当作错误，只要位数（12〜19 位）和校验位正确就通过。',
    ],
  },
  security: {
    title: '处理卡号时',
    callout:
      '处理卡号的应用须遵守 PCI DSS。多数应用会让用户在支付服务商提供的输入框（iframe）中输入卡号，只把返回的令牌发送到服务器。这样卡号既不经过自己的页面，也不经过自己的服务器，需要采取措施和接受审查的范围最小。用这个部件自己绘制输入框，适用于因故无法使用服务商的输入框的情况，以及像公司内部的业务应用那样、已经在该范围内运营的情况。',
    body: [
      '传入 `name` 后，值会随原生的 form 提交一起发送。如果要先把卡号换成令牌再发送，就不要传入 `name`。',
      '不要保存安全码（PCI DSS 禁止在授权之后继续保留）。也不要让它流入日志或分析工具。',
      '输入框上加了 `autocomplete="cc-number"` 等属性。用户可以选择浏览器或设备中保存的银行卡来填入。',
    ],
  },
  a11yCaption: '银行卡输入框满足的规范',
} satisfies typeof ja;
