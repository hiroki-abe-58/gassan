import type ja from '../../ja/demos/paymentCardForm';

export default {
  label: 'Card details',
  help: 'This is a sample, so nothing is sent anywhere. Try a test number such as 4242 4242 4242 4242.',
  submit: 'Pay',
  numberError: 'Check the card number',
  expiryError: 'Check the expiry date',
  codeError: 'Check the security code',
  nameError: 'Enter the name on the card',
  done: 'The format is valid. A real app would hand the card to the payment provider here and exchange it for a token.',
  comments: {
    validate: 'Your app does the checking. isCardNumber checks the length and the check digit, and isCardExpiry the expiry date',
    tokenize: 'Don’t send the card number to your own server; exchange it for the payment provider’s token',
    fields: 'The number arrives as digits only, and the expiry date as MM/YY',
  },
} satisfies typeof ja;
