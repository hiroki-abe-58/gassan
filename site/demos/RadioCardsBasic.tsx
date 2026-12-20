import { useState, type ReactNode } from 'react';

import { Modal, RadioCards } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function RadioCardsBasic(): ReactNode {
  const t = useDemoText('radioCardsBasic');
  const [shipping, setShipping] = useState('standard');
  const [color, setColor] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>('m');
  return (
    <div className="s-demo-wide">
      <Modal.Fieldset label={t.shipping} required requiredBadge={false}>
        <RadioCards
          value={shipping}
          onValueChange={setShipping}
          options={[
            // t:card
            { value: 'standard', label: t.standard.label, description: t.standard.description, end: t.standard.price },
            { value: 'express', label: t.express.label, description: t.express.description, end: t.express.price },
            // t:disabled
            { value: 'pickup', label: t.pickup.label, description: t.pickup.description, end: t.pickup.price, disabled: true },
          ]}
        />
      </Modal.Fieldset>
      <Modal.Fieldset label={t.color} required requiredBadge={false}>
        <RadioCards
          // t:chip
          variant="chip"
          value={color}
          onValueChange={setColor}
          options={[
            { value: 'white', label: t.colors.white, swatch: '#fbfbf9' },
            { value: 'navy', label: t.colors.navy, swatch: '#1f2a44' },
            { value: 'beige', label: t.colors.beige, swatch: '#d9c7a3' },
          ]}
        />
      </Modal.Fieldset>
      <Modal.Fieldset label={t.size} required requiredBadge={false}>
        <RadioCards
          variant="chip"
          value={size}
          onValueChange={setSize}
          options={[
            { value: 's', label: 'S' },
            { value: 'm', label: 'M' },
            { value: 'l', label: 'L' },
            // t:soldOut
            { value: 'xl', label: 'XL', disabled: true },
          ]}
        />
      </Modal.Fieldset>
    </div>
  );
}
