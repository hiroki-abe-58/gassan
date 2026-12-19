import type ja from '../ja/paymentCard';

export default {
  lead: 'PaymentCardFields is a group of fields for a payment card: the card number, expiry date, security code and name on card. It splits the number into groups of 4 digits, detects the brand from the leading digits, and works with the browser’s card autofill. The values are not sent anywhere.',
  form: {
    title: 'Examples',
    intro: 'Type a number, and the brand name appears below the field. With an American Express number (starting with 37), the grouping and the length of the security code change.',
    exampleTitle: 'Pay by card',
    exampleDescription: 'Press “Pay”, and it checks the number’s length and check digit, the expiry date, and the length of the security code.',
  },
  functions: {
    title: 'Functions for the number and expiry date',
    intro: 'The functions the fields use are also available on their own. None of them has any UI, so you can use the same ones for validation on the server.',
    tableCaption: 'Functions for the card number and expiry date',
    head: { name: 'Function', does: 'What it does' },
    rows: [
      { name: 'cardBrand(number)', does: 'Detects the brand from the start of the number (Visa, Mastercard, American Express, JCB, Diners Club, Discover, UnionPay). `null` when it can’t tell' },
      { name: 'formatCardNumber(value)', does: 'Keeps only the digits and splits them into groups of 4. American Express is grouped 4-6-5, and a 14-digit Diners Club number 4-6-4' },
      { name: 'isCardNumber(value)', does: 'Whether the length and the check digit (Luhn) are valid' },
      { name: 'formatCardExpiry(value)', does: 'Normalizes to “MM/YY” (`08/29`). `8` becomes `08`, and `08/2029` becomes `08/29`' },
      { name: 'isCardExpiry(value, now?)', does: 'Whether the format is right and the card has not expired yet. A card is valid through the end of the month shown' },
      { name: 'cardCodeLength(brand)', does: 'The number of digits in the security code (4 for American Express, 3 for the others)' },
    ],
    body: [
      '`isCardNumber` catches typos only. Whether the card can actually be used is not known until you ask the payment provider.',
      'The number ranges of the brands can grow. A number whose brand can’t be detected is not treated as an error: it passes if the length (12–19 digits) and the check digit are valid.',
    ],
  },
  security: {
    title: 'When you handle card numbers',
    callout:
      'Apps that handle card numbers must comply with PCI DSS. Most apps have users type the number into fields provided by the payment provider (an iframe) and send only the returned token to their server. That way the number passes through neither your page nor your server, which keeps the scope of safeguards and audits as small as it can be. Draw the fields yourself with this component only when something keeps you from using the provider’s fields, or when you already operate within that scope, as with an internal business app.',
    body: [
      'Pass `name`, and the values are included in native form submission. If you exchange the number for a token before sending, do not pass `name`.',
      'Do not store the security code (PCI DSS forbids keeping it after authorization). Do not let it flow into logs or analytics tools either.',
      'The fields carry `autocomplete="cc-number"` and the like, so users can pick a card saved in the browser or on the device and fill it in.',
    ],
  },
  a11yCaption: 'Specification items the card fields satisfy',
} satisfies typeof ja;
