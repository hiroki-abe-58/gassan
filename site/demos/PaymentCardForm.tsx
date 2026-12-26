import { useState, type FormEvent, type ReactNode } from 'react';

import { Button, PaymentCardFields, Phrase, cardBrand, cardCodeLength, isCardExpiry, isCardNumber, type PaymentCard } from '@genelab/gassan';
import { useDemoText } from '../i18n';

type CardErrors = Partial<Record<keyof PaymentCard, string>>;

export default function PaymentCardForm(): ReactNode {
  const t = useDemoText('paymentCardForm');
  const [card, setCard] = useState<PaymentCard>({ number: '', expiry: '', code: '', name: '' });
  const [errors, setErrors] = useState<CardErrors>({});
  const [done, setDone] = useState(false);

  // t:validate
  const validate = (): CardErrors => ({
    number: isCardNumber(card.number) ? undefined : t.numberError,
    expiry: isCardExpiry(card.expiry) ? undefined : t.expiryError,
    code: card.code.length === cardCodeLength(cardBrand(card.number)) ? undefined : t.codeError,
    name: card.name.trim() === '' ? t.nameError : undefined,
  });

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    // t:tokenize
    setDone(Object.values(next).every((error) => error === undefined));
  };

  return (
    <form className="s-demo-wide s-payment-demo" noValidate onSubmit={submit}>
      {/* t:fields */}
      <PaymentCardFields label={t.label} help={t.help} required value={card} errors={errors} onValueChange={setCard} />
      <Button type="submit" variant="primary">
        {t.submit}
      </Button>
      <p className="s-demo-note" role="status">
        {done ? <Phrase>{t.done}</Phrase> : null}
      </p>
    </form>
  );
}
